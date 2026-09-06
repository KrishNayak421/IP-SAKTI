"""
ingestion/pinecone_store.py
Pinecone vector store management.

Handles index creation (idempotent), dimension validation,
batched upserts with retry logic, and similarity search.
"""

import time
from typing import List, Dict, Any, Optional

from ingestion.config import (
    PINECONE_API_KEY, PINECONE_INDEX_NAME, PINECONE_NAMESPACE,
    PINECONE_CLOUD, PINECONE_REGION, PINECONE_BATCH_SIZE,
)
from ingestion.document_models import DocumentChunk


# ============================================================
# Pinecone metadata size limit (40KB safety margin → 38KB)
# ============================================================

MAX_METADATA_BYTES = 38_000


class PineconeStore:
    """
    Manages the Pinecone vector index.
    
    - Idempotent index creation
    - Dimension validation at startup
    - Batched upserts with retry
    - Similarity search for verification
    """
    
    def __init__(self, embedding_dimension: int):
        self.embedding_dimension = embedding_dimension
        self._pc = None
        self._index = None
    
    def connect(self):
        """Initialize the Pinecone client and ensure the index exists."""
        from pinecone import Pinecone, ServerlessSpec
        
        print(f"[PINECONE] Connecting to Pinecone...")
        
        self._pc = Pinecone(api_key=PINECONE_API_KEY)
        
        # Check if index exists
        existing_indexes = [idx.name for idx in self._pc.list_indexes()]
        
        if PINECONE_INDEX_NAME in existing_indexes:
            print(f"[PINECONE] Index '{PINECONE_INDEX_NAME}' already exists")
            
            # Validate dimension
            index_info = self._pc.describe_index(PINECONE_INDEX_NAME)
            index_dim = index_info.dimension
            
            print(f"[PINECONE] Embedding dimension: {self.embedding_dimension}")
            print(f"[PINECONE] Pinecone index dimension: {index_dim}")
            
            if index_dim != self.embedding_dimension:
                raise ValueError(
                    f"DIMENSION MISMATCH! Embedding model produces {self.embedding_dimension}-dim vectors "
                    f"but Pinecone index '{PINECONE_INDEX_NAME}' has dimension {index_dim}. "
                    f"Either change the embedding model or recreate the index."
                )
        else:
            print(f"[PINECONE] Index '{PINECONE_INDEX_NAME}' does not exist. Creating...")
            
            self._pc.create_index(
                name=PINECONE_INDEX_NAME,
                dimension=self.embedding_dimension,
                metric="cosine",
                spec=ServerlessSpec(
                    cloud=PINECONE_CLOUD,
                    region=PINECONE_REGION,
                ),
            )
            
            # Wait for index to be ready
            print(f"[PINECONE] Waiting for index to be ready...")
            max_wait = 120  # seconds
            waited = 0
            while waited < max_wait:
                index_info = self._pc.describe_index(PINECONE_INDEX_NAME)
                if index_info.status.get("ready", False):
                    break
                time.sleep(2)
                waited += 2
            
            print(f"[PINECONE] Index '{PINECONE_INDEX_NAME}' created successfully")
            print(f"[PINECONE] Dimension: {self.embedding_dimension}, Metric: cosine")
        
        # Get the index handle
        self._index = self._pc.Index(PINECONE_INDEX_NAME)
        
        # Print stats
        stats = self._index.describe_index_stats()
        total_vectors = stats.get("total_vector_count", 0)
        print(f"[PINECONE] Connected. Current vector count: {total_vectors}")
    
    def upsert_chunks(
        self,
        chunks: List[DocumentChunk],
        embeddings: List[List[float]],
    ) -> int:
        """
        Upsert chunks with their embeddings into Pinecone.
        Uses batching and retry with exponential backoff.
        
        Returns the number of successfully upserted vectors.
        """
        if not chunks or not embeddings:
            return 0
        
        if len(chunks) != len(embeddings):
            raise ValueError(f"Chunks ({len(chunks)}) and embeddings ({len(embeddings)}) count mismatch")
        
        # Build vectors
        vectors = []
        for chunk, embedding in zip(chunks, embeddings):
            metadata = chunk.to_pinecone_metadata()
            
            # Ensure metadata doesn't exceed size limit
            metadata = _truncate_metadata(metadata)
            
            vectors.append({
                "id": chunk.chunk_id,
                "values": embedding,
                "metadata": metadata,
            })
        
        # Batch upsert
        total_upserted = 0
        batch_size = PINECONE_BATCH_SIZE
        total_batches = (len(vectors) + batch_size - 1) // batch_size
        
        for i in range(0, len(vectors), batch_size):
            batch = vectors[i:i + batch_size]
            batch_num = (i // batch_size) + 1
            
            success = self._upsert_with_retry(batch, batch_num, total_batches)
            if success:
                total_upserted += len(batch)
        
        return total_upserted
    
    def _upsert_with_retry(
        self,
        batch: List[Dict],
        batch_num: int,
        total_batches: int,
        max_retries: int = 3,
    ) -> bool:
        """Upsert a single batch with exponential backoff retry."""
        for attempt in range(max_retries):
            try:
                self._index.upsert(
                    vectors=batch,
                    namespace=PINECONE_NAMESPACE,
                )
                print(f"[PINECONE] Batch {batch_num}/{total_batches}: "
                      f"upserted {len(batch)} vectors")
                return True
            except Exception as e:
                wait_time = 2 ** attempt
                if attempt < max_retries - 1:
                    print(f"[PINECONE] Batch {batch_num} failed (attempt {attempt + 1}): {e}")
                    print(f"[PINECONE] Retrying in {wait_time}s...")
                    time.sleep(wait_time)
                else:
                    print(f"[PINECONE] Batch {batch_num} FAILED after {max_retries} attempts: {e}")
                    return False
    
    def search(
        self,
        query_embedding: List[float],
        top_k: int = 5,
        filter_dict: Optional[Dict] = None,
    ) -> List[Dict[str, Any]]:
        """
        Perform a similarity search against the index.
        Returns top_k results with metadata.
        """
        query_params = {
            "vector": query_embedding,
            "top_k": top_k,
            "namespace": PINECONE_NAMESPACE,
            "include_metadata": True,
        }
        
        if filter_dict:
            query_params["filter"] = filter_dict
        
        results = self._index.query(**query_params)
        
        matches = []
        for match in results.get("matches", []):
            matches.append({
                "id": match["id"],
                "score": match["score"],
                "metadata": match.get("metadata", {}),
            })
        
        return matches
    
    def get_stats(self) -> Dict[str, Any]:
        """Get current index statistics."""
        if self._index is None:
            return {}
        return self._index.describe_index_stats()


def _truncate_metadata(metadata: Dict[str, Any]) -> Dict[str, Any]:
    """
    Ensure metadata fits within Pinecone's 40KB limit.
    If the 'text' field is too large, truncate it.
    """
    import json
    
    serialized = json.dumps(metadata, ensure_ascii=False)
    
    if len(serialized.encode("utf-8")) <= MAX_METADATA_BYTES:
        return metadata
    
    # Truncate the text field
    if "text" in metadata:
        text = metadata["text"]
        # Binary search for max text length that fits
        lo, hi = 0, len(text)
        while lo < hi:
            mid = (lo + hi + 1) // 2
            metadata["text"] = text[:mid] + "... [truncated]"
            if len(json.dumps(metadata, ensure_ascii=False).encode("utf-8")) <= MAX_METADATA_BYTES:
                lo = mid
            else:
                hi = mid - 1
        metadata["text"] = text[:lo] + "... [truncated]"
        print(f"[PINECONE] WARNING: Metadata truncated for chunk (text was {len(text)} chars)")
    
    return metadata

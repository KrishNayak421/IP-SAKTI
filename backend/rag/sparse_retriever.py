"""
rag/sparse_retriever.py
Sparse lexical retrieval using BM25 over the legal document chunks corpus.
Maintains domain filtering, legal tokenization, and metadata parity with dense retrieval.
"""

import json
import logging
import os
import re
from pathlib import Path
from typing import List, Dict, Any, Optional

try:
    from rank_bm25 import BM25Okapi
except ImportError:
    BM25Okapi = None

from rag.config import CORPUS_CACHE_FILE, CORPUS_CACHE_DIR, SPARSE_TOP_K

logger = logging.getLogger(__name__)


def tokenize_legal_text(text: str) -> List[str]:
    """
    Tokenize legal and regulatory text while preserving key constructs:
    - Section references like '3(d)', '3(p)', '3(k)'
    - Rule identifiers like '158-B', 'rule-12'
    - Schedule numbers like 'E(1)', 'IV'
    - Standard alphanumeric words
    """
    if not text:
        return []
    text_lower = text.lower()
    # Match patterns like 3(d), 158-b, e(1), or general alphanumeric words
    tokens = re.findall(r"\b[a-z0-9]+(?:\([a-z0-9]+\)|-[a-z0-9]+)?", text_lower)
    return tokens


class SparseBM25Index:
    """
    In-memory BM25 index over the legal corpus chunks with domain filtering
    and metadata parity with Pinecone dense retrieval.
    """

    def __init__(self, cache_file: Optional[Path] = None):
        self.cache_file = cache_file or CORPUS_CACHE_FILE
        self.chunks: List[Dict[str, Any]] = []
        self.tokenized_corpus: List[List[str]] = []
        self.bm25: Optional[Any] = None
        self._initialized: bool = False

    def initialize(self, force_refresh: bool = False) -> bool:
        """
        Load chunks from local JSON cache if available, or sync from Pinecone.
        Builds the BM25 search index.
        """
        if self._initialized and not force_refresh:
            return True

        # 1. Try loading from local cache file
        if self.cache_file.exists() and not force_refresh:
            try:
                print(f"[SPARSE_BM25] Loading chunks corpus from cache: {self.cache_file}")
                with open(self.cache_file, "r", encoding="utf-8") as f:
                    self.chunks = json.load(f)
                print(f"[SPARSE_BM25] Loaded {len(self.chunks)} chunks from local cache.")
            except Exception as e:
                print(f"[SPARSE_BM25] Failed to load cache: {e}. Attempting sync from Pinecone...")
                self.chunks = []

        # 2. If no chunks, sync from Pinecone
        if not self.chunks:
            self.chunks = self._sync_from_pinecone()
            if self.chunks:
                self._save_cache(self.chunks)

        # 3. Build BM25 index
        if not self.chunks:
            print("[SPARSE_BM25] WARNING: No chunks available to index. Sparse retrieval disabled.")
            return False

        self._build_index(self.chunks)
        self._initialized = True
        return True

    def _sync_from_pinecone(self) -> List[Dict[str, Any]]:
        """Fetch all chunk records and metadata from the Pinecone legal-corpus namespace."""
        try:
            print("[SPARSE_BM25] Syncing corpus from Pinecone...")
            from rag.retriever import get_pinecone_store
            store = get_pinecone_store()
            
            # List all vector IDs in namespace
            ids = []
            for page in store._index.list(namespace="legal-corpus"):
                ids.extend([item.id for item in page])
                
            print(f"[SPARSE_BM25] Found {len(ids)} vector IDs in Pinecone.")
            if not ids:
                return []

            # Fetch in batches of 100
            chunks = []
            batch_size = 100
            for i in range(0, len(ids), batch_size):
                batch_ids = ids[i:i + batch_size]
                fetch_res = store._index.fetch(ids=batch_ids, namespace="legal-corpus")
                vectors = fetch_res.get("vectors", {})
                for vid, vdata in vectors.items():
                    meta = vdata.get("metadata", {})
                    # Ensure chunk_id is present
                    chunk_dict = {
                        "chunk_id": vid,
                        **meta
                    }
                    chunks.append(chunk_dict)

            print(f"[SPARSE_BM25] Successfully fetched {len(chunks)} chunks from Pinecone.")
            return chunks
        except Exception as e:
            print(f"[SPARSE_BM25] ERROR syncing corpus from Pinecone: {e}")
            return []

    def _save_cache(self, chunks: List[Dict[str, Any]]):
        """Persist corpus chunks locally for fast subsequent initialization."""
        try:
            self.cache_file.parent.mkdir(parents=True, exist_ok=True)
            with open(self.cache_file, "w", encoding="utf-8") as f:
                json.dump(chunks, f, ensure_ascii=False, indent=2)
            print(f"[SPARSE_BM25] Saved {len(chunks)} chunks to cache at {self.cache_file}")
        except Exception as e:
            print(f"[SPARSE_BM25] Failed to save cache: {e}")

    def _build_index(self, chunks: List[Dict[str, Any]]):
        """Tokenize the corpus and construct the BM25 model."""
        self.chunks = chunks
        self.tokenized_corpus = []

        for chunk in chunks:
            # Combine text and structural titles for lexical matching
            title = chunk.get("title") or chunk.get("document_title") or ""
            section = chunk.get("section_title") or chunk.get("section") or chunk.get("rule_title") or chunk.get("rule") or ""
            body = chunk.get("text", "")
            combined_text = f"{title} {section} {body}"
            tokens = tokenize_legal_text(combined_text)
            self.tokenized_corpus.append(tokens)

        if BM25Okapi is not None:
            self.bm25 = BM25Okapi(self.tokenized_corpus)
            print(f"[SPARSE_BM25] BM25Okapi index built for {len(chunks)} documents.")
        else:
            print("[SPARSE_BM25] WARNING: rank_bm25 package not available. Sparse retrieval will return empty.")

    def search(
        self,
        query: str,
        domains: Optional[List[str]] = None,
        top_k: int = SPARSE_TOP_K
    ) -> List[Dict[str, Any]]:
        """
        Execute BM25 lexical search with optional domain filtering.
        Returns candidate document dicts identical in structure to dense retrieval.
        """
        if not self._initialized:
            success = self.initialize()
            if not success or self.bm25 is None:
                return []

        if not query or not self.chunks:
            return []

        query_tokens = tokenize_legal_text(query)
        if not query_tokens:
            return []

        # Get raw BM25 scores across all corpus chunks
        scores = self.bm25.get_scores(query_tokens)

        # Apply domain filtering and collect candidate results
        target_domains = set(domains) if domains else None
        candidates = []

        for idx, score in enumerate(scores):
            if score <= 0.0:
                continue

            chunk = self.chunks[idx]
            chunk_domain = chunk.get("domain", "")

            # Filter by domain if domains are specified
            if target_domains and chunk_domain and chunk_domain not in target_domains:
                continue

            # Standardize metadata to match dense retrieval output exactly
            title = chunk.get("title") or chunk.get("document_title", "")
            section = chunk.get("section_title") or chunk.get("section") or chunk.get("rule_title") or chunk.get("rule", "")
            doc_id = chunk.get("doc_id") or chunk.get("document_id", "")
            start_page = chunk.get("start_page") or chunk.get("page_start")

            candidates.append({
                "chunk_id": chunk.get("chunk_id", f"chunk_{idx}"),
                "score": float(score),
                "bm25_score": float(score),
                "text": chunk.get("text", ""),
                "title": title,
                "document_title": title,
                "doc_id": doc_id,
                "document_id": doc_id,
                "authority": chunk.get("authority", ""),
                "section_title": section,
                "rule_title": chunk.get("rule_title") or chunk.get("rule", ""),
                "chapter": chunk.get("chapter", ""),
                "start_page": start_page,
                "page_start": start_page,
                "page_end": chunk.get("page_end"),
                "domain": chunk_domain,
            })

        # Sort descending by BM25 score
        candidates.sort(key=lambda x: x["score"], reverse=True)
        return candidates[:top_k]


# Global singleton instance
_sparse_index: Optional[SparseBM25Index] = None


def get_sparse_index() -> SparseBM25Index:
    """Lazy-load and return the global SparseBM25Index singleton."""
    global _sparse_index
    if _sparse_index is None:
        _sparse_index = SparseBM25Index()
    return _sparse_index

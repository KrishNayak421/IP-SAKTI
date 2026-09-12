"""
ingestion/embeddings.py
Embedding service abstraction using sentence-transformers.

Wraps the BAAI/bge-m3 model behind an EmbeddingService class
so the model can be replaced later without touching the pipeline.
"""

from typing import List
import numpy as np

from ingestion.config import EMBEDDING_MODEL


class EmbeddingService:
    """
    Abstraction over the embedding model.
    
    Usage:
        service = EmbeddingService()
        embeddings = service.embed_texts(["text1", "text2"])
        dim = service.get_dimension()
    """
    
    def __init__(self, model_name: str = None):
        self.model_name = model_name or EMBEDDING_MODEL
        self._model = None
        self._dimension = None
    
    def _load_model(self):
        """Lazy-load the embedding model."""
        if self._model is not None:
            return
        
        print(f"[EMBEDDINGS] Loading embedding model: {self.model_name}")
        print(f"[EMBEDDINGS] This may take a moment on first run (model download)...")
        
        from sentence_transformers import SentenceTransformer
        
        self._model = SentenceTransformer(self.model_name)
        
        # Determine dimension by encoding a test string
        test_embedding = self._model.encode(["test"], normalize_embeddings=True)
        self._dimension = test_embedding.shape[1]
        
        print(f"[EMBEDDINGS] Model loaded successfully")
        print(f"[EMBEDDINGS] Embedding dimension: {self._dimension}")
    
    def get_dimension(self) -> int:
        """Return the output dimension of the embedding model."""
        self._load_model()
        return self._dimension
    
    def embed_texts(self, texts: List[str], batch_size: int = 32) -> List[List[float]]:
        """
        Generate embeddings for a list of texts.
        
        Args:
            texts: List of text strings to embed
            batch_size: Batch size for encoding
            
        Returns:
            List of embedding vectors (each is a list of floats)
        """
        self._load_model()
        
        if not texts:
            return []
        
        print(f"[EMBEDDINGS] Embedding {len(texts)} texts...")
        
        # Encode with normalization (for cosine similarity)
        embeddings = self._model.encode(
            texts,
            batch_size=batch_size,
            normalize_embeddings=True,
            show_progress_bar=len(texts) > 10,
        )
        
        # Convert numpy arrays to lists for JSON serialization
        if isinstance(embeddings, np.ndarray):
            result = embeddings.tolist()
        else:
            result = [e.tolist() if isinstance(e, np.ndarray) else e for e in embeddings]
        
        print(f"[EMBEDDINGS] Generated {len(result)} embeddings (dim={self._dimension})")
        
        return result
    
    def embed_single(self, text: str) -> List[float]:
        """Embed a single text string (with Upstash Redis caching)."""
        if not text or not text.strip():
            return []

        clean_text = text.strip()
        try:
            from services.cache_service import get_cache_service
            cs = get_cache_service()
            cache_key = cs.hash_key("embed:bge_m3", clean_text)
            cached = cs.get_json_sync(cache_key)
            if cached is not None and isinstance(cached, list):
                return cached
        except Exception:
            pass

        result = self.embed_texts([clean_text])
        embedding = result[0] if result else []

        if embedding:
            try:
                from services.cache_service import get_cache_service
                cs = get_cache_service()
                cache_key = cs.hash_key("embed:bge_m3", clean_text)
                cs.set_json_sync(cache_key, embedding, ex=2592000)  # 30 days TTL
            except Exception:
                pass

        return embedding

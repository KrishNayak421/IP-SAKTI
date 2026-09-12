"""
rag/config.py
Centralized configuration for the hybrid RAG retrieval and reranking pipeline.
All settings can be customized via environment variables.
"""

import os
from pathlib import Path
from dotenv import load_dotenv

BACKEND_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BACKEND_DIR / ".env")

# Retrieval Top-K Configuration
DENSE_TOP_K = int(os.getenv("DENSE_TOP_K", "30"))
SPARSE_TOP_K = int(os.getenv("SPARSE_TOP_K", "30"))
RRF_TOP_K = int(os.getenv("RRF_TOP_K", "30"))
RERANK_TOP_K = int(os.getenv("RERANK_TOP_K", "10"))

# Reciprocal Rank Fusion Constant
RRF_K = int(os.getenv("RRF_K", "60"))

# Semantic Reranker Configuration
RERANKER_MODEL = os.getenv("RERANKER_MODEL", "cross-encoder/ms-marco-MiniLM-L-6-v2")
MIN_RERANK_SCORE = float(os.getenv("MIN_RERANK_SCORE", "-999.0"))

# Corpus Cache Path for Sparse BM25 Retrieval
CORPUS_CACHE_DIR = BACKEND_DIR / "ingestion_state"
CORPUS_CACHE_FILE = CORPUS_CACHE_DIR / "chunks_corpus.json"

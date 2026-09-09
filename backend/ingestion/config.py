"""
ingestion/config.py
Central configuration for the ingestion pipeline.
Loads all settings from .env and provides validated defaults.
"""

import os
from pathlib import Path
from dotenv import load_dotenv

# ============================================================
# Load .env from the backend directory
# ============================================================

# Resolve the backend root (parent of ingestion/)
BACKEND_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BACKEND_DIR / ".env")

# ============================================================
# Paths
# ============================================================

DATA_DIR = BACKEND_DIR / "data"
INGESTION_STATE_DIR = BACKEND_DIR / "ingestion_state"
DOCUMENT_METADATA_FILE = DATA_DIR / "document_metadata.json"

# ============================================================
# Pinecone
# ============================================================

PINECONE_API_KEY = os.getenv("PINECONE_API_KEY", "")
PINECONE_INDEX_NAME = os.getenv("PINECONE_INDEX_NAME", "ip-sakti-legal")
PINECONE_NAMESPACE = os.getenv("PINECONE_NAMESPACE", "legal-corpus")
PINECONE_CLOUD = os.getenv("PINECONE_CLOUD", "aws")
PINECONE_REGION = os.getenv("PINECONE_REGION", "us-east-1")
PINECONE_BATCH_SIZE = int(os.getenv("PINECONE_BATCH_SIZE", "100"))

# ============================================================
# Embedding Model
# ============================================================

EMBEDDING_MODEL = os.getenv("EMBEDDING_MODEL", "BAAI/bge-m3")

# ============================================================
# Chunking Parameters
# ============================================================

CHUNK_SIZE_TARGET = int(os.getenv("CHUNK_SIZE_TARGET", "700"))   # tokens
CHUNK_SIZE_MAX = int(os.getenv("CHUNK_SIZE_MAX", "900"))         # tokens
CHUNK_OVERLAP = int(os.getenv("CHUNK_OVERLAP", "100"))           # tokens

# Minimum characters per page to consider it "has text" (vs scanned)
MIN_PAGE_CHARS = int(os.getenv("MIN_PAGE_CHARS", "50"))

# ============================================================
# Supported file extensions
# ============================================================

SUPPORTED_EXTENSIONS = {".pdf", ".txt", ".json"}

# ============================================================
# Validation helper
# ============================================================

def validate_config():
    """Validate that all required configuration is present."""
    errors = []
    
    if not PINECONE_API_KEY:
        errors.append("PINECONE_API_KEY is not set in environment variables")
    
    if not DATA_DIR.exists():
        errors.append(f"Data directory does not exist: {DATA_DIR}")
    
    if errors:
        for e in errors:
            print(f"[CONFIG ERROR] {e}")
        raise ValueError(f"Configuration validation failed with {len(errors)} error(s)")
    
    print(f"[CONFIG] Data directory: {DATA_DIR}")
    print(f"[CONFIG] Pinecone index: {PINECONE_INDEX_NAME}")
    print(f"[CONFIG] Pinecone namespace: {PINECONE_NAMESPACE}")
    print(f"[CONFIG] Embedding model: {EMBEDDING_MODEL}")
    print(f"[CONFIG] Chunk target: {CHUNK_SIZE_TARGET} tokens, max: {CHUNK_SIZE_MAX} tokens, overlap: {CHUNK_OVERLAP} tokens")

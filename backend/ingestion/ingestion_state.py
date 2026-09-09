"""
ingestion/ingestion_state.py
Incremental ingestion state management.

Tracks which documents have been ingested and their content hashes.
On re-run, compares current content hash with stored hash to determine
if a document needs reprocessing.
"""

import json
import time
from pathlib import Path
from typing import Dict, Optional, Any

from ingestion.config import INGESTION_STATE_DIR


STATE_FILE = INGESTION_STATE_DIR / "state.json"


class IngestionState:
    """
    Manages the state of document ingestion for incremental processing.
    
    State format:
    {
        "document_id": {
            "content_hash": "sha256...",
            "last_ingested": "2025-01-01T00:00:00",
            "chunk_count": 431,
            "vector_count": 431,
            "source_file": "data/patents/..."
        }
    }
    """
    
    def __init__(self):
        self._state: Dict[str, Dict[str, Any]] = {}
        self._load()
    
    def _load(self):
        """Load state from disk."""
        if STATE_FILE.exists():
            try:
                with open(STATE_FILE, "r", encoding="utf-8") as f:
                    self._state = json.load(f)
                print(f"[STATE] Loaded ingestion state: {len(self._state)} documents tracked")
            except Exception as e:
                print(f"[STATE] WARNING: Failed to load state file: {e}")
                self._state = {}
        else:
            print(f"[STATE] No previous ingestion state found (first run)")
            self._state = {}
    
    def save(self):
        """Persist state to disk."""
        INGESTION_STATE_DIR.mkdir(parents=True, exist_ok=True)
        
        with open(STATE_FILE, "w", encoding="utf-8") as f:
            json.dump(self._state, f, indent=2, ensure_ascii=False)
    
    def get_document_hash(self, document_id: str) -> Optional[str]:
        """Get the stored content hash for a document."""
        entry = self._state.get(document_id)
        return entry.get("content_hash") if entry else None
    
    def is_unchanged(self, document_id: str, content_hash: str) -> bool:
        """Check if a document's content hash matches the stored hash."""
        stored_hash = self.get_document_hash(document_id)
        return stored_hash is not None and stored_hash == content_hash
    
    def update(
        self,
        document_id: str,
        content_hash: str,
        chunk_count: int,
        vector_count: int,
        source_file: str,
    ):
        """Update the state for a successfully ingested document."""
        self._state[document_id] = {
            "content_hash": content_hash,
            "last_ingested": time.strftime("%Y-%m-%dT%H:%M:%S"),
            "chunk_count": chunk_count,
            "vector_count": vector_count,
            "source_file": source_file,
        }
    
    def get_stats(self) -> Dict[str, int]:
        """Get summary statistics of the ingestion state."""
        total_chunks = sum(d.get("chunk_count", 0) for d in self._state.values())
        total_vectors = sum(d.get("vector_count", 0) for d in self._state.values())
        return {
            "documents_tracked": len(self._state),
            "total_chunks": total_chunks,
            "total_vectors": total_vectors,
        }
    
    def classify_documents(self, documents: list) -> dict:
        """
        Classify documents into: already_indexed, new, changed.
        
        Args:
            documents: List of Document objects with document_id and content_hash
            
        Returns:
            {
                "already_indexed": [...],
                "new": [...],
                "changed": [...]
            }
        """
        result = {
            "already_indexed": [],
            "new": [],
            "changed": [],
        }
        
        for doc in documents:
            stored_hash = self.get_document_hash(doc.document_id)
            
            if stored_hash is None:
                result["new"].append(doc)
            elif stored_hash == doc.content_hash:
                result["already_indexed"].append(doc)
            else:
                result["changed"].append(doc)
        
        return result

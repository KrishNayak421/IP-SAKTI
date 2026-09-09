"""
ingestion/vector_ids.py
Deterministic vector ID generation.

IDs are stable: the same document + same content produces the same ID
on every run. This enables Pinecone upsert idempotency — upserting
with the same ID overwrites, never duplicates.
"""

import hashlib


def generate_chunk_id(document_id: str, page_start: int, chunk_index: int, text: str) -> str:
    """
    Generate a deterministic, stable vector ID for a chunk.
    
    Format: {document_id}:{page_start}:{chunk_index}:{content_hash_8}
    
    The content hash (first 8 chars of SHA-256) ensures that if the same
    page/index contains different text (e.g., after a document update),
    the ID will differ, triggering a new upsert rather than silently
    overwriting with potentially mismatched embeddings.
    """
    content_hash = hashlib.sha256(text.encode("utf-8")).hexdigest()[:8]
    return f"{document_id}:{page_start}:{chunk_index}:{content_hash}"


def generate_document_hash(full_text: str) -> str:
    """
    Generate a SHA-256 hash of the entire document text.
    Used for change detection in incremental ingestion.
    """
    return hashlib.sha256(full_text.encode("utf-8")).hexdigest()

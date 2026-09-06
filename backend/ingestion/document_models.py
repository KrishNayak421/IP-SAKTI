"""
ingestion/document_models.py
Source-agnostic document abstractions.
These dataclasses are the common language between loaders (PDF, TXT, HTML)
and downstream stages (chunking, embedding, storage).
"""

from dataclasses import dataclass, field
from typing import Optional, List, Dict, Any


@dataclass
class DocumentPage:
    """A single page of a document."""
    page_number: int           # 1-indexed
    text: str
    char_count: int = 0

    def __post_init__(self):
        self.char_count = len(self.text)


@dataclass
class Document:
    """
    A complete document loaded from any source.
    Contains page-aware text and metadata.
    """
    document_id: str
    source_file: str                          # relative path from data/
    pages: List[DocumentPage] = field(default_factory=list)
    
    # Metadata (populated by metadata.py)
    title: Optional[str] = None
    domain: Optional[str] = None
    document_type: Optional[str] = None
    authority: Optional[str] = None
    language: str = "en"
    source_url: Optional[str] = None
    
    # Content hash for change detection
    content_hash: Optional[str] = None
    
    @property
    def total_chars(self) -> int:
        return sum(p.char_count for p in self.pages)
    
    @property
    def total_pages(self) -> int:
        return len(self.pages)
    
    @property
    def full_text(self) -> str:
        return "\n\n".join(p.text for p in self.pages if p.text)
    
    def pages_with_no_text(self, min_chars: int = 50) -> List[int]:
        """Return page numbers that have insufficient text."""
        return [p.page_number for p in self.pages if p.char_count < min_chars]


@dataclass
class DocumentChunk:
    """
    A chunk of a document, ready for embedding.
    Carries all metadata needed for citation and traceability.
    """
    chunk_id: str                              # deterministic ID
    document_id: str
    text: str
    
    # Page location
    page_start: int = 0
    page_end: int = 0
    
    # Legal structure (only set when reliably detected)
    chapter: Optional[str] = None
    section: Optional[str] = None
    subsection: Optional[str] = None
    rule: Optional[str] = None
    schedule: Optional[str] = None
    
    # Document metadata (propagated from Document)
    document_title: Optional[str] = None
    domain: Optional[str] = None
    document_type: Optional[str] = None
    authority: Optional[str] = None
    language: str = "en"
    source_file: Optional[str] = None
    source_url: Optional[str] = None
    
    # Chunk index within the document
    chunk_index: int = 0
    
    def to_pinecone_metadata(self) -> Dict[str, Any]:
        """
        Build a metadata dict for Pinecone storage.
        Only includes fields that have actual values.
        """
        meta = {
            "chunk_id": self.chunk_id,
            "document_id": self.document_id,
            "text": self.text,
            "page_start": self.page_start,
            "page_end": self.page_end,
            "chunk_index": self.chunk_index,
        }
        
        # Add optional fields only if they have values
        optional_fields = {
            "document_title": self.document_title,
            "domain": self.domain,
            "document_type": self.document_type,
            "authority": self.authority,
            "language": self.language,
            "source_file": self.source_file,
            "source_url": self.source_url,
            "chapter": self.chapter,
            "section": self.section,
            "subsection": self.subsection,
            "rule": self.rule,
            "schedule": self.schedule,
        }
        
        for key, value in optional_fields.items():
            if value is not None:
                meta[key] = value
        
        return meta
    
    @property
    def token_count_approx(self) -> int:
        """Rough token estimate (words / 0.75). Use tiktoken for precision."""
        return int(len(self.text.split()) / 0.75)

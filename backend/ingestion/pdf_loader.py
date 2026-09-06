"""
ingestion/pdf_loader.py
PDF text extraction using PyMuPDF (fitz).

Extracts page-aware text from PDFs while detecting scanned/image-only
pages. Returns Document objects with DocumentPage per page.
"""

import fitz  # PyMuPDF
from pathlib import Path
from typing import List

from ingestion.config import DATA_DIR, MIN_PAGE_CHARS
from ingestion.document_models import Document, DocumentPage
from ingestion.metadata import generate_document_id, enrich_document_metadata
from ingestion.vector_ids import generate_document_hash


def discover_pdfs(base_dir: Path = None, domain: str = None) -> List[Path]:
    """
    Recursively discover all PDF files under the data directory.
    Optionally filter by domain (subfolder name).
    """
    base = base_dir or DATA_DIR
    
    if domain:
        search_dir = base / domain
        if not search_dir.exists():
            print(f"[PDF_LOADER] WARNING: Domain directory does not exist: {search_dir}")
            return []
    else:
        search_dir = base
    
    pdfs = sorted(search_dir.rglob("*.pdf"))
    return pdfs


def extract_pdf(file_path: Path) -> Document:
    """
    Extract text from a PDF file, preserving page boundaries.
    
    Returns a Document with one DocumentPage per PDF page.
    Detects scanned pages (insufficient extractable text) and logs warnings.
    """
    relative_path = str(file_path.relative_to(DATA_DIR.parent))
    doc_id = generate_document_id(relative_path)
    
    print(f"[PDF_LOADER] Extracting: {file_path.name}")
    
    pages: List[DocumentPage] = []
    scanned_page_count = 0
    
    try:
        pdf_doc = fitz.open(str(file_path))
        
        for page_num in range(len(pdf_doc)):
            page = pdf_doc[page_num]
            text = page.get_text("text")
            
            # Clean up common PDF extraction artifacts
            text = text.strip()
            
            doc_page = DocumentPage(
                page_number=page_num + 1,  # 1-indexed
                text=text,
            )
            pages.append(doc_page)
            
            if doc_page.char_count < MIN_PAGE_CHARS:
                scanned_page_count += 1
        
        pdf_doc.close()
        
    except Exception as e:
        print(f"[PDF_LOADER] ERROR: Failed to extract {file_path.name}: {e}")
        raise
    
    # Build the Document
    document = Document(
        document_id=doc_id,
        source_file=relative_path,
        pages=pages,
    )
    
    # Generate content hash for change detection
    document.content_hash = generate_document_hash(document.full_text)
    
    # Enrich with metadata
    meta = enrich_document_metadata(doc_id, relative_path)
    document.title = meta.get("title")
    document.domain = meta.get("domain")
    document.document_type = meta.get("document_type")
    document.authority = meta.get("authority")
    document.language = meta.get("language", "en")
    document.source_url = meta.get("source_url")
    
    # Warn about scanned pages
    total_pages = len(pages)
    if scanned_page_count > 0:
        pct = (scanned_page_count / total_pages * 100) if total_pages > 0 else 0
        print(f"[PDF_LOADER] WARNING: {file_path.name} has {scanned_page_count}/{total_pages} "
              f"pages ({pct:.0f}%) with insufficient extractable text.")
        
        if scanned_page_count == total_pages:
            print(f"[PDF_LOADER] WARNING: PDF appears to be entirely scanned and contains "
                  f"insufficient extractable text. OCR may be needed.")
    
    total_chars = document.total_chars
    print(f"[PDF_LOADER] Extracted {total_pages} pages, {total_chars:,} characters from {file_path.name}")
    
    return document

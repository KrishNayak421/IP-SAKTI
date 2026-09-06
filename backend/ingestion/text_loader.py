"""
ingestion/text_loader.py
Text and JSON file loader.

Handles .txt and .json files in the data directory.
For JSON files with structured chapter/rule data (like scraped Patent Rules),
preserves the structure as pages for better chunking downstream.
"""

import json
from pathlib import Path
from typing import List

from ingestion.config import DATA_DIR
from ingestion.document_models import Document, DocumentPage
from ingestion.metadata import generate_document_id, enrich_document_metadata
from ingestion.vector_ids import generate_document_hash


def discover_text_files(base_dir: Path = None, domain: str = None) -> List[Path]:
    """
    Recursively discover all .txt files under the data directory.
    Optionally filter by domain (subfolder name).
    """
    base = base_dir or DATA_DIR
    
    if domain:
        search_dir = base / domain
        if not search_dir.exists():
            print(f"[TEXT_LOADER] WARNING: Domain directory does not exist: {search_dir}")
            return []
    else:
        search_dir = base
    
    txt_files = sorted(search_dir.rglob("*.txt"))
    # Exclude known non-corpus files
    exclude_names = {"scraping_errors.txt"}
    txt_files = [f for f in txt_files if f.name not in exclude_names]
    
    return txt_files


def extract_text_file(file_path: Path) -> Document:
    """
    Extract text from a .txt file.
    
    Splits content into logical pages based on separator patterns
    (e.g., chapter/section boundaries or fixed line counts).
    """
    relative_path = str(file_path.relative_to(DATA_DIR.parent))
    doc_id = generate_document_id(relative_path)
    
    print(f"[TEXT_LOADER] Extracting: {file_path.name}")
    
    try:
        with open(file_path, "r", encoding="utf-8") as f:
            content = f.read()
    except UnicodeDecodeError:
        with open(file_path, "r", encoding="latin-1") as f:
            content = f.read()
    
    # Split into logical pages
    # For legal text files, split on major section boundaries
    import re
    
    # Try to split on chapter/rule boundaries
    section_pattern = r'\n(?=(?:CHAPTER|RULE|SECTION|PART|SCHEDULE)\s+\d)'
    sections = re.split(section_pattern, content, flags=re.IGNORECASE)
    
    if len(sections) > 1:
        # Successfully split on structure
        pages = []
        for i, section_text in enumerate(sections):
            section_text = section_text.strip()
            if section_text:
                pages.append(DocumentPage(
                    page_number=i + 1,
                    text=section_text,
                ))
    else:
        # Fallback: split into ~2000-char pages
        page_size = 2000
        pages = []
        for i in range(0, len(content), page_size):
            chunk = content[i:i + page_size].strip()
            if chunk:
                pages.append(DocumentPage(
                    page_number=(i // page_size) + 1,
                    text=chunk,
                ))
    
    document = Document(
        document_id=doc_id,
        source_file=relative_path,
        pages=pages,
    )
    
    document.content_hash = generate_document_hash(document.full_text)
    
    # Enrich with metadata
    meta = enrich_document_metadata(doc_id, relative_path)
    document.title = meta.get("title")
    document.domain = meta.get("domain")
    document.document_type = meta.get("document_type")
    document.authority = meta.get("authority")
    document.language = meta.get("language", "en")
    document.source_url = meta.get("source_url")
    
    print(f"[TEXT_LOADER] Extracted {len(pages)} sections, {document.total_chars:,} characters from {file_path.name}")
    
    return document


def extract_json_corpus(file_path: Path) -> Document:
    """
    Extract structured legal content from a JSON corpus file.
    
    Specifically handles the scraped Patent Rules format:
    {
        "document": "Patent Rules, 2003",
        "chapters": [
            {
                "chapter_number": "1",
                "chapter_title": "...",
                "rules": [{"rule_number": "1", "rule_title": "...", "content": "..."}]
            }
        ]
    }
    
    Each rule becomes a DocumentPage for downstream chunking.
    """
    relative_path = str(file_path.relative_to(DATA_DIR.parent))
    doc_id = generate_document_id(relative_path)
    
    print(f"[TEXT_LOADER] Extracting JSON corpus: {file_path.name}")
    
    try:
        with open(file_path, "r", encoding="utf-8") as f:
            data = json.load(f)
    except Exception as e:
        print(f"[TEXT_LOADER] ERROR: Failed to load JSON: {e}")
        raise
    
    pages: List[DocumentPage] = []
    page_num = 1
    
    # Handle the Patent Rules scraped format
    if "chapters" in data:
        for chapter in data["chapters"]:
            chapter_num = chapter.get("chapter_number", "")
            chapter_title = chapter.get("chapter_title", "")
            
            for rule in chapter.get("rules", []):
                rule_num = rule.get("rule_number", "")
                rule_title = rule.get("rule_title", "")
                content = rule.get("content", "")
                
                if not content:
                    continue
                
                # Build a structured page with chapter/rule context
                header = f"CHAPTER {chapter_num} — {chapter_title}\n"
                header += f"RULE {rule_num} — {rule_title}\n"
                header += "—" * 40 + "\n"
                
                full_text = header + content
                
                pages.append(DocumentPage(
                    page_number=page_num,
                    text=full_text,
                ))
                page_num += 1
    else:
        # Generic JSON: stringify the content
        text = json.dumps(data, indent=2, ensure_ascii=False)
        pages.append(DocumentPage(
            page_number=1,
            text=text,
        ))
    
    document = Document(
        document_id=doc_id,
        source_file=relative_path,
        pages=pages,
    )
    
    document.content_hash = generate_document_hash(document.full_text)
    
    # Enrich with metadata
    meta = enrich_document_metadata(doc_id, relative_path)
    document.title = meta.get("title", data.get("document"))
    if data.get("document"):
        document.title = data["document"]
    document.domain = meta.get("domain")
    document.document_type = meta.get("document_type")
    document.authority = meta.get("authority")
    document.language = meta.get("language", "en")
    document.source_url = meta.get("source_url", data.get("source_url"))
    
    print(f"[TEXT_LOADER] Extracted {len(pages)} rules/sections, {document.total_chars:,} characters from {file_path.name}")
    
    return document

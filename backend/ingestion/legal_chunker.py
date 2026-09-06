"""
ingestion/legal_chunker.py
Legal-document-aware chunking engine.

Implements hierarchical chunking that respects legal document structure:
  Document → Chapter → Section/Rule → Subsection → Paragraph

Falls back to semantic/recursive splitting when structure detection fails.
Uses tiktoken for accurate token counting.
"""

import re
from typing import List, Optional, Tuple

import tiktoken

from ingestion.config import CHUNK_SIZE_TARGET, CHUNK_SIZE_MAX, CHUNK_OVERLAP
from ingestion.document_models import Document, DocumentChunk
from ingestion.vector_ids import generate_chunk_id


# ============================================================
# Token counter (singleton)
# ============================================================

_tokenizer = None


def _get_tokenizer():
    global _tokenizer
    if _tokenizer is None:
        _tokenizer = tiktoken.get_encoding("cl100k_base")
    return _tokenizer


def count_tokens(text: str) -> int:
    """Count tokens using tiktoken."""
    return len(_get_tokenizer().encode(text))


# ============================================================
# Legal structure detection patterns
# ============================================================

# Top-level: Chapters, Parts, Schedules
CHAPTER_PATTERN = re.compile(
    r'^(?:CHAPTER|Chapter)\s+([IVXLCDM]+|\d+)[.\s—\-]*(.*)$',
    re.MULTILINE
)

PART_PATTERN = re.compile(
    r'^(?:PART|Part)\s+([IVXLCDM]+|\d+)[.\s—\-]*(.*)$',
    re.MULTILINE
)

SCHEDULE_PATTERN = re.compile(
    r'^(?:SCHEDULE|Schedule|FIRST SCHEDULE|SECOND SCHEDULE|THIRD SCHEDULE|FOURTH SCHEDULE)'
    r'[\s—\-]*(.*)$',
    re.MULTILINE
)

# Mid-level: Sections, Rules, Articles
SECTION_PATTERN = re.compile(
    r'^(?:Section|SECTION|Sec\.?)\s+(\d+[A-Za-z]?)[.\s—\-]*(.*)$',
    re.MULTILINE
)

RULE_PATTERN = re.compile(
    r'^(?:Rule|RULE)\s+(\d+[A-Za-z]?(?:-[A-Za-z])?)[.\s—\-]*(.*)$',
    re.MULTILINE
)

ARTICLE_PATTERN = re.compile(
    r'^(?:Article|ARTICLE|Art\.?)\s+(\d+[A-Za-z]?)[.\s—\-]*(.*)$',
    re.MULTILINE
)

# Sub-level: Numbered subsections like (1), (2), (a), (b)
SUBSECTION_PATTERN = re.compile(
    r'^\s*\((\d+|[a-z]|[ivxlcdm]+)\)\s',
    re.MULTILINE
)


# ============================================================
# Structure detection
# ============================================================

def detect_legal_structure(text: str) -> dict:
    """
    Detect legal structure markers in text.
    Returns a dict with detected chapter, section, rule, schedule.
    Only returns values that are reliably detected — never fabricates.
    """
    result = {}
    
    # Chapter
    match = CHAPTER_PATTERN.search(text[:500])  # Only check start of text
    if match:
        result["chapter"] = match.group(1).strip()
    
    # Section
    match = SECTION_PATTERN.search(text[:500])
    if match:
        result["section"] = match.group(1).strip()
    
    # Rule
    match = RULE_PATTERN.search(text[:500])
    if match:
        result["rule"] = match.group(1).strip()
    
    # Schedule
    match = SCHEDULE_PATTERN.search(text[:300])
    if match:
        result["schedule"] = (match.group(1).strip() or "yes")
    
    return result


def _find_split_points(text: str) -> List[Tuple[int, dict]]:
    """
    Find all legal structure boundary positions in the text.
    Returns list of (position, structure_info) sorted by position.
    """
    split_points = []
    
    # Find all section/rule boundaries
    for pattern, label in [
        (SECTION_PATTERN, "section"),
        (RULE_PATTERN, "rule"),
        (ARTICLE_PATTERN, "section"),  # Treat articles like sections
    ]:
        for match in pattern.finditer(text):
            split_points.append((
                match.start(),
                {label: match.group(1).strip()}
            ))
    
    # Find chapter boundaries
    for match in CHAPTER_PATTERN.finditer(text):
        split_points.append((
            match.start(),
            {"chapter": match.group(1).strip()}
        ))
    
    # Find schedule boundaries
    for match in SCHEDULE_PATTERN.finditer(text):
        split_points.append((
            match.start(),
            {"schedule": match.group(1).strip() or "yes"}
        ))
    
    # Sort by position
    split_points.sort(key=lambda x: x[0])
    
    return split_points


# ============================================================
# Sentence-boundary-aware splitting
# ============================================================

def _split_at_sentence_boundary(text: str, max_tokens: int) -> List[str]:
    """
    Split text at sentence boundaries, respecting max token size.
    Preserves legal provision structure where possible.
    """
    # Split on sentence-ending patterns
    sentences = re.split(r'(?<=[.;:])\s+(?=[A-Z(])', text)
    
    if len(sentences) <= 1:
        # If sentence splitting failed, try paragraph splitting
        sentences = text.split('\n\n')
    
    if len(sentences) <= 1:
        # Last resort: split on newlines
        sentences = text.split('\n')
    
    chunks = []
    current_chunk = ""
    
    for sentence in sentences:
        sentence = sentence.strip()
        if not sentence:
            continue
        
        test_chunk = (current_chunk + "\n" + sentence).strip() if current_chunk else sentence
        
        if count_tokens(test_chunk) <= max_tokens:
            current_chunk = test_chunk
        else:
            if current_chunk:
                chunks.append(current_chunk)
            
            # If a single sentence exceeds max_tokens, force-split it
            if count_tokens(sentence) > max_tokens:
                words = sentence.split()
                sub_chunk = ""
                for word in words:
                    test = (sub_chunk + " " + word).strip() if sub_chunk else word
                    if count_tokens(test) <= max_tokens:
                        sub_chunk = test
                    else:
                        if sub_chunk:
                            chunks.append(sub_chunk)
                        sub_chunk = word
                if sub_chunk:
                    current_chunk = sub_chunk
                else:
                    current_chunk = ""
            else:
                current_chunk = sentence
    
    if current_chunk:
        chunks.append(current_chunk)
    
    return chunks


# ============================================================
# Overlap injection
# ============================================================

def _add_overlap(chunks: List[str], overlap_tokens: int) -> List[str]:
    """
    Add overlap between consecutive chunks.
    Takes the last N tokens of the previous chunk and prepends to the next.
    """
    if overlap_tokens <= 0 or len(chunks) <= 1:
        return chunks
    
    tokenizer = _get_tokenizer()
    result = [chunks[0]]
    
    for i in range(1, len(chunks)):
        prev_tokens = tokenizer.encode(chunks[i - 1])
        overlap_text = ""
        
        if len(prev_tokens) > overlap_tokens:
            overlap_tokens_slice = prev_tokens[-overlap_tokens:]
            overlap_text = tokenizer.decode(overlap_tokens_slice).strip()
        
        if overlap_text:
            result.append(f"...{overlap_text}\n\n{chunks[i]}")
        else:
            result.append(chunks[i])
    
    return result


# ============================================================
# Main chunking function
# ============================================================

def chunk_document(document: Document) -> List[DocumentChunk]:
    """
    Chunk a document using legal-structure-aware hierarchical splitting.
    
    Strategy:
    1. Attempt to split on legal structure boundaries (Section, Rule, Chapter)
    2. For each structural section, check if it fits within CHUNK_SIZE_MAX
    3. If too large, recursively split at subsection boundaries then sentences
    4. If no structure detected, fall back to sentence-boundary recursive splitting
    5. Add overlap between chunks
    6. Propagate metadata
    
    Returns a list of DocumentChunks with all available metadata.
    """
    all_chunks: List[DocumentChunk] = []
    chunk_index = 0
    
    # Process each page (or group of pages for continuity)
    full_text = document.full_text
    
    if not full_text.strip():
        print(f"[CHUNKER] WARNING: Document {document.document_id} has no text to chunk")
        return []
    
    # Track current legal context
    current_context = {
        "chapter": None,
        "section": None,
        "subsection": None,
        "rule": None,
        "schedule": None,
    }
    
    # Find structural split points
    split_points = _find_split_points(full_text)
    
    if split_points:
        # --------------------------------------------------------
        # Strategy A: Structure-aware splitting
        # --------------------------------------------------------
        sections = []
        
        for i, (pos, structure) in enumerate(split_points):
            end_pos = split_points[i + 1][0] if i + 1 < len(split_points) else len(full_text)
            section_text = full_text[pos:end_pos].strip()
            
            if section_text:
                sections.append((section_text, structure))
        
        # Also handle text before the first split point
        if split_points[0][0] > 0:
            preamble = full_text[:split_points[0][0]].strip()
            if preamble and count_tokens(preamble) > 20:
                sections.insert(0, (preamble, {}))
        
        for section_text, structure in sections:
            # Update context
            for key in structure:
                current_context[key] = structure[key]
                # When a higher-level boundary is hit, reset lower levels
                if key == "chapter":
                    current_context["section"] = None
                    current_context["rule"] = None
                    current_context["subsection"] = None
                elif key in ("section", "rule"):
                    current_context["subsection"] = None
            
            tokens = count_tokens(section_text)
            
            if tokens <= CHUNK_SIZE_MAX:
                # Section fits in one chunk
                chunk = _create_chunk(
                    document, section_text, chunk_index, current_context
                )
                all_chunks.append(chunk)
                chunk_index += 1
            else:
                # Section too large — split further
                sub_chunks = _split_at_sentence_boundary(section_text, CHUNK_SIZE_TARGET)
                sub_chunks = _add_overlap(sub_chunks, CHUNK_OVERLAP)
                
                for sub_text in sub_chunks:
                    sub_text = sub_text.strip()
                    if not sub_text or count_tokens(sub_text) < 10:
                        continue
                    
                    # Try to detect subsection info
                    sub_structure = detect_legal_structure(sub_text)
                    merged_context = {**current_context}
                    for k, v in sub_structure.items():
                        merged_context[k] = v
                    
                    chunk = _create_chunk(
                        document, sub_text, chunk_index, merged_context
                    )
                    all_chunks.append(chunk)
                    chunk_index += 1
    else:
        # --------------------------------------------------------
        # Strategy B: Fallback — no structure detected
        # --------------------------------------------------------
        print(f"[CHUNKER] No legal structure detected in {document.document_id}, using recursive splitting")
        
        sub_chunks = _split_at_sentence_boundary(full_text, CHUNK_SIZE_TARGET)
        sub_chunks = _add_overlap(sub_chunks, CHUNK_OVERLAP)
        
        for sub_text in sub_chunks:
            sub_text = sub_text.strip()
            if not sub_text or count_tokens(sub_text) < 10:
                continue
            
            # Still try to detect any structure in this chunk
            structure = detect_legal_structure(sub_text)
            
            chunk = _create_chunk(
                document, sub_text, chunk_index, structure
            )
            all_chunks.append(chunk)
            chunk_index += 1
    
    print(f"[CHUNKER] {document.document_id}: {len(all_chunks)} chunks generated")
    
    return all_chunks


def _create_chunk(
    document: Document,
    text: str,
    chunk_index: int,
    context: dict,
) -> DocumentChunk:
    """Create a DocumentChunk with all available metadata."""
    
    # Determine page range for this chunk
    page_start, page_end = _find_page_range(document, text)
    
    # Generate deterministic chunk ID
    chunk_id = generate_chunk_id(
        document_id=document.document_id,
        page_start=page_start,
        chunk_index=chunk_index,
        text=text,
    )
    
    return DocumentChunk(
        chunk_id=chunk_id,
        document_id=document.document_id,
        text=text,
        page_start=page_start,
        page_end=page_end,
        chapter=context.get("chapter"),
        section=context.get("section"),
        subsection=context.get("subsection"),
        rule=context.get("rule"),
        schedule=context.get("schedule"),
        document_title=document.title,
        domain=document.domain,
        document_type=document.document_type,
        authority=document.authority,
        language=document.language,
        source_file=document.source_file,
        source_url=document.source_url,
        chunk_index=chunk_index,
    )


def _find_page_range(document: Document, chunk_text: str) -> Tuple[int, int]:
    """
    Determine which pages a chunk spans.
    Uses a simple substring search across pages.
    """
    # Take first 100 chars of the chunk for matching
    search_text = chunk_text[:100].strip()
    
    page_start = 1
    page_end = 1
    found = False
    
    for page in document.pages:
        if search_text in page.text or page.text[:50] in chunk_text:
            if not found:
                page_start = page.page_number
                found = True
            page_end = page.page_number
    
    if not found:
        # Fallback: use first/last page
        if document.pages:
            page_start = document.pages[0].page_number
            page_end = document.pages[-1].page_number
    
    return page_start, page_end


# ============================================================
# Quality report
# ============================================================

def generate_quality_report(document: Document, chunks: List[DocumentChunk]) -> dict:
    """
    Generate an ingestion quality report for a document.
    """
    if not chunks:
        return {
            "document_id": document.document_id,
            "title": document.title,
            "pages": document.total_pages,
            "characters": document.total_chars,
            "chunks": 0,
            "avg_chunk_tokens": 0,
            "min_chunk_tokens": 0,
            "max_chunk_tokens": 0,
            "sections_detected": 0,
            "pages_with_no_text": len(document.pages_with_no_text()),
        }
    
    token_counts = [count_tokens(c.text) for c in chunks]
    
    # Count unique sections detected
    sections = set()
    for c in chunks:
        if c.section:
            sections.add(c.section)
        if c.rule:
            sections.add(f"Rule {c.rule}")
    
    return {
        "document_id": document.document_id,
        "title": document.title,
        "pages": document.total_pages,
        "characters": document.total_chars,
        "chunks": len(chunks),
        "avg_chunk_tokens": sum(token_counts) // len(token_counts),
        "min_chunk_tokens": min(token_counts),
        "max_chunk_tokens": max(token_counts),
        "sections_detected": len(sections),
        "pages_with_no_text": len(document.pages_with_no_text()),
    }

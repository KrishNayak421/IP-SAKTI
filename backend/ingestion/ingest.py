"""
ingestion/ingest.py
Main orchestrator and CLI entry point for the ingestion pipeline.

Usage:
    python -m ingestion.ingest                              # Process everything
    python -m ingestion.ingest --domain patents              # Process only patents
    python -m ingestion.ingest --file data/ayush/file.pdf    # Process one file
    python -m ingestion.ingest --dry-run                     # Extract + chunk only
    python -m ingestion.ingest --force                       # Reprocess all
    python -m ingestion.ingest --dry-run --domain biodiversity
"""

import argparse
import sys
import time
from pathlib import Path
from typing import List

from ingestion.config import validate_config, DATA_DIR
from ingestion.document_models import Document, DocumentChunk
from ingestion.pdf_loader import discover_pdfs, extract_pdf
from ingestion.text_loader import discover_text_files, extract_text_file, extract_json_corpus
from ingestion.legal_chunker import chunk_document, generate_quality_report, count_tokens
from ingestion.ingestion_state import IngestionState


# ============================================================
# File discovery
# ============================================================

def discover_all_files(domain: str = None, single_file: str = None) -> List[Path]:
    """Discover all supported files in the data directory."""
    
    if single_file:
        path = Path(single_file)
        if not path.is_absolute():
            path = DATA_DIR.parent / path
        if not path.exists():
            print(f"[INGEST] ERROR: File not found: {path}")
            return []
        return [path]
    
    files = []
    
    # Discover PDFs
    pdfs = discover_pdfs(domain=domain)
    files.extend(pdfs)
    
    # Discover text files
    txts = discover_text_files(domain=domain)
    files.extend(txts)
    
    # Discover JSON corpus files (e.g., scraped Patent Rules)
    if domain:
        search_dir = DATA_DIR / domain
    else:
        search_dir = DATA_DIR
    
    json_files = sorted(search_dir.rglob("*.json")) if search_dir.exists() else []
    # Exclude document_metadata.json and scraping_errors
    json_files = [f for f in json_files if f.name not in {"document_metadata.json", "scraping_errors.json"}]
    files.extend(json_files)
    
    return files


# ============================================================
# Document loading
# ============================================================

def load_document(file_path: Path) -> Document:
    """Load a document from any supported file type."""
    ext = file_path.suffix.lower()
    
    if ext == ".pdf":
        return extract_pdf(file_path)
    elif ext == ".txt":
        return extract_text_file(file_path)
    elif ext == ".json":
        return extract_json_corpus(file_path)
    else:
        raise ValueError(f"Unsupported file type: {ext}")


# ============================================================
# Dry run display
# ============================================================

def display_dry_run(document: Document, chunks: List[DocumentChunk], max_display: int = 5):
    """Display sample chunks for dry-run inspection."""
    print(f"\n{'=' * 70}")
    print(f"Document: {document.title or document.document_id}")
    print(f"ID: {document.document_id}")
    print(f"Source: {document.source_file}")
    print(f"Domain: {document.domain}")
    print(f"Type: {document.document_type}")
    print(f"Pages: {document.total_pages}")
    print(f"Characters: {document.total_chars:,}")
    print(f"Chunks: {len(chunks)}")
    print(f"{'=' * 70}")
    
    display_count = min(len(chunks), max_display)
    
    for i in range(display_count):
        chunk = chunks[i]
        tokens = count_tokens(chunk.text)
        
        print(f"\nChunk {i + 1}/{len(chunks)}")
        print(f"{'─' * 40}")
        
        if chunk.chapter:
            print(f"Chapter: {chunk.chapter}")
        if chunk.section:
            print(f"Section: {chunk.section}")
        if chunk.rule:
            print(f"Rule: {chunk.rule}")
        if chunk.schedule:
            print(f"Schedule: {chunk.schedule}")
        
        print(f"Pages: {chunk.page_start}–{chunk.page_end}")
        print(f"Tokens: {tokens}")
        print(f"ID: {chunk.chunk_id}")
        print()
        
        # Show first 500 chars of text
        display_text = chunk.text[:500]
        if len(chunk.text) > 500:
            display_text += "\n... [truncated for display]"
        print(display_text)
        print(f"{'─' * 40}")
    
    if len(chunks) > max_display:
        print(f"\n... and {len(chunks) - max_display} more chunks")


# ============================================================
# Quality report display
# ============================================================

def display_quality_report(report: dict):
    """Display the quality report for a document."""
    print(f"\n{'─' * 50}")
    print(f"Quality Report: {report['title'] or report['document_id']}")
    print(f"{'─' * 50}")
    print(f"  Pages:               {report['pages']}")
    print(f"  Characters:          {report['characters']:,}")
    print(f"  Chunks:              {report['chunks']}")
    print(f"  Avg chunk tokens:    {report['avg_chunk_tokens']}")
    print(f"  Min chunk tokens:    {report['min_chunk_tokens']}")
    print(f"  Max chunk tokens:    {report['max_chunk_tokens']}")
    print(f"  Sections detected:   {report['sections_detected']}")
    print(f"  Pages with no text:  {report['pages_with_no_text']}")


# ============================================================
# Main pipeline
# ============================================================

def run_pipeline(
    domain: str = None,
    single_file: str = None,
    dry_run: bool = False,
    force: bool = False,
):
    """
    Main ingestion pipeline orchestrator.
    
    Pipeline flow:
    1. Validate config
    2. Discover files
    3. Load documents
    4. Check ingestion state (skip unchanged)
    5. Chunk documents
    6. [dry-run: display samples & stop]
    7. Generate embeddings
    8. Upsert to Pinecone
    9. Update ingestion state
    10. Print summary
    """
    start_time = time.time()
    
    print()
    print("=" * 60)
    print("  IP-SAKTI Sahayak — Legal Corpus Ingestion Pipeline")
    print("=" * 60)
    print()
    
    # --------------------------------------------------------
    # Step 1: Validate config
    # --------------------------------------------------------
    validate_config()
    print()
    
    # --------------------------------------------------------
    # Step 2: Discover files
    # --------------------------------------------------------
    print("[INGEST] Discovering files...")
    files = discover_all_files(domain=domain, single_file=single_file)
    
    if not files:
        print("[INGEST] No files found to process!")
        return
    
    print(f"[INGEST] Found {len(files)} files")
    for f in files:
        print(f"  - {f.relative_to(DATA_DIR.parent) if DATA_DIR.parent in f.parents or f.parent == DATA_DIR.parent else f}")
    print()
    
    # --------------------------------------------------------
    # Step 3: Load documents
    # --------------------------------------------------------
    print("[INGEST] Loading documents...")
    documents: List[Document] = []
    failed_files = []
    
    for file_path in files:
        try:
            doc = load_document(file_path)
            
            if doc.total_chars < 100:
                print(f"[INGEST] WARNING: {file_path.name} has insufficient text ({doc.total_chars} chars). Skipping.")
                failed_files.append((str(file_path), "insufficient extractable text"))
                continue
            
            documents.append(doc)
        except Exception as e:
            print(f"[INGEST] ERROR: Failed to load {file_path.name}: {e}")
            failed_files.append((str(file_path), str(e)))
    
    print(f"[INGEST] Successfully loaded {len(documents)} documents")
    print()
    
    # --------------------------------------------------------
    # Step 4: Check ingestion state
    # --------------------------------------------------------
    state = IngestionState()
    
    if force:
        print("[INGEST] --force flag set: reprocessing all documents")
        to_process = documents
        already_indexed = []
        changed = []
        new_docs = documents
    else:
        classification = state.classify_documents(documents)
        already_indexed = classification["already_indexed"]
        new_docs = classification["new"]
        changed = classification["changed"]
        to_process = new_docs + changed
        
        if already_indexed:
            print(f"[INGEST] Already indexed (unchanged): {len(already_indexed)}")
            for doc in already_indexed:
                print(f"  - {doc.document_id}")
    
    print(f"[INGEST] New documents: {len(new_docs)}")
    print(f"[INGEST] Documents changed: {len(changed)}")
    print(f"[INGEST] Documents to process: {len(to_process)}")
    print()
    
    if not to_process:
        print("[INGEST] Nothing to process. All documents are already indexed.")
        _print_summary(
            discovered=len(files),
            loaded=len(documents),
            already_indexed=len(already_indexed),
            new=0,
            changed=0,
            pages=0,
            chunks=0,
            vectors=0,
            failed=failed_files,
            elapsed=time.time() - start_time,
        )
        return
    
    # --------------------------------------------------------
    # Step 5: Chunk documents
    # --------------------------------------------------------
    print("[INGEST] Chunking documents...")
    all_chunks: List[DocumentChunk] = []
    doc_chunks_map = {}  # document_id -> list of chunks
    quality_reports = []
    
    total_pages = 0
    
    for doc in to_process:
        total_pages += doc.total_pages
        
        try:
            chunks = chunk_document(doc)
            doc_chunks_map[doc.document_id] = chunks
            all_chunks.extend(chunks)
            
            # Generate quality report
            report = generate_quality_report(doc, chunks)
            quality_reports.append(report)
            display_quality_report(report)
            
        except Exception as e:
            print(f"[INGEST] ERROR: Failed to chunk {doc.document_id}: {e}")
            failed_files.append((doc.source_file, f"chunking failed: {e}"))
    
    print(f"\n[INGEST] Total chunks generated: {len(all_chunks):,}")
    print()
    
    # --------------------------------------------------------
    # Step 6: Dry run — display and stop
    # --------------------------------------------------------
    if dry_run:
        print()
        print("=" * 60)
        print("  DRY RUN — Sample chunks (no embedding or upload)")
        print("=" * 60)
        
        for doc in to_process:
            chunks = doc_chunks_map.get(doc.document_id, [])
            if chunks:
                display_dry_run(doc, chunks, max_display=3)
        
        _print_summary(
            discovered=len(files),
            loaded=len(documents),
            already_indexed=len(already_indexed),
            new=len(new_docs),
            changed=len(changed),
            pages=total_pages,
            chunks=len(all_chunks),
            vectors=0,
            failed=failed_files,
            elapsed=time.time() - start_time,
            dry_run=True,
        )
        return
    
    # --------------------------------------------------------
    # Step 7: Generate embeddings
    # --------------------------------------------------------
    print("[INGEST] Initializing embedding service...")
    from ingestion.embeddings import EmbeddingService
    
    embed_service = EmbeddingService()
    embed_dim = embed_service.get_dimension()
    print()
    
    # --------------------------------------------------------
    # Step 8: Connect to Pinecone
    # --------------------------------------------------------
    print("[INGEST] Connecting to Pinecone...")
    from ingestion.pinecone_store import PineconeStore
    
    store = PineconeStore(embedding_dimension=embed_dim)
    store.connect()
    print()
    
    # --------------------------------------------------------
    # Step 9: Embed and upsert per document
    # --------------------------------------------------------
    total_vectors = 0
    
    for doc in to_process:
        chunks = doc_chunks_map.get(doc.document_id, [])
        if not chunks:
            continue
        
        print(f"[INGEST] Processing {doc.document_id} ({len(chunks)} chunks)...")
        
        try:
            # Generate embeddings
            texts = [c.text for c in chunks]
            embeddings = embed_service.embed_texts(texts)
            
            # Upsert to Pinecone
            upserted = store.upsert_chunks(chunks, embeddings)
            total_vectors += upserted
            
            # Update state
            state.update(
                document_id=doc.document_id,
                content_hash=doc.content_hash,
                chunk_count=len(chunks),
                vector_count=upserted,
                source_file=doc.source_file,
            )
            state.save()
            
            print(f"[INGEST] ✓ {doc.document_id}: {upserted} vectors upserted")
            
        except Exception as e:
            print(f"[INGEST] ERROR: Failed to process {doc.document_id}: {e}")
            failed_files.append((doc.source_file, str(e)))
    
    # --------------------------------------------------------
    # Step 10: Summary
    # --------------------------------------------------------
    _print_summary(
        discovered=len(files),
        loaded=len(documents),
        already_indexed=len(already_indexed),
        new=len(new_docs),
        changed=len(changed),
        pages=total_pages,
        chunks=len(all_chunks),
        vectors=total_vectors,
        failed=failed_files,
        elapsed=time.time() - start_time,
    )


def _print_summary(
    discovered: int,
    loaded: int,
    already_indexed: int,
    new: int,
    changed: int,
    pages: int,
    chunks: int,
    vectors: int,
    failed: list,
    elapsed: float,
    dry_run: bool = False,
):
    """Print the final ingestion summary."""
    print()
    print("=" * 60)
    print("  INGESTION SUMMARY" + (" (DRY RUN)" if dry_run else ""))
    print("=" * 60)
    print()
    print(f"  Documents discovered:     {discovered}")
    print(f"  Documents loaded:         {loaded}")
    print(f"  Already indexed:          {already_indexed}")
    print(f"  New documents:            {new}")
    print(f"  Documents changed:        {changed}")
    print(f"  Successfully processed:   {loaded - len(failed)}")
    print(f"  Failed:                   {len(failed)}")
    print()
    print(f"  Pages processed:          {pages:,}")
    print(f"  Chunks generated:         {chunks:,}")
    if not dry_run:
        print(f"  Vectors upserted:         {vectors:,}")
    print()
    print(f"  Elapsed time:             {elapsed:.1f}s")
    
    if failed:
        print()
        print("  Failed documents:")
        for file_path, reason in failed:
            print(f"    - {file_path}")
            print(f"      Reason: {reason}")
    
    print()
    print("=" * 60)
    print()


# ============================================================
# CLI entry point
# ============================================================

def main():
    parser = argparse.ArgumentParser(
        description="IP-SAKTI Sahayak — Legal Corpus Ingestion Pipeline",
        prog="python -m ingestion.ingest",
    )
    
    parser.add_argument(
        "--domain",
        type=str,
        default=None,
        help="Process only documents from a specific domain folder (e.g., patents, ayush, biodiversity)",
    )
    
    parser.add_argument(
        "--file",
        type=str,
        default=None,
        help="Process a single file (relative or absolute path)",
    )
    
    parser.add_argument(
        "--dry-run",
        action="store_true",
        default=False,
        help="Extract and chunk only — do not embed or upload to Pinecone",
    )
    
    parser.add_argument(
        "--force",
        action="store_true",
        default=False,
        help="Reprocess all documents even if they appear unchanged",
    )
    
    args = parser.parse_args()
    
    try:
        run_pipeline(
            domain=args.domain,
            single_file=args.file,
            dry_run=args.dry_run,
            force=args.force,
        )
    except KeyboardInterrupt:
        print("\n[INGEST] Interrupted by user")
        sys.exit(1)
    except Exception as e:
        print(f"\n[INGEST] FATAL ERROR: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)


if __name__ == "__main__":
    main()

# PDF Ingestion & Embedding Pipeline Implementation Details
**IP-SAKTI Sahayak Backend**

---

## 1. Architecture & Design Overview

The **IP-SAKTI Sahayak Ingestion & Embedding Pipeline** is a modular, production-ready system designed to process Indian legal and regulatory documents (Ayurveda, Patents, Trademarks, Designs, TKDL, Biological Diversity). It converts heterogenous source documents (PDF, TXT, JSON) into high-dimensional vector embeddings with rich legal metadata and persists them in **Pinecone**.

### Key Architectural Highlights
- **Legal Document Structure Awareness**: Specifically parses legal structural units (Chapters, Sections, Rules, Schedules, Subsections) and prepends parent structural context to each chunk text for enhanced downstream RAG retrieval quality.
- **BAAI/bge-m3 Dense Embeddings**: Utilizes the state-of-the-art multilingual legal embedding model (`BAAI/bge-m3`) generating 1024-dimensional normalized dense vectors.
- **Pinecone Vector Database**: Vector storage using Pinecone Serverless with cosine similarity metric.
- **Idempotent & Incremental Ingestion**: Computes SHA-256 content hashes for files and deterministic vector IDs (`doc_id#chunk_index_hash`). Tracks state in a local registry (`state.json`) to bypass re-embedding unchanged documents.
- **Scanned Document Detection**: Identifies image-only / scanned PDF pages (low character count density) to prevent zero-quality vector ingestion and logs warnings for OCR.
- **Extensible Architecture**: Fully decoupled from FastAPI app endpoints; easily extensible to support HTML scrapers, government gazette notifications, or circulars.

---

## 2. High-Level Pipeline Flow

```mermaid
flowchart TD
    A[Corpus Files: PDF / TXT / JSON] --> B[File Ingestion & SHA-256 Hash Check]
    B --> C{State Changed / Forced?}
    C -- No --> D[Skip Processing]
    C -- Yes --> E[Document Parser / Loader]
    E --> F[Scanned Page & Density Inspector]
    F --> G[Metadata Extractor & Catalog Enrichment]
    G --> H[Legal Structure-Aware Chunker]
    H --> I[Context-Enhanced Document Chunks]
    I --> J[BAAI/bge-m3 Dense Vector Generator]
    J --> K[Batched Pinecone Vector Upsert]
    K --> L[Update Local Ingestion State Registry]
```

---

## 3. Directory Structure

```
backend/
├── ingestion/
│   ├── __init__.py          # Package initialization & public API exports
│   ├── __main__.py          # Module execution CLI wrapper (python -m ingestion)
│   ├── config.py            # Pydantic Settings & environment variables validation
│   ├── document_models.py   # Core dataclasses (Document, DocumentChunk)
│   ├── vector_ids.py        # Idempotent deterministic vector ID generator
│   ├── metadata.py          # Metadata engine & catalog mapping reader
│   ├── pdf_loader.py        # PyMuPDF parser with scanned page detection
│   ├── text_loader.py       # TXT loader & JSON scraper loader
│   ├── legal_chunker.py     # Legal hierarchy & recursive regex chunker
│   ├── embeddings.py        # BAAI/bge-m3 SentenceTransformer wrapper
│   ├── pinecone_store.py    # Pinecone Index manager & batched upsert engine
│   ├── ingestion_state.py   # State tracking & SHA-256 hash registry
│   └── ingest.py            # Orchestrator script & CLI execution entrypoint
├── data/
│   └── document_metadata.json # Curated catalog mapping doc IDs to rich metadata
├── tests/
│   ├── test_pdf_loader.py   # Unit tests for PDF extraction & OCR detection
│   ├── test_chunker.py      # Unit tests for legal regex chunking logic
│   ├── test_embeddings.py   # Unit tests for vector dimensions & normalization
│   ├── test_metadata.py     # Unit tests for domain inference & catalog overrides
│   └── test_vector_ids.py   # Unit tests for deterministic vector ID generation
```

---

## 4. Module Breakdown & Technical Specification

### 4.1 Configuration Management (`ingestion/config.py`)
- **Purpose**: Centralized type-checked configuration loaded from `.env` using Pydantic Settings.
- **Key Parameters**:
  - `PINECONE_API_KEY`: Authentication key for Pinecone.
  - `PINECONE_INDEX_NAME`: Default index `ip-sakti-legal`.
  - `EMBEDDING_MODEL_NAME`: Defaults to `BAAI/bge-m3`.
  - `EMBEDDING_DIMENSION`: `1024`.
  - `CHUNK_SIZE` / `CHUNK_OVERLAP`: `1000` chars / `200` chars fallback.
  - `SCANNED_PAGE_THRESHOLD`: Ratio threshold for scanned PDF detection (`0.5`).

### 4.2 Core Data Models (`ingestion/document_models.py`)
- **`Document`**:
  - `doc_id`: Slug identifier (e.g., `patents_act_1970`).
  - `file_path`: Source path.
  - `file_type`: Format (`pdf`, `txt`, `json`).
  - `full_text`: Extracted plain text content.
  - `pages`: List of per-page text & metadata.
  - `file_hash`: SHA-256 hash string.
  - `metadata`: Legal metadata object.
- **`DocumentChunk`**:
  - `chunk_id`: Deterministic vector ID (`doc_id#chunk_index_hash`).
  - `doc_id`: Parent document ID.
  - `text`: Primary text payload.
  - `context_enhanced_text`: Text prepended with structural header lineage `[Document: ... | Chapter: ... | Section: ...]`.
  - `chunk_index`: 0-indexed position within document.
  - `start_page` / `end_page`: 1-indexed page boundaries.
  - `chapter_title`, `section_title`, `rule_title`: Extracted structural headers.

### 4.3 Document Parsers & Loaders (`ingestion/pdf_loader.py` & `text_loader.py`)
- **PDF Loader (`pdf_loader.py`)**:
  - Employs `fitz` (PyMuPDF) for fast page-by-page text extraction.
  - Inspects text length per page; tracks scanned page count.
  - Flags documents with >50% low-density pages as scanned and logs warnings.
- **Text & JSON Loader (`text_loader.py`)**:
  - Parsers for raw `.txt` legal documents.
  - Custom loader for structured JSON scraped files (e.g., Patent Rules scraper output), reconstructing canonical section headers and body blocks cleanly.

### 4.4 Legal Structure-Aware Chunker (`ingestion/legal_chunker.py`)
- **Regex Legal Heading Matchers**:
  - Chapters: `CHAPTER [I|V|X|0-9]+`
  - Sections: `SECTION [0-9]+` or `[0-9]+\.`
  - Rules: `RULE [0-9]+`
  - Schedules: `SCHEDULE [I|V|X|0-9]+`
  - Clauses / Subsections: `(1)`, `(a)`, `(i)`
- **Hierarchical Splitting**: Splits document into logical nodes based on matched legal headings.
- **Context Injection**: Prepends hierarchical lineage (`[Document: Patents Act 1970 | Chapter: II | Section: 3 - What are not inventions]`) to chunk text before embedding, ensuring dense vectors encode structural context.
- **Fallback Sliding Window**: For non-structured blocks or text exceeding max character length, applies sliding character window chunking with configurable overlap (`CHUNK_OVERLAP=200`).

### 4.5 Idempotency & Deterministic Identifiers (`ingestion/vector_ids.py` & `ingestion_state.py`)
- **Deterministic Vector IDs**: Generates IDs using format `f"{doc_id}#{chunk_index:04d}_{hash_prefix}"`. Running ingestion repeatedly produces identical vector IDs, resulting in Pinecone upsert overwrites rather than duplication.
- **State Tracker (`ingestion_state.py`)**:
  - Maintains `backend/ingestion_state/state.json`.
  - Maps relative file path -> `{ file_hash, doc_id, num_chunks, last_ingested }`.
  - Skips files whose SHA-256 hash matches the recorded state.

### 4.6 Legal Metadata Engine (`ingestion/metadata.py` & `data/document_metadata.json`)
- **Domain Inference**: Automatically infers legal domain (`ayush`, `patents`, `trademarks`, `designs`, `biodiversity`, `traditional_knowledge`) based on subfolder structure.
- **Catalog Overrides (`document_metadata.json`)**: Curated JSON catalog mapping `doc_id` to:
  - `title`: Canonical legal document title.
  - `authority`: Enacting government body (e.g., Ministry of Ayush, CGPDTM).
  - `publication_date`: Legal enactment date.
  - `regulatory_scope`: Acts, Rules, Guidelines, or Circulars.

### 4.7 Vector Embeddings Engine (`ingestion/embeddings.py`)
- Uses HuggingFace `BAAI/bge-m3` embedding model via `sentence-transformers`.
- Generates 1024-dimensional dense vectors.
- Applies L2 vector normalization (`normalize_embeddings=True`) for high-precision Cosine distance comparison.
- Batch processing for maximum GPU/CPU throughput.

### 4.8 Vector DB Storage Layer (`ingestion/pinecone_store.py`)
- Manages connection using official `pinecone-client` SDK.
- Auto-checks index existence (`ip-sakti-legal`); creates Pinecone Serverless index if missing (Dimension: `1024`, Metric: `cosine`).
- Upserts vector records in configurable batches (default `100` vectors/batch).
- Stores rich payload metadata: `doc_id`, `domain`, `title`, `authority`, `start_page`, `end_page`, `chapter_title`, `section_title`, `rule_title`, `text`.

### 4.9 Orchestrator CLI (`ingestion/ingest.py` & `ingestion/__main__.py`)
- Command line flags:
  - `--dir`: Custom data directory (defaults to `backend/data`).
  - `--force`: Force re-processing and re-embedding of all files regardless of state.
  - `--dry-run`: Parse and chunk documents without generating embeddings or calling Pinecone.
  - `--batch-size`: Custom batch size for Pinecone upserts.
- Interactive log output with summary table of processed, skipped, and failed documents.

---

## 5. Verification & Testing

The pipeline has been thoroughly verified using a dedicated `pytest` suite in `backend/tests/`:

| Test Suite | File Path | Verified Functionality | Status |
|---|---|---|---|
| PDF Loader | `tests/test_pdf_loader.py` | Page extraction, text density check, scanned PDF detection | PASSED |
| Legal Chunker | `tests/test_chunker.py` | Structural regex matching, context prepending, character sliding fallbacks | PASSED |
| Vector IDs | `tests/test_vector_ids.py` | Deterministic ID format, chunk hashing, idempotency | PASSED |
| Metadata Engine | `tests/test_metadata.py` | Directory domain inferencing, `document_metadata.json` lookup | PASSED |
| Embeddings | `tests/test_embeddings.py` | Model loading (`bge-m3`), 1024 dimension output, normalization | PASSED |

---

## 6. How to Run the Ingestion Pipeline

### 1. Execute Ingestion via Python Module
```bash
# Run full incremental pipeline
python -m ingestion.ingest

# Force re-ingestion of all documents
python -m ingestion.ingest --force

# Perform dry run (testing extraction/chunking without vector upserts)
python -m ingestion.ingest --dry-run
```

### 2. Run Test Suite
```bash
# Run all unit tests
pytest backend/tests/ -v
```

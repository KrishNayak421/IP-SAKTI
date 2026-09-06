"""
ingestion/metadata.py
Document identification and metadata inference.

Generates stable document IDs from filenames and infers metadata
(title, domain, document_type, authority) from folder structure
and filename patterns. Supports optional manual overrides via
data/document_metadata.json.
"""

import json
import re
from pathlib import Path
from typing import Dict, Optional, Any

from ingestion.config import DOCUMENT_METADATA_FILE, DATA_DIR


# ============================================================
# Manual metadata overrides (loaded once)
# ============================================================

_metadata_overrides: Optional[Dict[str, Any]] = None


def _load_overrides() -> Dict[str, Any]:
    """Load optional document_metadata.json if it exists."""
    global _metadata_overrides
    if _metadata_overrides is not None:
        return _metadata_overrides
    
    if DOCUMENT_METADATA_FILE.exists():
        try:
            with open(DOCUMENT_METADATA_FILE, "r", encoding="utf-8") as f:
                _metadata_overrides = json.load(f)
            print(f"[METADATA] Loaded {len(_metadata_overrides)} manual metadata entries from {DOCUMENT_METADATA_FILE.name}")
        except Exception as e:
            print(f"[METADATA] WARNING: Failed to load metadata overrides: {e}")
            _metadata_overrides = {}
    else:
        _metadata_overrides = {}
    
    return _metadata_overrides


# ============================================================
# Document ID generation
# ============================================================

def generate_document_id(file_path: str) -> str:
    """
    Generate a stable, human-readable document_id from the file path.
    
    Examples:
        data/ayush/2016DrugsandCosmeticsAct1940Rules1945.pdf
        -> drugs_and_cosmetics_act_1940_rules_1945
        
        data/biodiversity/act-2003.pdf
        -> biodiversity_act_2003
        
        data/patents/patent_rules_2003.txt
        -> patent_rules_2003
    """
    path = Path(file_path)
    stem = path.stem  # filename without extension
    parent = path.parent.name  # immediate parent folder
    
    # Clean the filename: remove common prefixes like "Sih_", "2016", leading numbers
    cleaned = stem
    
    # Remove "Sih_" prefix (project-specific)
    cleaned = re.sub(r'^[Ss]ih_', '', cleaned)
    
    # Remove leading year prefixes like "2016" at the start of filenames
    cleaned = re.sub(r'^(19|20)\d{2}', '', cleaned)
    
    # Convert camelCase and PascalCase to underscores
    cleaned = re.sub(r'([a-z])([A-Z])', r'\1_\2', cleaned)
    
    # Replace hyphens, dots, and multiple underscores with single underscore
    cleaned = re.sub(r'[-.\s]+', '_', cleaned)
    
    # Lowercase
    cleaned = cleaned.lower()
    
    # Remove trailing/leading underscores
    cleaned = cleaned.strip('_')
    
    # Remove duplicate underscores
    cleaned = re.sub(r'_+', '_', cleaned)
    
    # If the cleaned name is too generic (e.g., "act_2003"), prepend the domain
    generic_patterns = ['act', 'rules', 'guidelines', 'sop', 'practice']
    words = cleaned.split('_')
    if len(words) <= 3 and any(w in generic_patterns for w in words):
        # Prepend domain folder to make it unique
        cleaned = f"{parent}_{cleaned}"
    
    return cleaned


# ============================================================
# Metadata inference
# ============================================================

# Known document type patterns
_DOC_TYPE_PATTERNS = [
    (r'\bact\b', 'act'),
    (r'\brules?\b', 'rules'),
    (r'\bguidelines?\b', 'guidelines'),
    (r'\bsop\b', 'sop'),
    (r'\bpractice\b', 'practice_manual'),
    (r'\bnotification\b', 'notification'),
    (r'\bcircular\b', 'circular'),
    (r'\bclassification\b', 'classification'),
    (r'\bamendment\b', 'amendment'),
    (r'\bprocess\b', 'process_guide'),
    (r'\bdeclaration\b', 'declaration'),
]

# Known authority patterns
_AUTHORITY_PATTERNS = [
    (r'patent', 'IP India / Controller General of Patents'),
    (r'trademark', 'IP India / Trade Marks Registry'),
    (r'design', 'IP India / Controller General of Designs'),
    (r'gi|geographical.?indication', 'GI Registry / DPIIT'),
    (r'drug|cosmetic|ayush', 'Ministry of AYUSH / CDSCO'),
    (r'bio|diversity', 'National Biodiversity Authority'),
]

# Domain from folder name
_DOMAIN_MAP = {
    'patents': 'patents',
    'trademarks': 'trademarks',
    'designs': 'designs',
    'gi': 'geographical_indications',
    'ayush': 'ayush',
    'biodiversity': 'biodiversity',
    'traditional_knowledge': 'traditional_knowledge',
}


def _infer_title(stem: str) -> str:
    """Convert a filename stem into a reasonable title."""
    # Remove Sih_ prefix
    title = re.sub(r'^[Ss]ih_', '', stem)
    # Remove leading year
    title = re.sub(r'^(19|20)\d{2}', '', title)
    # Convert separators to spaces
    title = re.sub(r'[-_]+', ' ', title)
    # Convert camelCase
    title = re.sub(r'([a-z])([A-Z])', r'\1 \2', title)
    # Title case
    title = title.strip().title()
    return title


def _infer_document_type(text: str) -> Optional[str]:
    """Infer document type from filename/title text."""
    text_lower = text.lower()
    for pattern, doc_type in _DOC_TYPE_PATTERNS:
        if re.search(pattern, text_lower):
            return doc_type
    return None


def _infer_authority(text: str) -> Optional[str]:
    """Infer issuing authority from filename/domain text."""
    text_lower = text.lower()
    for pattern, authority in _AUTHORITY_PATTERNS:
        if re.search(pattern, text_lower):
            return authority
    return "Government of India"


def _infer_domain(folder_name: str) -> Optional[str]:
    """Map folder name to domain."""
    return _DOMAIN_MAP.get(folder_name.lower())


def enrich_document_metadata(document_id: str, source_file: str) -> Dict[str, Any]:
    """
    Build complete metadata for a document.
    
    Priority:
    1. Manual overrides from document_metadata.json (highest)
    2. Inferred from folder structure and filename (fallback)
    
    Returns a dict with keys: title, domain, document_type, authority, language, source_url
    """
    overrides = _load_overrides()
    
    path = Path(source_file)
    parent = path.parent.name
    stem = path.stem
    
    # Start with inferred values
    metadata = {
        "title": _infer_title(stem),
        "domain": _infer_domain(parent),
        "document_type": _infer_document_type(f"{parent} {stem}"),
        "authority": _infer_authority(f"{parent} {stem}"),
        "language": "en",
        "source_url": None,
    }
    
    # Apply manual overrides if available
    if document_id in overrides:
        manual = overrides[document_id]
        for key in metadata:
            if key in manual and manual[key] is not None:
                metadata[key] = manual[key]
        print(f"[METADATA] Applied manual overrides for: {document_id}")
    
    return metadata

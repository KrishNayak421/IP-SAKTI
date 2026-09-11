"""
rag/fusion.py
Reciprocal Rank Fusion (RRF) implementation for merging dense and sparse retrieval results.
"""

from typing import List, Dict, Any, Optional
from rag.config import RRF_K, RRF_TOP_K


def reciprocal_rank_fusion(
    dense_documents: List[Dict[str, Any]],
    sparse_documents: List[Dict[str, Any]],
    k: int = RRF_K,
    top_k: int = RRF_TOP_K,
) -> List[Dict[str, Any]]:
    """
    Merge and deduplicate ranked result lists from dense and sparse retrieval
    using Reciprocal Rank Fusion.

    RRF_score(d) = sum_{m in {dense, sparse}} 1 / (k + rank_m(d))

    Parameters:
    - dense_documents: List of candidate dicts from dense vector search (sorted by dense score).
    - sparse_documents: List of candidate dicts from BM25 sparse search (sorted by BM25 score).
    - k: Smoothing constant (default: 60).
    - top_k: Maximum number of merged documents to return.

    Returns:
    - Merged, deduplicated candidate dicts sorted by rrf_score descending.
    """
    fused_scores: Dict[str, float] = {}
    doc_lookup: Dict[str, Dict[str, Any]] = {}
    dense_ranks: Dict[str, int] = {}
    sparse_ranks: Dict[str, int] = {}

    # 1. Process dense rankings (1-indexed)
    for rank, doc in enumerate(dense_documents, start=1):
        chunk_id = doc.get("chunk_id")
        if not chunk_id:
            continue
        score_increment = 1.0 / (k + rank)
        fused_scores[chunk_id] = fused_scores.get(chunk_id, 0.0) + score_increment
        dense_ranks[chunk_id] = rank
        if chunk_id not in doc_lookup:
            doc_lookup[chunk_id] = dict(doc)
        else:
            # Merge missing keys
            for key, val in doc.items():
                if val is not None and doc_lookup[chunk_id].get(key) is None:
                    doc_lookup[chunk_id][key] = val

    # 2. Process sparse rankings (1-indexed)
    for rank, doc in enumerate(sparse_documents, start=1):
        chunk_id = doc.get("chunk_id")
        if not chunk_id:
            continue
        score_increment = 1.0 / (k + rank)
        fused_scores[chunk_id] = fused_scores.get(chunk_id, 0.0) + score_increment
        sparse_ranks[chunk_id] = rank
        if chunk_id not in doc_lookup:
            doc_lookup[chunk_id] = dict(doc)
        else:
            # Merge missing keys
            for key, val in doc.items():
                if val is not None and doc_lookup[chunk_id].get(key) is None:
                    doc_lookup[chunk_id][key] = val

    # 3. Build fused result list
    fused_results = []
    for chunk_id, rrf_score in fused_scores.items():
        doc = doc_lookup[chunk_id]
        merged_doc = dict(doc)
        merged_doc["rrf_score"] = rrf_score
        merged_doc["dense_rank"] = dense_ranks.get(chunk_id)
        merged_doc["sparse_rank"] = sparse_ranks.get(chunk_id)
        merged_doc["score"] = rrf_score  # Update generic score for consumers
        fused_results.append(merged_doc)

    # 4. Sort descending by RRF score
    fused_results.sort(key=lambda x: x["rrf_score"], reverse=True)

    return fused_results[:top_k]

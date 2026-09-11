"""
rag/reranker.py
Cross-Encoder Semantic Reranking for candidate legal documents.
Uses a production cross-encoder model to score (query, document) pairs.
"""

import logging
import traceback
from typing import List, Dict, Any, Optional

from rag.config import RERANK_TOP_K, MIN_RERANK_SCORE, RERANKER_MODEL
from rag.state import RAGState

logger = logging.getLogger(__name__)

# Global singleton instance for the CrossEncoder
_cross_encoder_instance = None


def get_cross_encoder(model_name: str = RERANKER_MODEL):
    """
    Lazy-load and cache the SentenceTransformers CrossEncoder model.
    Avoids re-instantiating the model on every query.
    """
    global _cross_encoder_instance
    if _cross_encoder_instance is None:
        try:
            print(f"[RAG_RERANKER] Loading CrossEncoder model '{model_name}'...")
            from sentence_transformers import CrossEncoder
            _cross_encoder_instance = CrossEncoder(model_name)
            print(f"[RAG_RERANKER] CrossEncoder '{model_name}' loaded successfully.")
        except Exception as e:
            print(f"[RAG_RERANKER] ERROR loading CrossEncoder model '{model_name}': {e}")
            traceback.print_exc()
            _cross_encoder_instance = None
    return _cross_encoder_instance


def rerank_documents(
    query: str,
    candidates: List[Dict[str, Any]],
    top_k: int = RERANK_TOP_K,
    min_score: float = MIN_RERANK_SCORE,
    model_name: str = RERANKER_MODEL,
) -> List[Dict[str, Any]]:
    """
    Rerank candidate documents against the query using a Cross-Encoder.
    Falls back to the input candidate ordering if the model is unavailable or errors out.
    """
    if not candidates:
        return []

    if not query:
        print("[RAG_RERANKER] Query empty; returning top candidates without reranking.")
        return candidates[:top_k]

    try:
        model = get_cross_encoder(model_name)
        if model is None:
            print("[RAG_RERANKER] WARNING: CrossEncoder unavailable. Falling back to input ranking.")
            return candidates[:top_k]

        # Build (query, document_text) pairs for cross-attention
        pairs = []
        for doc in candidates:
            title = doc.get("title") or doc.get("document_title", "")
            section = doc.get("section_title") or doc.get("rule_title", "")
            body = doc.get("text", "")
            header = f"{title} - {section}".strip(" -")
            content = f"{header}: {body}" if header else body
            pairs.append((query, content))

        # Predict cross-encoder relevance scores
        scores = model.predict(pairs)

        scored_candidates = []
        for doc, score in zip(candidates, scores):
            doc_copy = dict(doc)
            rerank_score = float(score)
            doc_copy["rerank_score"] = rerank_score
            doc_copy["score"] = rerank_score  # Update generic score for downstream consumers
            if rerank_score >= min_score:
                scored_candidates.append(doc_copy)

        # Sort descending by cross-encoder score
        scored_candidates.sort(key=lambda x: x["rerank_score"], reverse=True)

        selected = scored_candidates[:top_k]
        print(f"[RAG_RERANKER] Reranked {len(candidates)} candidates -> selected top {len(selected)} (best score: {selected[0]['rerank_score']:.4f} if selected else N/A).")
        return selected

    except Exception as e:
        print(f"[RAG_RERANKER] ERROR during cross-encoder prediction: {e}")
        traceback.print_exc()
        # Graceful fallback: return candidates in their existing order
        print("[RAG_RERANKER] Falling back to pre-reranked order.")
        return candidates[:top_k]


def rerank(state: RAGState) -> RAGState:
    """
    LangGraph Node: rerank
    Reranks candidate documents using Cross-Encoder semantic scoring.
    Compatible with both RAGState and RoadmapState.
    """
    print("[RAG_GRAPH] Node: rerank (Cross-Encoder Semantic Scoring)")
    query = state.get("retrieval_query") or state.get("question", "")
    candidates = state.get("candidate_documents", []) or state.get("fused_documents", [])

    print(f"[RAG_RERANKER] Evaluating {len(candidates)} candidates for query: '{query[:50]}...'")

    reranked = rerank_documents(
        query=query,
        candidates=candidates,
        top_k=RERANK_TOP_K,
        min_score=MIN_RERANK_SCORE,
        model_name=RERANKER_MODEL,
    )

    state["reranked_documents"] = reranked
    return state

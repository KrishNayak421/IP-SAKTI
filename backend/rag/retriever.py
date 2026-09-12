"""
rag/retriever.py
Hybrid Retrieval combining Dense (Pinecone BGE-M3) and Sparse (BM25)
with Reciprocal Rank Fusion (RRF) and domain filtering.
"""

import traceback
from typing import List, Dict, Any, Optional

from rag.config import DENSE_TOP_K, SPARSE_TOP_K, RRF_TOP_K, RRF_K
from rag.fusion import reciprocal_rank_fusion
from rag.sparse_retriever import get_sparse_index
from rag.state import RAGState
from ingestion.embeddings import EmbeddingService
from ingestion.pinecone_store import PineconeStore

EMBEDDING_DIMENSION = 1024

# Lazy initialization of services to avoid startup overhead
_embedding_service = None
_pinecone_store = None


def get_embedding_service() -> EmbeddingService:
    global _embedding_service
    if _embedding_service is None:
        _embedding_service = EmbeddingService()
    return _embedding_service


def get_pinecone_store() -> PineconeStore:
    global _pinecone_store
    if _pinecone_store is None:
        _pinecone_store = PineconeStore(embedding_dimension=EMBEDDING_DIMENSION)
        _pinecone_store.connect()
    return _pinecone_store


def retrieve_dense(
    query: str,
    domains: Optional[List[str]] = None,
    top_k: int = DENSE_TOP_K
) -> List[Dict[str, Any]]:
    """
    Perform dense semantic retrieval using BAAI/bge-m3 embeddings on Pinecone.
    """
    try:
        embedder = get_embedding_service()
        query_vector = embedder.embed_single(query)

        store = get_pinecone_store()

        filter_dict = None
        if domains:
            filter_dict = {"domain": {"$in": domains}}

        matches = store.search(
            query_embedding=query_vector,
            top_k=top_k,
            filter_dict=filter_dict
        )

        candidates = []
        for match in matches:
            metadata = match.get("metadata", {})
            score = match.get("score")
            candidates.append({
                "chunk_id": match.get("id"),
                "score": score,
                "dense_score": score,
                **metadata
            })

        print(f"[RAG_RETRIEVER] Dense search retrieved {len(candidates)} candidates.")
        return candidates
    except Exception as e:
        print(f"[RAG_RETRIEVER] ERROR in dense retrieval: {e}")
        traceback.print_exc()
        return []


def retrieve_sparse(
    query: str,
    domains: Optional[List[str]] = None,
    top_k: int = SPARSE_TOP_K
) -> List[Dict[str, Any]]:
    """
    Perform sparse lexical retrieval using BM25 with domain filtering.
    """
    try:
        sparse_index = get_sparse_index()
        candidates = sparse_index.search(
            query=query,
            domains=domains,
            top_k=top_k
        )
        print(f"[RAG_RETRIEVER] Sparse BM25 search retrieved {len(candidates)} candidates.")
        return candidates
    except Exception as e:
        print(f"[RAG_RETRIEVER] ERROR in sparse retrieval: {e}")
        traceback.print_exc()
        return []


def retrieve(state: RAGState) -> RAGState:
    """
    LangGraph Node: retrieve
    Executes hybrid retrieval:
    1. Dense retrieval (BGE-M3 + Pinecone)
    2. Sparse retrieval (BM25)
    3. Reciprocal Rank Fusion (RRF)
    Updates RAGState with dense, sparse, fused, and candidate documents.
    """
    print("[RAG_GRAPH] Node: retrieve (Hybrid: Dense + Sparse + RRF)")
    query = state.get("retrieval_query", state.get("question", ""))
    domains = state.get("relevant_domains", [])

    print(f"[RAG_RETRIEVER] Query: '{query[:60]}...' | Domains: {domains}")

    # 1. Dense Retrieval
    try:
        dense_docs = retrieve_dense(query=query, domains=domains, top_k=DENSE_TOP_K)
    except Exception as e:
        print(f"[RAG_RETRIEVER] Dense retrieval exception caught: {e}")
        dense_docs = []

    # 2. Sparse Lexical Retrieval
    try:
        sparse_docs = retrieve_sparse(query=query, domains=domains, top_k=SPARSE_TOP_K)
    except Exception as e:
        print(f"[RAG_RETRIEVER] Sparse retrieval exception caught: {e}")
        sparse_docs = []

    # 3. Reciprocal Rank Fusion
    if dense_docs and sparse_docs:
        fused_docs = reciprocal_rank_fusion(
            dense_documents=dense_docs,
            sparse_documents=sparse_docs,
            k=RRF_K,
            top_k=RRF_TOP_K
        )
        print(f"[RAG_RETRIEVER] RRF fusion merged {len(dense_docs)} dense + {len(sparse_docs)} sparse into {len(fused_docs)} candidates.")
    elif dense_docs:
        print("[RAG_RETRIEVER] Sparse retrieval returned empty; falling back to dense-only candidates.")
        fused_docs = dense_docs[:RRF_TOP_K]
    elif sparse_docs:
        print("[RAG_RETRIEVER] Dense retrieval returned empty; falling back to sparse-only candidates.")
        fused_docs = sparse_docs[:RRF_TOP_K]
    else:
        print("[RAG_RETRIEVER] WARNING: Both dense and sparse retrieval returned 0 candidates.")
        fused_docs = []

    # 4. Populate state for LangGraph
    state["dense_documents"] = dense_docs
    state["sparse_documents"] = sparse_docs
    state["fused_documents"] = fused_docs
    state["candidate_documents"] = fused_docs

    return state

from typing import List, Dict, Any, Optional
import traceback
from rag.retriever import retrieve_dense, retrieve_sparse
from rag.fusion import reciprocal_rank_fusion
from rag.reranker import rerank_documents

KNOWN_DOMAINS = {
    "patents", "trademarks", "designs", "geographical_indications", "biodiversity", "ayush"
}

DOMAIN_SYNONYMS = {
    "patent": "patents",
    "trademark": "trademarks",
    "design": "designs",
    "gi": "geographical_indications",
    "bio": "biodiversity",
    "abs": "biodiversity",
    "tk": "patents",
    "traditional_knowledge": "patents",
}

class RAGAdapter:
    """
    Production Hybrid RAG Adapter:
    Executes Dense BGE-M3 + Sparse BM25 retrieval, merges candidates with
    Reciprocal Rank Fusion (RRF), and applies Cross-Encoder semantic reranking.
    Features automatic domain relaxation to prevent 0-match filter failures.
    """
    def __init__(self):
        pass

    async def search(self, query: str, domains: Optional[List[str]] = None, top_k: int = 15) -> List[Dict[str, Any]]:
        if not query or not query.strip():
            return []

        clean_query = query.strip()
        print(f"[RAG_ADAPTER] Hybrid Search: '{clean_query[:60]}...' | Requested domains: {domains}")

        # 1. Normalize domains against known Pinecone domains
        valid_domains = None
        if domains:
            mapped = []
            for d in domains:
                d_lower = d.lower().strip()
                if d_lower in KNOWN_DOMAINS:
                    mapped.append(d_lower)
                elif d_lower in DOMAIN_SYNONYMS:
                    mapped.append(DOMAIN_SYNONYMS[d_lower])
            if mapped:
                valid_domains = list(set(mapped))
            else:
                # Requested domains have no direct match in DB (e.g. ayush/fssai)
                # Relax domain filter to avoid returning 0 results
                print(f"[RAG_ADAPTER] Domains {domains} not in index; searching entire corpus.")
                valid_domains = None

        # 2. Dense Semantic Retrieval (BGE-M3 + Pinecone)
        try:
            dense_docs = retrieve_dense(query=clean_query, domains=valid_domains, top_k=max(25, top_k * 2))
            if valid_domains and len(dense_docs) < 3:
                print(f"[RAG_ADAPTER] Filtered dense search returned only {len(dense_docs)}; relaxing domain filter.")
                relaxed_dense = retrieve_dense(query=clean_query, domains=None, top_k=max(25, top_k * 2))
                if len(relaxed_dense) > len(dense_docs):
                    dense_docs = relaxed_dense
        except Exception as e:
            print(f"[RAG_ADAPTER] Dense retrieval error: {e}")
            traceback.print_exc()
            dense_docs = []

        # 3. Sparse Lexical Retrieval (BM25)
        try:
            sparse_docs = retrieve_sparse(query=clean_query, domains=valid_domains, top_k=max(25, top_k * 2))
            if valid_domains and len(sparse_docs) < 3:
                relaxed_sparse = retrieve_sparse(query=clean_query, domains=None, top_k=max(25, top_k * 2))
                if len(relaxed_sparse) > len(sparse_docs):
                    sparse_docs = relaxed_sparse
        except Exception as e:
            print(f"[RAG_ADAPTER] Sparse retrieval error: {e}")
            traceback.print_exc()
            sparse_docs = []

        # 4. Reciprocal Rank Fusion (RRF)
        if dense_docs and sparse_docs:
            fused_candidates = reciprocal_rank_fusion(
                dense_documents=dense_docs,
                sparse_documents=sparse_docs,
                k=60,
                top_k=max(20, top_k * 2)
            )
        elif dense_docs:
            fused_candidates = dense_docs[:max(20, top_k * 2)]
        elif sparse_docs:
            fused_candidates = sparse_docs[:max(20, top_k * 2)]
        else:
            print("[RAG_ADAPTER] WARNING: Both dense and sparse returned 0 candidates.")
            return []

        # 5. Cross-Encoder Semantic Reranking
        try:
            reranked = rerank_documents(
                query=clean_query,
                candidates=fused_candidates,
                top_k=top_k
            )
            candidates = reranked if reranked else fused_candidates[:top_k]
        except Exception as e:
            print(f"[RAG_ADAPTER] Reranking failed, using RRF order: {e}")
            candidates = fused_candidates[:top_k]

        # 6. Normalize output metadata keys
        results = []
        for doc in candidates:
            title = doc.get("title") or doc.get("document_title") or "Regulatory Document"
            section = doc.get("section_title") or doc.get("rule_title") or doc.get("section") or ""
            doc_copy = dict(doc)
            doc_copy["title"] = title
            doc_copy["document_title"] = title
            doc_copy["section_title"] = section
            results.append(doc_copy)

        print(f"[RAG_ADAPTER] Successfully retrieved {len(results)} high-confidence candidate chunks.")
        return results

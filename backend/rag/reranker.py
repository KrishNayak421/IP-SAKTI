from typing import List, Dict, Any
from rag.state import RAGState

def rerank(state: RAGState) -> RAGState:
    """
    Rerank candidate documents.
    Uses a deterministic weighted score combining Pinecone's dense similarity score 
    with domain relevance.
    """
    print("[RAG_GRAPH] Node: rerank")
    candidates = state.get("candidate_documents", [])
    target_domains = set(state.get("relevant_domains", []))
    
    print(f"[RAG_RERANKER] Evaluating {len(candidates)} candidates.")
    
    scored_candidates = []
    for doc in candidates:
        original_score = doc.get("score", 0.0)
        doc_domain = doc.get("domain", "")
        
        # Domain bonus: if the document belongs to one of the inferred target domains
        domain_bonus = 0.15 if doc_domain in target_domains else 0.0
        
        # Final weighted score
        final_score = (original_score * 0.7) + domain_bonus
        doc["rerank_score"] = final_score
        
        # Log evaluation
        print(f"[RAG_RERANKER] chunk_id: {doc.get('chunk_id')} | orig: {original_score:.4f} | bonus: {domain_bonus:.4f} | final: {final_score:.4f}")
        
        # Filter out extreme low relevance
        if final_score >= 0.25:
            scored_candidates.append(doc)
            
    # Sort by the new final score descending
    sorted_docs = sorted(scored_candidates, key=lambda x: x.get("rerank_score", 0.0), reverse=True)
    
    # Take Top K (e.g. 5)
    TOP_K = 5
    reranked = sorted_docs[:TOP_K]
    
    state["reranked_documents"] = reranked
    print(f"[RAG_RERANKER] Selected top {len(reranked)} documents after reranking.")
    
    return state

from typing import List, Dict, Any
from roadmap.state import RoadmapState
from rag.retriever import get_embedding_service, get_pinecone_store

def retrieve_roadmap_evidence(state: RoadmapState) -> RoadmapState:
    """
    Retrieve evidence across multiple domains by looping over generated roadmap questions.
    """
    print("[ROADMAP_GRAPH] Node: retrieve_roadmap_evidence")
    questions = state.get("roadmap_questions", [])
    domains = state.get("regulatory_domains", [])
    
    embedder = get_embedding_service()
    store = get_pinecone_store()
    
    all_candidates = []
    seen_ids = set()
    
    for q in questions:
        query_vector = embedder.embed_single(q)
        filter_dict = None
        if domains:
            filter_dict = {"domain": {"$in": domains}}
            
        matches = store.search(
            query_embedding=query_vector,
            top_k=8, # 8 per question to avoid massive context
            filter_dict=filter_dict
        )
        
        for match in matches:
            chunk_id = match.get("id")
            if chunk_id not in seen_ids:
                seen_ids.add(chunk_id)
                metadata = match.get("metadata", {})
                score = match.get("score")
                all_candidates.append({
                    "chunk_id": chunk_id,
                    "score": score,
                    **metadata
                })
                
    print(f"[ROADMAP_RETRIEVER] Total unique candidates retrieved: {len(all_candidates)}")
    state["candidate_documents"] = all_candidates
    
    # Populate the generic question field for compatibility with assess_evidence
    state["question"] = "What are the regulatory requirements for commercializing this product?"
    
    return state

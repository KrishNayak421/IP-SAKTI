from typing import List, Dict, Any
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

def retrieve(state: RAGState) -> RAGState:
    """
    Embed the retrieval query and search Pinecone for candidates.
    """
    print("[RAG_GRAPH] Node: retrieve")
    query = state.get("retrieval_query", state.get("question", ""))
    domains = state.get("relevant_domains", [])
    
    print(f"[RAG_RETRIEVER] Searching for: '{query[:50]}...' in domains: {domains}")
    
    embedder = get_embedding_service()
    query_vector = embedder.embed_single(query)
    
    store = get_pinecone_store()
    
    # Construct filter
    filter_dict = None
    if domains:
        filter_dict = {"domain": {"$in": domains}}
        
    # Retrieve larger candidate set (top_k=15)
    matches = store.search(
        query_embedding=query_vector,
        top_k=15,
        filter_dict=filter_dict
    )
    
    # Map to document dictionary
    candidates = []
    print(f"[RAG_RETRIEVER] Retrieved {len(matches)} candidates.")
    for i, match in enumerate(matches):
        metadata = match.get("metadata", {})
        score = match.get("score")
        candidates.append({
            "chunk_id": match.get("id"),
            "score": score,
            **metadata
        })
        print(f"[RAG_RETRIEVER] Candidate #{i+1} | score: {score:.4f} | domain: {metadata.get('domain')} | title: {metadata.get('title')} | section: {metadata.get('section_title') or metadata.get('rule_title')} | page: {metadata.get('start_page')}")
        
    state["candidate_documents"] = candidates
    
    return state

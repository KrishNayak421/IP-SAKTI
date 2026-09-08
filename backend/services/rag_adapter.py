from typing import List, Dict, Any, Optional
from rag.retriever import get_embedding_service, get_pinecone_store

class RAGAdapter:
    """
    Adapter to interface with the existing IP-SAKTI RAG implementation (Pinecone + BGE-M3)
    without altering the existing rag module.
    """
    def __init__(self):
        self.embedding_service = get_embedding_service()
        self.store = get_pinecone_store()
        
    async def search(self, query: str, domains: Optional[List[str]] = None, top_k: int = 15) -> List[Dict[str, Any]]:
        """
        Embeds the query and searches Pinecone.
        Mirrors the behavior in `backend.rag.retriever.retrieve` but decoupled from LangGraph.
        """
        print(f"[RAG_ADAPTER] Searching for: '{query[:50]}...' in domains: {domains}")
        
        query_vector = self.embedding_service.embed_single(query)
        
        filter_dict = None
        if domains:
            filter_dict = {"domain": {"$in": domains}}
            
        matches = self.store.search(
            query_embedding=query_vector,
            top_k=top_k,
            filter_dict=filter_dict
        )
        
        candidates = []
        for match in matches:
            metadata = match.get("metadata", {})
            candidates.append({
                "chunk_id": match.get("id"),
                "score": match.get("score"),
                **metadata
            })
            
        return candidates

from typing import TypedDict, List, Dict, Any, Optional

class RAGState(TypedDict):
    product_id: int
    user_id: int
    
    # Context
    product: Dict[str, Any]
    classification: Dict[str, Any]
    
    # Query Data
    question: str
    retrieval_query: str
    relevant_domains: List[str]
    
    # Retrieval
    dense_documents: Optional[List[Dict[str, Any]]]
    sparse_documents: Optional[List[Dict[str, Any]]]
    fused_documents: Optional[List[Dict[str, Any]]]
    candidate_documents: List[Dict[str, Any]]
    reranked_documents: List[Dict[str, Any]]
    
    # Evidence Assessment
    evidence_sufficient: bool
    evidence_reason: str
    
    # Generation & Verification
    answer: str
    key_points: List[str]
    verification_needed: List[str]
    citations: List[Dict[str, Any]] # Raw citations from LLM
    citation_verification: List[Dict[str, Any]] # Verified citations
    confidence: str # HIGH, MEDIUM, LOW

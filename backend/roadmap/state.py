from typing import TypedDict, List, Dict, Any

class RoadmapState(TypedDict):
    product_id: int
    user_id: int
    
    # Context
    product: Dict[str, Any]
    classification: Dict[str, Any]
    
    # Roadmap Building Phase
    regulatory_domains: List[str]
    roadmap_questions: List[str]
    
    # Standard RAG Fields (from existing RAGState) for reusing the pipeline
    question: str # Will not be deeply used for Roadmap, just populated
    retrieval_query: str 
    relevant_domains: List[str]
    candidate_documents: List[Dict[str, Any]]
    reranked_documents: List[Dict[str, Any]]
    
    # Evidence Assessment (reused)
    evidence_sufficient: bool
    evidence_reason: str
    
    # Generation & Verification (partially reused)
    answer: str
    roadmap: Dict[str, Any] # Extracted roadmap
    key_points: List[str]
    verification_needed: List[str]
    warnings: List[str]
    citations: List[Dict[str, Any]] # Raw citations from LLM
    citation_verification: List[Dict[str, Any]] # Verified citations
    confidence: str # HIGH, MEDIUM, LOW

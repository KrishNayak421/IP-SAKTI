from pydantic import BaseModel, Field
from typing import List, Optional

class RegulatoryQueryRequest(BaseModel):
    product_id: int = Field(description="The ID of the product to query against")
    question: str = Field(description="The regulatory/IP question from the user")
    language: str = Field(default="en", description="Language of the question (e.g. 'en', 'hi')")

class Citation(BaseModel):
    citation_id: str
    status: str # SUPPORTED, PARTIALLY_SUPPORTED, UNSUPPORTED
    doc_id: str
    title: str
    authority: str
    page: Optional[int] = None
    section: Optional[str] = None
    supported_text: str

class RegulatoryQueryResponse(BaseModel):
    answer: str
    confidence: str # HIGH, MEDIUM, LOW
    evidence_sufficient: bool
    evidence_reason: str = Field(description="The reasoning behind the evidence assessment")
    citations: List[Citation]
    verification_needed: List[str] = Field(default_factory=list)
    disclaimer: str = "This information is for general informational purposes and is not legal advice."

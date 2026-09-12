from pydantic import BaseModel, Field
from typing import List, Dict, Any, Optional

class CitationMapping(BaseModel):
    chunk_id: str
    source_title: Optional[str] = None
    page: Optional[int] = None
    section: Optional[str] = None
    url: Optional[str] = None
    text: str

class Confidence(BaseModel):
    score: float = Field(description="Confidence score from 0.0 to 1.0")
    level: str = Field(description="HIGH, MEDIUM, LOW")

class SafetyDecision(BaseModel):
    decision: str = Field(description="ANSWER, ANSWER_WITH_CAUTION, ABSTAIN, ESCALATE")
    requires_escalation: bool = False
    reasoning: Optional[str] = None

class AgentResult(BaseModel):
    agent_name: str
    rewritten_queries: List[str] = []
    search_focus: List[str] = []
    retrieved_evidence: List[Dict[str, Any]] = []
    findings: str = ""
    uncertainties: str = ""
    errors: Optional[str] = None

class AgentContext(BaseModel):
    request_id: str
    original_query: str
    user_id: Optional[int] = None
    jurisdiction: str = "india"
    language: str = "en"
    intent: Optional[str] = None
    selected_agents: List[str] = []
    agent_results: Dict[str, AgentResult] = {}
    citations: List[CitationMapping] = []
    confidence: Optional[Confidence] = None
    safety_decision: Optional[SafetyDecision] = None
    final_answer: Optional[str] = None

class AgentQueryRequest(BaseModel):
    query: str
    user_id: Optional[int] = None
    jurisdiction: str = "india"
    language: str = "en"

class AgentQueryResponse(BaseModel):
    request_id: str
    answer: str
    agents_used: List[str]
    citations: List[Dict[str, Any]]
    quick_actions: List[Dict[str, Any]] = []
    confidence: Dict[str, Any]
    safety: Dict[str, Any]
    disclaimer: str = "Information provided is for informational purposes only and does not constitute legal advice."

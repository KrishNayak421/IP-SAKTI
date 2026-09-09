from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
from enum import Enum
from datetime import datetime

class RiskLevel(str, Enum):
    LOW = "LOW"
    MEDIUM = "MEDIUM"
    HIGH = "HIGH"
    UNKNOWN = "UNKNOWN"

class EvidenceType(str, Enum):
    PRODUCT_INPUT = "PRODUCT_INPUT"
    AGENT_ANALYSIS = "AGENT_ANALYSIS"
    RAG = "RAG"
    NONE = "NONE"

class RiskCategory(str, Enum):
    CLASSIFICATION_RISK = "CLASSIFICATION_RISK"
    PATENT_IP_RISK = "PATENT_IP_RISK"
    TRADITIONAL_KNOWLEDGE_RISK = "TRADITIONAL_KNOWLEDGE_RISK"
    BIODIVERSITY_ABS_RISK = "BIODIVERSITY_ABS_RISK"
    CLAIMS_ADVERTISING_RISK = "CLAIMS_ADVERTISING_RISK"
    REGULATORY_PATHWAY_RISK = "REGULATORY_PATHWAY_RISK"

class Evidence(BaseModel):
    title: Optional[str] = None
    section: Optional[str] = None
    source: Optional[str] = None
    citation: Optional[str] = None
    evidence_type: EvidenceType

class RiskItem(BaseModel):
    category: RiskCategory
    level: RiskLevel
    title: str
    summary: str
    reason: str
    recommended_action: Optional[str] = ""
    evidence: List[Evidence] = []
    confidence: Optional[float] = None

class OverallRisk(BaseModel):
    score: int
    level: RiskLevel

class ComplianceRiskScanResult(BaseModel):
    product_id: int
    overall_risk: OverallRisk
    risks: List[RiskItem]
    priority_actions: List[str]
    limitations: List[str] = [
        "This assessment is informational and does not constitute legal advice, regulatory approval, or a guarantee of patentability or compliance.",
        "Risk levels indicate potential areas requiring review based on the available product information and knowledge-base evidence."
    ]
    generated_at: str

class ComplianceRiskScanResponse(BaseModel):
    id: int
    product_id: int
    overall_score: int
    overall_level: str
    result_json: Dict[str, Any]
    model_used: Optional[str] = None
    created_at: datetime
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True

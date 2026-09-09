from typing import List, Dict, Any, Optional
from pydantic import BaseModel, Field

class RoadmapItem(BaseModel):
    id: str = Field(description="A unique slug for this item, e.g. mfg-license")
    title: str = Field(description="Short title, e.g. Manufacturing License")
    description: str = Field(description="Detailed description of the requirement")
    status: str = Field(description="COMPLETED, IN_PROGRESS, REVIEW_REQUIRED, POTENTIAL_RISK, NOT_APPLICABLE, INSUFFICIENT_EVIDENCE")
    priority: str = Field(description="CRITICAL, HIGH, MEDIUM, LOW")
    reason: str = Field(description="Why this appears based on the product classification and retrieved evidence")
    action: str = Field(description="Recommended action to take")
    citations: List[Dict[str, Any]] = Field(description="List of raw citations associated with this item")

class RoadmapStage(BaseModel):
    id: str = Field(description="A unique slug, e.g. manufacturing-licensing")
    title: str = Field(description="Stage title, e.g. Manufacturing & Licensing")
    description: str = Field(description="Description of this stage")
    status: str = Field(description="COMPLETED, IN_PROGRESS, REVIEW_REQUIRED, POTENTIAL_RISK, NOT_APPLICABLE, INSUFFICIENT_EVIDENCE")
    items: List[RoadmapItem]

class ComplianceRoadmapResponse(BaseModel):
    product_id: int
    overall_status: str
    confidence: str
    stages: List[RoadmapStage]
    warnings: List[str]
    disclaimer: str
    citations: List[Dict[str, Any]] # Verified citations will be stored here
    generated_at: str

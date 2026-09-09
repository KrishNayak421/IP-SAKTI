from enum import Enum
from pydantic import BaseModel, Field
from typing import List, Optional

class IPRoute(str, Enum):
    PATENT = "PATENT"
    TRADEMARK = "TRADEMARK"
    DESIGN = "DESIGN"
    TRADE_SECRET = "TRADE_SECRET"
    TRADITIONAL_KNOWLEDGE = "TRADITIONAL_KNOWLEDGE"
    GEOGRAPHICAL_INDICATION = "GEOGRAPHICAL_INDICATION"
    COPYRIGHT = "COPYRIGHT"

class StrategyPriority(str, Enum):
    HIGH = "HIGH"
    MEDIUM = "MEDIUM"
    LOW = "LOW"
    NOT_APPLICABLE = "NOT_APPLICABLE"
    REVIEW_REQUIRED = "REVIEW_REQUIRED"

class RouteAnalysis(BaseModel):
    route: IPRoute = Field(..., description="The IP route being evaluated")
    priority: StrategyPriority = Field(..., description="The priority or status of this route")
    status: str = Field(..., description="Short status description (e.g. CONDITIONAL, CANDIDATE)")
    title: str = Field(..., description="Display title for the route")
    summary: str = Field(..., description="One-line summary explanation")
    why: str = Field(..., description="Detailed rationale for this recommendation")
    verification_points: List[str] = Field(default_factory=list, description="What needs to be verified")
    next_action: str = Field(..., description="Recommended next action")
    confidence: float = Field(..., description="Confidence score between 0.0 and 1.0")
    evidence: List[dict] = Field(default_factory=list, description="Associated evidence or citations")

class OverallStrategy(BaseModel):
    headline: str = Field(..., description="Short, impactful headline for the strategy")
    summary: str = Field(..., description="High-level summary of the recommended approach")
    primary_route: IPRoute = Field(..., description="The most important recommended protection route")
    secondary_routes: List[IPRoute] = Field(default_factory=list, description="Secondary or supporting routes")

class IPStrategyResponse(BaseModel):
    product_id: int
    overall_strategy: OverallStrategy
    routes: List[RouteAnalysis]
    priority_actions: List[str] = Field(..., description="List of top 3-5 priority next steps")
    limitations: List[str] = Field(
        default=["This assessment is informational and does not constitute legal advice, regulatory approval, or a guarantee of patentability or IP protection."],
        description="Legal and system limitations"
    )
    generated_at: str

class IPStrategyLLMOutput(BaseModel):
    overall_strategy: OverallStrategy
    routes: List[RouteAnalysis]
    priority_actions: List[str]

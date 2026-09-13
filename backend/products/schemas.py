from pydantic import BaseModel, ConfigDict
from typing import Optional, List, Dict, Any, Union
from datetime import datetime

#
# Product Schemas
#
class ClaimDetail(BaseModel):
    claim_text: Optional[str] = None
    claim_type: Optional[str] = None
    model_config = ConfigDict(extra="allow")

class IngredientDetail(BaseModel):
    ingredient_name: Optional[str] = None
    botanical_name: Optional[str] = None
    plant_part: Optional[str] = None
    ingredient_form: Optional[str] = None
    quantity: Optional[str] = None
    unit: Optional[str] = None
    model_config = ConfigDict(extra="allow")

class ProductBase(BaseModel):
    name: str
    description: str
    # Audit & Compliance
    product_type: Optional[str] = None
    audit_status: Optional[str] = "DRAFT"
    compliance_score: Optional[int] = 0
    readiness_percentage: Optional[int] = 0
    risk_level: Optional[str] = None
    
    dosage_form: Optional[str] = None
    intended_use: Optional[str] = None
    claims: Optional[List[Dict[str, Any]] | List[str]] = None
    ingredients: Optional[List[Dict[str, Any]] | List[str]] = None
    manufacturing_process: Optional[str] = None
    is_classical: Optional[bool] = False
    classical_source: Optional[str] = None
    contains_botanical_resources: Optional[bool] = False
    contains_synthetic_compounds: Optional[bool] = False
    
    # Manufacturing
    manufacturing_type: Optional[str] = None
    manufacturing_state: Optional[str] = None
    licence_status: Optional[str] = None
    licence_number: Optional[str] = None
    
    manufacturer_name: Optional[str] = None
    manufacturing_date: Optional[str] = None
    shelf_life: Optional[str] = None
    batch_size: Optional[str] = None
    storage_conditions: Optional[str] = None
    target_demographics: Optional[str] = None
    adverse_effects: Optional[str] = None
    
    document_status: Optional[Dict[str, Any]] = None
    roadmap_status: Optional[Dict[str, Any]] = None

class ProductCreate(ProductBase):
    pass

class ProductUpdate(ProductBase):
    name: Optional[str] = None
    description: Optional[str] = None

class ProductResponse(ProductBase):
    id: int
    user_id: int
    created_at: datetime
    updated_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)

#
# Analysis Schemas
#
class AnalysisBase(BaseModel):
    classification: str
    confidence: int
    confidence_level: Optional[str] = None
    status: str = "PENDING"
    reasoning: Optional[Dict[str, Any]] = None
    extracted_data: Optional[Dict[str, Any]] = None
    risk_flags: Optional[Dict[str, Any]] = None

class AnalysisResponse(AnalysisBase):
    id: int
    product_id: int
    created_at: datetime
    updated_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)

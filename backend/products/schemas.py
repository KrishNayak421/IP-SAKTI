from pydantic import BaseModel
from typing import Optional, List, Dict, Any
from datetime import datetime

#
# Product Schemas
#
class ProductBase(BaseModel):
    name: str
    description: str
    dosage_form: Optional[str] = None
    intended_use: Optional[str] = None
    claims: Optional[List[str]] = None
    ingredients: Optional[List[str]] = None
    manufacturing_process: Optional[str] = None
    is_classical: Optional[bool] = False
    classical_source: Optional[str] = None
    contains_botanical_resources: Optional[bool] = False
    contains_synthetic_compounds: Optional[bool] = False
    
    manufacturer_name: Optional[str] = None
    manufacturing_date: Optional[str] = None
    shelf_life: Optional[str] = None
    batch_size: Optional[str] = None
    storage_conditions: Optional[str] = None
    target_demographics: Optional[str] = None
    adverse_effects: Optional[str] = None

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

    class Config:
        from_attributes = True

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

    class Config:
        from_attributes = True

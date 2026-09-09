from sqlalchemy import Column, Integer, String, DateTime, Boolean, ForeignKey, JSON
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from database import Base

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    google_id = Column(String, unique=True, index=True, nullable=False)
    email = Column(String, unique=True, index=True, nullable=False)
    name = Column(String, nullable=True)
    picture = Column(String, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    products = relationship("Product", back_populates="user", cascade="all, delete-orphan")

class Product(Base):
    __tablename__ = "products"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    name = Column(String, index=True, nullable=False)
    description = Column(String, nullable=False)
    
    dosage_form = Column(String, nullable=True)
    intended_use = Column(String, nullable=True)
    claims = Column(JSON, nullable=True)
    ingredients = Column(JSON, nullable=True)
    manufacturing_process = Column(String, nullable=True)
    is_classical = Column(Boolean, default=False)
    classical_source = Column(String, nullable=True)
    contains_botanical_resources = Column(Boolean, default=False)
    contains_synthetic_compounds = Column(Boolean, default=False)
    
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    user = relationship("User", back_populates="products")
    analyses = relationship("Analysis", back_populates="product", cascade="all, delete-orphan")

class Analysis(Base):
    __tablename__ = "analyses"

    id = Column(Integer, primary_key=True, index=True)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False)
    
    classification = Column(String, nullable=False)
    confidence = Column(Integer, nullable=False)
    confidence_level = Column(String, nullable=True) # HIGH, MEDIUM, LOW
    status = Column(String, default="PENDING", nullable=False) # PENDING, PROCESSING, COMPLETED, FAILED
    reasoning = Column(JSON, nullable=True)
    extracted_data = Column(JSON, nullable=True)
    risk_flags = Column(JSON, nullable=True)
    
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    product = relationship("Product", back_populates="analyses")

class ComplianceRiskScan(Base):
    __tablename__ = "compliance_risk_scans"

    id = Column(Integer, primary_key=True, index=True)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False)
    
    overall_score = Column(Integer, nullable=False)
    overall_level = Column(String, nullable=False) # LOW, MEDIUM, HIGH
    result_json = Column(JSON, nullable=False)
    model_used = Column(String, nullable=True)
    
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    product = relationship("Product")

class ComplianceRoadmap(Base):
    __tablename__ = "compliance_roadmaps"

    id = Column(Integer, primary_key=True, index=True)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False)
    analysis_id = Column(Integer, ForeignKey("analyses.id"), nullable=True)
    
    status = Column(String, nullable=False) # e.g. COMPLETED, IN_PROGRESS, REVIEW_REQUIRED, INSUFFICIENT_EVIDENCE
    confidence = Column(String, nullable=False) # HIGH, MEDIUM, LOW
    roadmap_json = Column(JSON, nullable=False)
    
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    product = relationship("Product")
    analysis = relationship("Analysis")

class IPStrategyAnalysis(Base):
    __tablename__ = "ip_strategy_analyses"

    id = Column(Integer, primary_key=True, index=True)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False)
    
    overall_strategy = Column(JSON, nullable=False)
    result_json = Column(JSON, nullable=False)
    model_used = Column(String, nullable=True)
    
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    product = relationship("Product")

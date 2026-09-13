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
    external_connections = relationship("ExternalConnection", back_populates="user", cascade="all, delete-orphan")

class ExternalConnection(Base):
    __tablename__ = "external_connections"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    provider = Column(String, index=True, nullable=False)
    status = Column(String, default="disconnected", nullable=False)
    access_token = Column(String, nullable=True)
    refresh_token = Column(String, nullable=True)
    expires_at = Column(DateTime(timezone=True), nullable=True)
    scopes = Column(JSON, nullable=True)
    
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    user = relationship("User", back_populates="external_connections")

class Product(Base):
    __tablename__ = "products"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    name = Column(String, index=True, nullable=False)
    description = Column(String, nullable=False)
    
    # Audit & Compliance Additions
    product_type = Column(String, nullable=True)
    audit_status = Column(String, default="DRAFT")
    compliance_score = Column(Integer, default=0)
    readiness_percentage = Column(Integer, default=0)
    risk_level = Column(String, nullable=True)
    
    dosage_form = Column(String, nullable=True)
    intended_use = Column(String, nullable=True)
    claims = Column(JSON, nullable=True)
    ingredients = Column(JSON, nullable=True)
    manufacturing_process = Column(String, nullable=True)
    is_classical = Column(Boolean, default=False)
    classical_source = Column(String, nullable=True)
    contains_botanical_resources = Column(Boolean, default=False)
    contains_synthetic_compounds = Column(Boolean, default=False)
    
    # Manufacturing Additions
    manufacturing_type = Column(String, nullable=True)
    manufacturing_state = Column(String, nullable=True)
    licence_status = Column(String, nullable=True)
    licence_number = Column(String, nullable=True)
    
    manufacturer_name = Column(String, nullable=True)
    manufacturing_date = Column(String, nullable=True)
    shelf_life = Column(String, nullable=True)
    batch_size = Column(String, nullable=True)
    storage_conditions = Column(String, nullable=True)
    target_demographics = Column(String, nullable=True)
    adverse_effects = Column(String, nullable=True)
    
    # Document & Roadmap state
    document_status = Column(JSON, nullable=True)
    roadmap_status = Column(JSON, nullable=True)
    
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    user = relationship("User", back_populates="products")
    analyses = relationship("Analysis", back_populates="product", cascade="all, delete-orphan")
    chat_sessions = relationship("ChatSession", back_populates="product", cascade="all, delete-orphan")
    compliance_risk_scans = relationship("ComplianceRiskScan", back_populates="product", cascade="all, delete-orphan")
    compliance_roadmaps = relationship("ComplianceRoadmap", back_populates="product", cascade="all, delete-orphan")
    ip_strategy_analyses = relationship("IPStrategyAnalysis", back_populates="product", cascade="all, delete-orphan")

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

    product = relationship("Product", back_populates="compliance_risk_scans")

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

    product = relationship("Product", back_populates="compliance_roadmaps")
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

    product = relationship("Product", back_populates="ip_strategy_analyses")

class ChatSession(Base):
    __tablename__ = "chat_sessions"

    id = Column(Integer, primary_key=True, index=True)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False)
    title = Column(String, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    product = relationship("Product", back_populates="chat_sessions")
    messages = relationship("ChatMessage", back_populates="session", cascade="all, delete-orphan")

class ChatMessage(Base):
    __tablename__ = "chat_messages"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("chat_sessions.id"), nullable=False)
    sender = Column(String, nullable=False) # 'user' or 'agent'
    text = Column(String, nullable=False)
    citations = Column(JSON, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    session = relationship("ChatSession", back_populates="messages")

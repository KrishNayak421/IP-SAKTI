from sqlalchemy.orm import Session
from models import Product, Analysis
from products.ai_extractor import extract_product_info
from products.classifier import classify_product

def perform_product_analysis(db: Session, product: Product) -> Analysis:
    """
    Orchestrates the AI extraction and rule-based classification.
    Saves the Analysis result to the database and returns it.
    """
    
    # Create Analysis initially as PENDING
    analysis = Analysis(
        product_id=product.id,
        classification="PENDING",
        confidence=0,
        status="PENDING",
        reasoning={},
        extracted_data={},
        risk_flags={}
    )
    db.add(analysis)
    db.commit()
    db.refresh(analysis)
    
    try:
        # Status -> PROCESSING
        analysis.status = "PROCESSING"
        db.commit()
        
        # 1. AI Extraction
        description_text = product.description or ""
        name_text = product.name or ""
        
        extracted_data = extract_product_info(description=description_text, name=name_text)
        
        # 2. Classification
        classification, confidence, confidence_level, reasoning, risk_flags = classify_product(product, extracted_data)
        
        # 3. Update Analysis
        analysis.classification = classification
        analysis.confidence = confidence
        analysis.confidence_level = confidence_level
        analysis.reasoning = reasoning
        analysis.extracted_data = extracted_data.model_dump()
        analysis.risk_flags = risk_flags
        analysis.status = "COMPLETED"
        
        db.commit()
        db.refresh(analysis)
        
    except Exception as e:
        print(f"[SERVICE] Analysis failed for Product {product.id}: {str(e)}")
        # Safe fallback
        analysis.classification = "FAILED"
        analysis.status = "FAILED"
        analysis.risk_flags = {"SYSTEM_ERROR": "An internal error occurred during analysis."}
        db.commit()
        db.refresh(analysis)
        
    return analysis

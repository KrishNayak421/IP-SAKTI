from sqlalchemy.orm import Session
from datetime import datetime
from models import Product, Analysis, ComplianceRoadmap
from roadmap.state import RoadmapState
from roadmap.graph import run_roadmap_pipeline
from roadmap.models import ComplianceRoadmapResponse

def generate_compliance_roadmap(
    product_id: int, 
    user_id: int, 
    db: Session
) -> ComplianceRoadmapResponse:
    print(f"[ROADMAP_SERVICE] Starting roadmap generation for Product {product_id}")
    
    # 1. Load product
    product = db.query(Product).filter(Product.id == product_id, Product.user_id == user_id).first()
    if not product:
        raise ValueError("Product not found or access denied.")
    print("[ROADMAP_PRODUCT] Loaded product")
        
    # 2. Load latest analysis
    latest_analysis = db.query(Analysis).filter(
        Analysis.product_id == product.id,
        Analysis.status == "COMPLETED"
    ).order_by(Analysis.created_at.desc()).first()
    
    classification_value = latest_analysis.classification if latest_analysis else "UNCLASSIFIED"
    confidence_value = latest_analysis.confidence if latest_analysis else 0
    analysis_id = latest_analysis.id if latest_analysis else None
        
    print(f"[ROADMAP_CLASSIFICATION] Classification: {classification_value}")
    
    product_data = {
        "id": product.id,
        "name": product.name,
        "description": product.description,
        "dosage_form": product.dosage_form,
        "intended_use": product.intended_use,
        "claims": product.claims or [],
        "ingredients": product.ingredients or [],
        "contains_botanical_resources": product.contains_botanical_resources
    }
    
    classification_data = {
        "classification": classification_value,
        "confidence": confidence_value
    }

    # 3. Initialize state
    initial_state: RoadmapState = {
        "product_id": product.id,
        "user_id": user_id,
        "product": product_data,
        "classification": classification_data,
        "regulatory_domains": [],
        "roadmap_questions": [],
        "question": "",
        "retrieval_query": "",
        "relevant_domains": [],
        "candidate_documents": [],
        "reranked_documents": [],
        "evidence_sufficient": False,
        "evidence_reason": "",
        "answer": "",
        "roadmap": {},
        "key_points": [],
        "verification_needed": [],
        "warnings": [],
        "citations": [],
        "citation_verification": [],
        "confidence": "LOW"
    }

    # 4. Run Pipeline
    final_state = run_roadmap_pipeline(initial_state)
    roadmap_dict = final_state.get("roadmap", {})
    verified_citations = final_state.get("citation_verification", [])
    
    # Inject citation validation status into the roadmap items if possible
    # We can just provide verified_citations at the root
    
    # 5. Build response object
    response_data = {
        "product_id": product.id,
        "overall_status": roadmap_dict.get("overall_status", "FAILED"),
        "confidence": roadmap_dict.get("confidence", "LOW"),
        "stages": roadmap_dict.get("stages", []),
        "warnings": roadmap_dict.get("warnings", []),
        "disclaimer": roadmap_dict.get("disclaimer", ""),
        "citations": verified_citations,
        "generated_at": datetime.utcnow().isoformat()
    }
    
    # 6. Save to database
    db_roadmap = ComplianceRoadmap(
        product_id=product.id,
        analysis_id=analysis_id,
        status=response_data["overall_status"],
        confidence=response_data["confidence"],
        roadmap_json=response_data
    )
    db.add(db_roadmap)
    db.commit()
    db.refresh(db_roadmap)
    print(f"[ROADMAP_SERVICE] Roadmap generation completed and saved to DB (id={db_roadmap.id})")
    
    return ComplianceRoadmapResponse(**response_data)

def get_compliance_roadmaps(
    product_id: int, 
    user_id: int, 
    db: Session
) -> list[ComplianceRoadmapResponse]:
    # Check ownership
    product = db.query(Product).filter(Product.id == product_id, Product.user_id == user_id).first()
    if not product:
        raise ValueError("Product not found or access denied.")
        
    roadmaps = db.query(ComplianceRoadmap).filter(
        ComplianceRoadmap.product_id == product_id
    ).order_by(ComplianceRoadmap.created_at.desc()).all()
    
    return [ComplianceRoadmapResponse(**r.roadmap_json) for r in roadmaps]

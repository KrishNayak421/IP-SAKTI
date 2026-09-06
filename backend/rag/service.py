from typing import Dict, Any
from sqlalchemy.orm import Session
from models import Product, Analysis
from rag.state import RAGState
from rag.graph import run_rag_pipeline
from rag.models import RegulatoryQueryRequest, RegulatoryQueryResponse, Citation

def process_regulatory_query(
    request: RegulatoryQueryRequest, 
    user_id: int, 
    db: Session
) -> RegulatoryQueryResponse:
    """
    Entrypoint for the Regulatory RAG query.
    1. Loads the product context
    2. Initializes RAG state
    3. Runs LangGraph
    4. Formats response
    """
    # 1. Load product (already ownership checked in route, but we double check or just load it here)
    product = db.query(Product).filter(Product.id == request.product_id, Product.user_id == user_id).first()
    if not product:
        raise ValueError("Product not found or not owned by user.")
    print("[RAG_PRODUCT] Product loaded")
        
    # 2. Load latest completed analysis
    latest_analysis = db.query(Analysis).filter(
        Analysis.product_id == product.id,
        Analysis.status == "COMPLETED"
    ).order_by(Analysis.created_at.desc()).first()
    
    classification_data = {}
    if latest_analysis:
        print("[RAG_PRODUCT] Classification loaded")
        classification_data = {
            "classification": latest_analysis.classification,
            "confidence": latest_analysis.confidence
        }
        
    product_data = {
        "id": product.id,
        "name": product.name,
        "description": product.description,
        "dosage_form": product.dosage_form,
        "intended_use": product.intended_use,
        "claims": product.claims or [],
        "ingredients": product.ingredients or [],
    }

    # 3. Initialize state
    initial_state: RAGState = {
        "product_id": product.id,
        "user_id": user_id,
        "product": product_data,
        "classification": classification_data,
        "question": request.question,
        "retrieval_query": "",
        "relevant_domains": [],
        "candidate_documents": [],
        "reranked_documents": [],
        "evidence_sufficient": False,
        "evidence_reason": "",
        "answer": "",
        "key_points": [],
        "verification_needed": [],
        "citations": [],
        "citation_verification": [],
        "confidence": "LOW"
    }

    # 4. Run LangGraph
    print("--------------------------------------------------")
    print(f"[RAG_SERVICE] Starting RAG Pipeline for Product {product.id} - Question: '{request.question[:30]}...'")
    final_state = run_rag_pipeline(initial_state)
    print(f"[RAG_SERVICE] Completed RAG Pipeline.")
    print("--------------------------------------------------")

    # 5. Format response
    final_citations = []
    for c in final_state.get("citation_verification", []):
        final_citations.append(
            Citation(
                citation_id=c.get("citation_id"),
                status=c.get("status"),
                doc_id=c.get("doc_id"),
                title=c.get("title"),
                authority=c.get("authority"),
                page=c.get("page"),
                section=c.get("section"),
                supported_text=c.get("supported_text")
            )
        )
        
    return RegulatoryQueryResponse(
        answer=final_state.get("answer", "Error generating answer."),
        confidence=final_state.get("confidence", "LOW"),
        evidence_sufficient=final_state.get("evidence_sufficient", False),
        evidence_reason=final_state.get("evidence_reason", ""),
        citations=final_citations,
        verification_needed=final_state.get("verification_needed", [])
    )

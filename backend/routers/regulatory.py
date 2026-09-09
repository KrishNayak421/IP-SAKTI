from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from database import get_db
from models import User, Product
from auth.service import get_current_user
from rag.models import RegulatoryQueryRequest, RegulatoryQueryResponse
from rag.service import process_regulatory_query

router = APIRouter(prefix="/regulatory", tags=["regulatory"])

@router.post("/query", response_model=RegulatoryQueryResponse)
def query_regulatory_corpus(
    request: RegulatoryQueryRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Query the Pinecone legal corpus with a contextual regulatory question.
    """
    # 1. Verify ownership
    product = db.query(Product).filter(
        Product.id == request.product_id, 
        Product.user_id == current_user.id
    ).first()
    
    if not product:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, 
            detail="Product not found or access denied."
        )
        
    # 2. Process query
    try:
        response = process_regulatory_query(request, current_user.id, db)
        return response
    except Exception as e:
        print(f"[REGULATORY_ROUTER] Error processing query: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="The regulatory analysis could not be completed. Please try again."
        )

from pydantic import BaseModel
class RoadmapRequest(BaseModel):
    product_id: int

from roadmap.models import ComplianceRoadmapResponse
from roadmap.service import generate_compliance_roadmap, get_compliance_roadmaps

@router.post("/roadmap", response_model=ComplianceRoadmapResponse)
def generate_roadmap_endpoint(
    request: RoadmapRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Generate a compliance roadmap for a product."""
    try:
        return generate_compliance_roadmap(request.product_id, current_user.id, db)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))
    except Exception as e:
        print(f"[REGULATORY_ROUTER] Error generating roadmap: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="The compliance roadmap could not be generated. Please try again."
        )

@router.get("/roadmap/{product_id}", response_model=list[ComplianceRoadmapResponse])
def get_roadmaps_endpoint(
    product_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get all compliance roadmaps for a product."""
    try:
        return get_compliance_roadmaps(product_id, current_user.id, db)
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))
    except Exception as e:
        print(f"[REGULATORY_ROUTER] Error fetching roadmaps: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Could not fetch compliance roadmaps."
        )

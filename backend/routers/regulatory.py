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

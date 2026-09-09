from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from database import get_db
from models import User, Product
from auth.service import get_current_user
from ip_strategy.schemas import IPStrategyResponse
from ip_strategy.service import perform_ip_strategy_analysis

router = APIRouter(prefix="/products", tags=["ip_strategy"])

@router.post("/{product_id}/ip-strategy", response_model=IPStrategyResponse)
async def create_ip_strategy(
    product_id: int,
    force: bool = False,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    product = db.query(Product).filter(Product.id == product_id, Product.user_id == current_user.id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
        
    try:
        strategy = await perform_ip_strategy_analysis(db, product_id, force_new=force)
        return strategy
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        import traceback
        traceback.print_exc()
        print(f"[IP_STRATEGY_ROUTER] Error: {e!r}")
        raise HTTPException(status_code=500, detail="Internal analysis failure")

@router.get("/{product_id}/ip-strategy", response_model=IPStrategyResponse)
async def get_ip_strategy(
    product_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    product = db.query(Product).filter(Product.id == product_id, Product.user_id == current_user.id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
        
    from models import IPStrategyAnalysis
    analysis = db.query(IPStrategyAnalysis).filter(IPStrategyAnalysis.product_id == product_id).order_by(IPStrategyAnalysis.created_at.desc()).first()
    if not analysis:
        raise HTTPException(status_code=404, detail="IP strategy not found")
        
    return IPStrategyResponse(
        product_id=analysis.product_id,
        overall_strategy=analysis.overall_strategy,
        routes=analysis.result_json.get("routes", []),
        priority_actions=analysis.result_json.get("priority_actions", []),
        limitations=analysis.result_json.get("limitations", []),
        generated_at=analysis.created_at.isoformat()
    )

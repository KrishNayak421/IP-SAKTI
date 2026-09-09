from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from database import get_db
from models import User, Product
from auth.service import get_current_user
from risk_scanner.schemas import ComplianceRiskScanResponse
from risk_scanner.service import perform_risk_scan

router = APIRouter(prefix="/products", tags=["risk_scanner"])

@router.post("/{product_id}/risk-scan", response_model=ComplianceRiskScanResponse)
async def create_risk_scan(
    product_id: int,
    force: bool = False,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    product = db.query(Product).filter(Product.id == product_id, Product.user_id == current_user.id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
        
    try:
        scan = await perform_risk_scan(db, product_id, force_new=force)
        return scan
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        print(f"[RISK_SCANNER_ROUTER] Error: {e}")
        raise HTTPException(status_code=500, detail="Internal analysis failure")

@router.get("/{product_id}/risk-scan", response_model=ComplianceRiskScanResponse)
async def get_risk_scan(
    product_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    product = db.query(Product).filter(Product.id == product_id, Product.user_id == current_user.id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
        
    from models import ComplianceRiskScan
    scan = db.query(ComplianceRiskScan).filter(ComplianceRiskScan.product_id == product_id).order_by(ComplianceRiskScan.created_at.desc()).first()
    if not scan:
        raise HTTPException(status_code=404, detail="Risk scan not found")
        
    return scan

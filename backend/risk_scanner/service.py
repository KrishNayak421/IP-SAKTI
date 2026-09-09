from sqlalchemy.orm import Session
from models import Product, Analysis, ComplianceRiskScan
from risk_scanner.analyzer import ComplianceRiskAnalyzer
import asyncio

async def perform_risk_scan(db: Session, product_id: int, force_new: bool = False) -> ComplianceRiskScan:
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise ValueError("Product not found")
        
    analysis = db.query(Analysis).filter(
        Analysis.product_id == product_id,
        Analysis.status == "COMPLETED"
    ).order_by(Analysis.created_at.desc()).first()
    
    # Check cache
    if not force_new:
        latest_scan = db.query(ComplianceRiskScan).filter(ComplianceRiskScan.product_id == product_id).order_by(ComplianceRiskScan.created_at.desc()).first()
        
        if latest_scan:
            last_updated = max([dt for dt in [product.updated_at, product.created_at, analysis.updated_at if analysis else None, analysis.created_at if analysis else None] if dt is not None])
            # If the scan was created after the product/analysis was last updated, use it
            if latest_scan.created_at.replace(tzinfo=None) >= last_updated.replace(tzinfo=None):
                print(f"[RISK_SCANNER] Returning cached scan result for product {product_id}")
                return latest_scan
            
    # Need new scan
    analyzer = ComplianceRiskAnalyzer()
    scan_result = await analyzer.analyze(product, analysis)
    
    new_scan = ComplianceRiskScan(
        product_id=product.id,
        overall_score=scan_result.overall_risk.score,
        overall_level=scan_result.overall_risk.level.value,
        result_json=scan_result.model_dump(),
        model_used="gemini-pro"
    )
    
    db.add(new_scan)
    db.commit()
    db.refresh(new_scan)
    
    return new_scan

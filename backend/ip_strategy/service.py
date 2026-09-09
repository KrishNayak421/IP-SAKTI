from sqlalchemy.orm import Session
from models import Product, Analysis, IPStrategyAnalysis
from ip_strategy.analyzer import IPStrategyAnalyzer
from ip_strategy.schemas import IPStrategyResponse

async def perform_ip_strategy_analysis(db: Session, product_id: int, force_new: bool = False) -> IPStrategyResponse:
    print(f"[IP_STRATEGY] Loading product")
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise ValueError("Product not found")

    print(f"[IP_STRATEGY] Loading existing classification")
    latest_analysis = db.query(Analysis).filter(Analysis.product_id == product_id).order_by(Analysis.created_at.desc()).first()
    
    if not force_new:
        existing_strategy = db.query(IPStrategyAnalysis).filter(IPStrategyAnalysis.product_id == product_id).order_by(IPStrategyAnalysis.created_at.desc()).first()
        if existing_strategy:
            print(f"[IP_STRATEGY] Returning cached strategy")
            return IPStrategyResponse(
                product_id=existing_strategy.product_id,
                overall_strategy=existing_strategy.overall_strategy,
                routes=existing_strategy.result_json.get("routes", []),
                priority_actions=existing_strategy.result_json.get("priority_actions", []),
                limitations=existing_strategy.result_json.get("limitations", []),
                generated_at=existing_strategy.created_at.isoformat()
            )

    analyzer = IPStrategyAnalyzer()
    strategy_result = await analyzer.analyze(product, latest_analysis)

    print(f"[IP_STRATEGY] Saving analysis to database")
    db_analysis = IPStrategyAnalysis(
        product_id=product.id,
        overall_strategy=strategy_result.overall_strategy.dict(),
        result_json=strategy_result.dict(),
        model_used="LLMProvider"
    )
    db.add(db_analysis)
    db.commit()
    db.refresh(db_analysis)

    return strategy_result

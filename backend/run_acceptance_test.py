import asyncio
from database import SessionLocal
from models import User, Product, Analysis
from roadmap.service import generate_compliance_roadmap

async def main():
    db = SessionLocal()
    try:
        # 1. Create User
        user = db.query(User).filter_by(email="test_roadmap@example.com").first()
        if not user:
            user = User(email="test_roadmap@example.com", google_id="roadmap_google_123", name="Roadmap Test User")
            db.add(user)
            db.commit()
            db.refresh(user)
            
        # 2. Create "AshwaSleep Capsules" product
        product = db.query(Product).filter_by(name="AshwaSleep Capsules").first()
        if not product:
            product = Product(
                user_id=user.id,
                name="AshwaSleep Capsules",
                description="An Ayurvedic herbal capsule formulated to support healthy sleep and relaxation.",
                dosage_form="Capsule",
                intended_use="Supports relaxation and healthy sleep",
                ingredients=["Ashwagandha (Withania somnifera) root extract", "Brahmi (Bacopa monnieri) extract", "Jatamansi"],
                claims=["Helps support restful sleep and relaxation"],
                is_classical=False,
                contains_botanical_resources=True
            )
            db.add(product)
            db.commit()
            db.refresh(product)
            
        # 3. Create Classification
        analysis = db.query(Analysis).filter_by(product_id=product.id).first()
        if not analysis:
            analysis = Analysis(
                product_id=product.id,
                classification="PROPRIETARY_AYURVEDIC_MEDICINE",
                confidence=95,
                status="COMPLETED",
                reasoning={"signals": []},
                extracted_data={},
                risk_flags={}
            )
            db.add(analysis)
            db.commit()
            db.refresh(analysis)
            
        print(f"--- RUNNING COMPLIANCE ROADMAP FOR PRODUCT ID: {product.id} ---")
        roadmap = generate_compliance_roadmap(product.id, user.id, db)
        
        print(f"\n[RESULT] Status: {roadmap.overall_status}")
        print(f"[RESULT] Confidence: {roadmap.confidence}")
        print("\n[STAGES]")
        for stage in roadmap.stages:
            print(f"  - {stage.title} [{stage.status}]")
            for item in stage.items:
                print(f"      * {item.title} ({item.priority})")
        print("\n[WARNINGS]")
        for w in roadmap.warnings:
            print(f"  - {w}")
            
    except Exception as e:
        print(f"FAILED: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    asyncio.run(main())

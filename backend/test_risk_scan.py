import asyncio
from database import SessionLocal
from models import User, Product, Analysis
from risk_scanner.service import perform_risk_scan

async def main():
    db = SessionLocal()
    try:
        # Create a dummy user
        user = db.query(User).filter_by(email="test_scanner@example.com").first()
        if not user:
            user = User(email="test_scanner@example.com", google_id="test_google_123", name="Test User")
            db.add(user)
            db.commit()
            db.refresh(user)
            
        # Create "AshwaCalm" product
        product = db.query(Product).filter_by(name="AshwaCalm Capsules").first()
        if not product:
            product = Product(
                user_id=user.id,
                name="AshwaCalm Capsules",
                description="An Ayurvedic capsule containing Ashwagandha extract, Shatavari and Brahmi intended for stress management.",
                dosage_form="Capsule",
                intended_use="Stress management and relaxation.",
                ingredients=["Ashwagandha extract", "Shatavari", "Brahmi"],
                is_classical=False,
                contains_botanical_resources=True
            )
            db.add(product)
            db.commit()
            db.refresh(product)
            
        # Create an analysis for it
        analysis = db.query(Analysis).filter_by(product_id=product.id).first()
        if not analysis:
            analysis = Analysis(
                product_id=product.id,
                classification="PROPRIETARY_AYURVEDIC_MEDICINE",
                confidence=85,
                status="COMPLETED",
                reasoning={"signals": []},
                extracted_data={},
                risk_flags={}
            )
            db.add(analysis)
            db.commit()
            db.refresh(analysis)
            
        print(f"Running Risk Scan for Product ID: {product.id}...")
        
        # Call the service
        scan = await perform_risk_scan(db, product.id, force_new=True)
        
        print("\n--- SCAN RESULT ---")
        print(f"Overall Level: {scan.overall_level}")
        print(f"Overall Score: {scan.overall_score}")
        print(f"Risks found: {len(scan.result_json.get('risks', []))}")
        for r in scan.result_json.get('risks', []):
            print(f" - {r.get('category')}: {r.get('level')} ({r.get('title')})")
            
        print("\nSUCCESS!")
        
    except Exception as e:
        print(f"FAILED: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    asyncio.run(main())

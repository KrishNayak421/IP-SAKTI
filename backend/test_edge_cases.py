import json
from models import Product
from products.ai_extractor import ProductExtraction
from products.classifier import classify_product, INSUFFICIENT_INFORMATION, NEW_NON_CLASSICAL_DRUG, CLASSICAL_AYURVEDIC_MEDICINE, PROPRIETARY_AYURVEDIC_MEDICINE

def run_test(name, product_mock, extracted_mock, expected_class, expected_flags=None):
    if expected_flags is None:
        expected_flags = []
        
    print(f"\n--- Running Test: {name} ---")
    classification, score, level, reasoning, flags = classify_product(product_mock, extracted_mock)
    
    passed = classification == expected_class
    
    if expected_flags:
        for f in expected_flags:
            if f not in flags:
                passed = False
                
    print(f"Expected: {expected_class}")
    print(f"Actual: {classification} (Score: {score}, Level: {level})")
    print(f"Flags: {list(flags.keys())}")
    print(f"Result: {'PASS' if passed else 'FAIL'}")

if __name__ == "__main__":
    # Test 1: Empty Input (Insufficient Info)
    p1 = Product(name="Unknown", description="", intended_use="", ingredients=[])
    e1 = ProductExtraction(ingredients=[], dosage_form=None, intended_use=None, claims=[], contains_botanical_resources=False, contains_synthetic_compounds=False, appears_classical=False, classical_source=None)
    run_test("Empty Input", p1, e1, INSUFFICIENT_INFORMATION, ["MISSING_INFORMATION"])
    
    # Test 2: Contradiction (Classical + Synthetic)
    p2 = Product(name="Fake Classic", description="A classical formula with paracetamol", intended_use="Fever", ingredients=["Tulsi", "Paracetamol"], is_classical=True)
    e2 = ProductExtraction(ingredients=["Tulsi", "Paracetamol"], dosage_form="Tablet", intended_use="Fever", claims=[], contains_botanical_resources=True, contains_synthetic_compounds=True, appears_classical=True, classical_source="Charaka Samhita")
    run_test("Classical Contradiction", p2, e2, NEW_NON_CLASSICAL_DRUG, ["CLASSICAL_FORMULATION_MISMATCH"])
    
    # Test 3: Therapeutic Claim
    p3 = Product(name="CureAll", description="Treats cancer", intended_use="Treat cancer", ingredients=["Ashwagandha"])
    e3 = ProductExtraction(ingredients=["Ashwagandha"], dosage_form="Powder", intended_use="Treat cancer", claims=["Cures cancer"], contains_botanical_resources=True, contains_synthetic_compounds=False, appears_classical=False, classical_source=None)
    run_test("Therapeutic Claim", p3, e3, PROPRIETARY_AYURVEDIC_MEDICINE, ["THERAPEUTIC_CLAIM"])

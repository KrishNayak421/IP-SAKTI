from typing import Dict, Any, List
from models import Product

def calculate_product_completeness(product: Product) -> Dict[str, Any]:
    categories = {
        "identity": {"status": "MISSING", "weight": 15},
        "formula": {"status": "MISSING", "weight": 25},
        "intended_use": {"status": "MISSING", "weight": 10},
        "claims": {"status": "MISSING", "weight": 15},
        "manufacturing": {"status": "MISSING", "weight": 20},
        "documents": {"status": "MISSING", "weight": 15}
    }
    
    missing_items = []
    
    # 1. Identity
    if product.name and product.description:
        categories["identity"]["status"] = "COMPLETE"
    elif product.name or product.description:
        categories["identity"]["status"] = "PARTIAL"
        missing_items.append({
            "priority": 1,
            "category": "Identity",
            "title": "Incomplete Product Identity",
            "why_it_matters": "Product name and formulation description are essential for starting the audit.",
            "action": "Complete product identity details"
        })
    else:
        missing_items.append({
            "priority": 1,
            "category": "Identity",
            "title": "Missing Product Identity",
            "why_it_matters": "Product name and formulation description are essential for starting the audit.",
            "action": "Add product identity details"
        })
        
    # 2. Formula (Dosage + Ingredients)
    has_dosage = bool(product.dosage_form)
    has_ingredients = bool(product.ingredients and len(product.ingredients) > 0)
    
    if has_dosage and has_ingredients:
        categories["formula"]["status"] = "COMPLETE"
    elif has_dosage or has_ingredients:
        categories["formula"]["status"] = "PARTIAL"
        missing_items.append({
            "priority": 1,
            "category": "Formula",
            "title": "Incomplete Formula details",
            "why_it_matters": "Both dosage form and structured ingredients are required for regulatory classification.",
            "action": "Complete formula details"
        })
    else:
        missing_items.append({
            "priority": 1,
            "category": "Formula",
            "title": "Missing Formula details",
            "why_it_matters": "A defined formula is required to assess safety and legal status.",
            "action": "Add ingredients and dosage form"
        })
        
    # 3. Intended Use
    if product.intended_use:
        categories["intended_use"]["status"] = "COMPLETE"
    else:
        missing_items.append({
            "priority": 2,
            "category": "Intended Use",
            "title": "Missing Intended Use",
            "why_it_matters": "Regulatory pathways differ significantly depending on the intended therapeutic or wellness use.",
            "action": "Add intended use"
        })
        
    # 4. Claims
    if product.claims and len(product.claims) > 0:
        categories["claims"]["status"] = "COMPLETE"
    else:
        missing_items.append({
            "priority": 2,
            "category": "Claims",
            "title": "Missing Claims",
            "why_it_matters": "Marketing claims must be reviewed against drug and magic remedies regulations.",
            "action": "Add product claims"
        })
        
    # 5. Manufacturing
    if product.manufacturing_type:
        if product.manufacturing_type == "I haven't decided":
            categories["manufacturing"]["status"] = "PARTIAL"
            missing_items.append({
                "priority": 1,
                "category": "Manufacturing",
                "title": "Manufacturing Pathway Undecided",
                "why_it_matters": "Required to determine the appropriate licensing requirements.",
                "action": "Select a manufacturing pathway"
            })
        else:
            has_licence = bool(product.licence_number or product.licence_status)
            if has_licence:
                categories["manufacturing"]["status"] = "COMPLETE"
            else:
                categories["manufacturing"]["status"] = "PARTIAL"
                missing_items.append({
                    "priority": 2,
                    "category": "Manufacturing",
                    "title": "Missing Licence Information",
                    "why_it_matters": "Manufacturer licence details are required to verify GMP compliance.",
                    "action": "Add licence information"
                })
    else:
        missing_items.append({
            "priority": 1,
            "category": "Manufacturing",
            "title": "Missing Manufacturing Details",
            "why_it_matters": "Required to determine the appropriate regulatory pathway.",
            "action": "Add manufacturing details"
        })
        
    # 6. Documents (mock implementation for now)
    if product.document_status and len(product.document_status) > 0:
         categories["documents"]["status"] = "COMPLETE"
    else:
         missing_items.append({
            "priority": 3,
            "category": "Documents",
            "title": "Missing Documents",
            "why_it_matters": "Supporting documents like specifications or lab reports strengthen the dossier.",
            "action": "Upload documents"
        })
         
    # Calculate score
    score = 0
    total_weight = sum([c["weight"] for c in categories.values()])
    
    for key, data in categories.items():
        if data["status"] == "COMPLETE":
            score += data["weight"]
        elif data["status"] == "PARTIAL":
            score += data["weight"] * 0.5
            
    readiness_percentage = int((score / total_weight) * 100)
    
    # Sort missing items by priority
    missing_items.sort(key=lambda x: x["priority"])
    
    return {
        "readiness_percentage": readiness_percentage,
        "categories": categories,
        "missing_items": missing_items,
        "overall_status": "READY_FOR_REVIEW" if readiness_percentage >= 80 else "IN_PROGRESS"
    }

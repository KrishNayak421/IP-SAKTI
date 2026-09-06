from typing import Dict, Any, Tuple
from products.ai_extractor import ProductExtraction
from models import Product

# Categories
CLASSICAL_AYURVEDIC_MEDICINE = "CLASSICAL_AYURVEDIC_MEDICINE"
PROPRIETARY_AYURVEDIC_MEDICINE = "PROPRIETARY_AYURVEDIC_MEDICINE"
NEW_NON_CLASSICAL_DRUG = "NEW_NON_CLASSICAL_DRUG"
PHYTOPHARMACEUTICAL = "PHYTOPHARMACEUTICAL"
AYURVEDA_AAHAR = "AYURVEDA_AAHAR"
COSMETIC_WELLNESS = "COSMETIC_WELLNESS"
REQUIRES_FURTHER_ANALYSIS = "REQUIRES_FURTHER_ANALYSIS"
INSUFFICIENT_INFORMATION = "INSUFFICIENT_INFORMATION"

def _get_confidence_level(score: int) -> str:
    if score >= 85:
        return "HIGH"
    if score >= 70:
        return "MEDIUM"
    return "LOW"

def classify_product(product: Product, extracted: ProductExtraction) -> Tuple[str, int, str, Dict[str, Any], Dict[str, Any]]:
    """
    Returns (classification, confidence, confidence_level, reasoning_dict, risk_flags)
    """
    signals = []
    risk_flags = {}
    
    # 0. Check for Insufficient Information
    # If we have no ingredients and no intended use, we cannot classify safely.
    if not extracted.ingredients and not product.ingredients and not extracted.intended_use and not product.intended_use:
        signals.append({
            "factor": "Missing core information",
            "value": True,
            "impact": "prevents_classification",
            "explanation": "Key fields such as ingredients and intended use are missing."
        })
        risk_flags["MISSING_INFORMATION"] = "Please provide ingredients and intended use to classify."
        score = 0
        return INSUFFICIENT_INFORMATION, score, _get_confidence_level(score), {"signals": signals}, risk_flags

    # Check flags
    is_classical = product.is_classical or extracted.appears_classical
    has_botanicals = product.contains_botanical_resources or extracted.contains_botanical_resources
    has_synthetics = product.contains_synthetic_compounds or extracted.contains_synthetic_compounds
    
    intended_use = (product.intended_use or extracted.intended_use or "").lower()
    description = (product.description or "").lower()
    
    # Contradiction Detection
    if is_classical and has_synthetics:
        risk_flags["CLASSICAL_FORMULATION_MISMATCH"] = "Product claims to be classical but contains synthetic compounds."
        signals.append({
            "factor": "Classical vs Synthetic Contradiction",
            "value": True,
            "impact": "reduces_classical_confidence",
            "explanation": "Classical Ayurvedic medicines cannot contain synthetic compounds."
        })
        is_classical = False # Invalidate the classical claim due to synthetics
        
    if "treat" in intended_use or "cure" in intended_use:
        risk_flags["THERAPEUTIC_CLAIM"] = "Explicit therapeutic claims detected."
        
    # 1. Cosmetic / Wellness
    if "beauty" in intended_use or "cosmetic" in intended_use or "skin care" in intended_use:
        signals.append({
            "factor": "Cosmetic/Beauty intended use",
            "value": True,
            "impact": "supports_cosmetic_classification",
            "explanation": "The product is intended for cosmetic or topical beauty applications."
        })
        if not has_synthetics:
            score = 85
            return COSMETIC_WELLNESS, score, _get_confidence_level(score), {"signals": signals}, risk_flags
            
    # 2. Ayurveda Aahar (Food/Wellness)
    if "nutrition" in intended_use or "dietary" in intended_use or "food" in intended_use:
        signals.append({
            "factor": "Nutritional intended use",
            "value": True,
            "impact": "supports_aahar_classification",
            "explanation": "The product is marketed as a nutritional or dietary supplement."
        })
        if not has_synthetics and has_botanicals:
            score = 80
            return AYURVEDA_AAHAR, score, _get_confidence_level(score), {"signals": signals}, risk_flags
            
    # 3. New / Non-Classical Drug
    if has_synthetics:
        signals.append({
            "factor": "Synthetic compounds",
            "value": True,
            "impact": "supports_new_drug_classification",
            "explanation": "Synthetic compounds fundamentally alter the traditional nature of the product."
        })
        signals.append({
            "factor": "Non-traditional formulation",
            "value": True,
            "impact": "reduces_ayurvedic_classification",
            "explanation": "Ayurvedic products are generally composed of natural biological materials."
        })
        score = 90
        return NEW_NON_CLASSICAL_DRUG, score, _get_confidence_level(score), {"signals": signals}, risk_flags
        
    # 4. Phytopharmaceutical
    if "extract" in description and has_botanicals and not is_classical:
        signals.append({
            "factor": "Standardized plant extract",
            "value": True,
            "impact": "supports_phytopharmaceutical_classification",
            "explanation": "Mention of extracts suggests modern phytopharmaceutical processing."
        })
        score = 75
        return PHYTOPHARMACEUTICAL, score, _get_confidence_level(score), {"signals": signals}, risk_flags
        
    # 5. Classical Ayurvedic Medicine
    if is_classical:
        signals.append({
            "factor": "Classical formulation claimed",
            "value": True,
            "impact": "supports_classical_classification",
            "explanation": "The user indicated this formulation is based on a classical text."
        })
        if product.classical_source or extracted.classical_source:
             signals.append({
                "factor": "Classical text cited",
                "value": True,
                "impact": "increases_classical_confidence",
                "explanation": f"Source text provided: {product.classical_source or extracted.classical_source}"
             })
             score = 92
             return CLASSICAL_AYURVEDIC_MEDICINE, score, _get_confidence_level(score), {"signals": signals}, risk_flags
        score = 70
        return CLASSICAL_AYURVEDIC_MEDICINE, score, _get_confidence_level(score), {"signals": signals}, risk_flags
        
    # 6. Proprietary Ayurvedic Medicine
    if has_botanicals and not has_synthetics and not is_classical:
        signals.append({
            "factor": "Proprietary combination",
            "value": True,
            "impact": "supports_proprietary_classification",
            "explanation": "Contains natural botanicals but is not a recognized classical formulation."
        })
        signals.append({
            "factor": "Botanical ingredients",
            "value": True,
            "impact": "requires_bioresource_review",
            "explanation": "Use of raw botanicals may require National Biodiversity Authority clearance."
        })
        score = 87
        return PROPRIETARY_AYURVEDIC_MEDICINE, score, _get_confidence_level(score), {"signals": signals}, risk_flags

    # Fallback
    signals.append({
        "factor": "Ambiguous product profile",
        "value": True,
        "impact": "requires_expert_review",
        "explanation": "The provided information does not clearly fit into standard categories."
    })
    risk_flags["HIGH_UNCERTAINTY"] = "Could not map to a standard classification with high confidence."
    score = 50
    return REQUIRES_FURTHER_ANALYSIS, score, _get_confidence_level(score), {"signals": signals}, risk_flags

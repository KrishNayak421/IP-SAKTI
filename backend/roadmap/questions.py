from typing import List
from roadmap.state import RoadmapState

def build_roadmap_questions(state: RoadmapState) -> RoadmapState:
    """
    Determine regulatory domains and generate specific questions
    to retrieve evidence for the Compliance Roadmap.
    """
    print("[ROADMAP_GRAPH] Node: build_roadmap_questions")
    product = state.get("product", {})
    classification = state.get("classification", {}).get("classification", "")
    
    domains = set()
    questions = []
    
    # Base classification routing
    if "AYURVEDIC" in classification.upper() or "CLASSICAL" in classification.upper():
        domains.add("ayush")
        questions.append(f"What are the manufacturing, licensing, and labeling requirements for {classification} products?")
    elif "AAHAR" in classification.upper() or "FOOD" in classification.upper() or "SUPPLEMENT" in classification.upper():
        domains.add("ayush")
        questions.append(f"What are the regulatory and manufacturing requirements for Ayurveda-Aahar or dietary supplements?")
    else:
        # Generic fallback
        domains.add("ayush")
        questions.append("What are the general licensing and manufacturing requirements for herbal wellness products?")
        
    # Claims / Advertising
    claims = product.get("claims", [])
    if claims:
        claims_str = " ".join(claims)
        questions.append(f"Are there advertising restrictions or claim requirements for a product claiming: {claims_str}?")
        
    # Biodiversity / ABS
    ingredients = product.get("ingredients", [])
    if ingredients or product.get("contains_botanical_resources", False):
        domains.add("biodiversity")
        ing_str = " ".join(ingredients) if ingredients else "botanical extracts"
        questions.append(f"What are the Access and Benefit Sharing (ABS) and Biodiversity requirements for using {ing_str}?")
        
    # Patents / IP
    domains.add("patents")
    domains.add("traditional_knowledge")
    questions.append("What are the patentability criteria and Section 3(p) exclusions for traditional Ayurvedic formulations?")
    
    state["regulatory_domains"] = list(domains)
    state["relevant_domains"] = list(domains) # for the standard retriever compatibility if needed
    state["roadmap_questions"] = questions
    
    print(f"[ROADMAP_ROUTER] Domains: {list(domains)}")
    print(f"[ROADMAP_ROUTER] Questions: {len(questions)}")
    
    return state

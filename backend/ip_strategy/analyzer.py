import json
from datetime import datetime
from typing import Dict, Any, List
from agents.llm_provider import LLMProvider
from services.rag_adapter import RAGAdapter
from models import Product, Analysis
from ip_strategy.prompts import IP_STRATEGY_PROMPT
from ip_strategy.schemas import (
    IPStrategyResponse,
    IPStrategyLLMOutput,
    OverallStrategy,
    RouteAnalysis,
    IPRoute,
    StrategyPriority
)

class IPStrategyAnalyzer:
    def __init__(self):
        self.llm = LLMProvider()
        self.rag = RAGAdapter()
        
    def _apply_deterministic_overrides(self, product: Product, analysis: Analysis, llm_output: IPStrategyLLMOutput) -> IPStrategyResponse:
        """
        Applies deterministic logic to the LLM output based on basic applicability rules.
        """
        # Ensure we have a route for all 7 enum values
        existing_routes = {r.route for r in llm_output.routes}
        missing_routes = [r for r in IPRoute if r not in existing_routes]
        
        for missing in missing_routes:
            llm_output.routes.append(
                RouteAnalysis(
                    route=missing,
                    priority=StrategyPriority.NOT_APPLICABLE,
                    status="UNKNOWN",
                    title=f"{missing.value.replace('_', ' ').title()} Protection",
                    summary="No assessment available.",
                    why="This route was not evaluated by the LLM.",
                    verification_points=[],
                    next_action="Review manually.",
                    confidence=0.0,
                    evidence=[]
                )
            )

        for route in llm_output.routes:
            # Deterministic overrides
            if route.route == IPRoute.GEOGRAPHICAL_INDICATION:
                # If there's no mention of a geographical origin, GI should be NOT_APPLICABLE
                if not any(kw in (product.description or "").lower() for kw in ["origin", "grown in", "region", "valley"]):
                    if route.priority in [StrategyPriority.HIGH, StrategyPriority.MEDIUM]:
                        route.priority = StrategyPriority.NOT_APPLICABLE
                        route.status = "NOT APPLICABLE"
                        route.why = "No geographical-origin basis was identified from the available product information."
                        route.confidence = 0.9

            elif route.route == IPRoute.TRADITIONAL_KNOWLEDGE:
                # If product is classical, TK is definitely a constraint
                if product.is_classical:
                    route.priority = StrategyPriority.REVIEW_REQUIRED
                    route.status = "CONSTRAINT"
                    if "classical" not in route.why.lower():
                        route.why = "The formulation is based on classical Ayurvedic sources. Further verification is recommended before relying on patent protection."

            elif route.route == IPRoute.TRADEMARK:
                if product.name:
                    if route.priority == StrategyPriority.NOT_APPLICABLE:
                        route.priority = StrategyPriority.HIGH
                        route.status = "CANDIDATE"
                        route.why = "Brand identity can be independently protected from the underlying formulation."

        return IPStrategyResponse(
            product_id=product.id,
            overall_strategy=llm_output.overall_strategy,
            routes=llm_output.routes,
            priority_actions=llm_output.priority_actions,
            generated_at=datetime.utcnow().isoformat()
        )

    async def analyze(self, product: Product, analysis: Analysis) -> IPStrategyResponse:
        print(f"[IP_STRATEGY] Starting strategy analysis for product {product.id}")
        
        # 1. Collect RAG Evidence
        print(f"[IP_STRATEGY] Loading specialist findings and evidence")
        ing_strings = [
            (i.get("ingredient_name") or i.get("botanical_name") or str(i)) if isinstance(i, dict) else str(i)
            for i in (product.ingredients or [])
        ]
        search_query = f"{product.name} {product.intended_use or ''} {', '.join(ing_strings)}"
        matches = await self.rag.search(search_query, top_k=5)
        
        evidence_text = "Evidence unavailable in current knowledge base."
        if matches:
            evidence_text = json.dumps(matches[:3], indent=2)
            
        # 2. Prepare Prompt
        prompt = IP_STRATEGY_PROMPT.format(
            product_name=product.name,
            product_description=product.description,
            dosage_form=product.dosage_form,
            intended_use=product.intended_use,
            claims=product.claims,
            ingredients=product.ingredients,
            is_classical=product.is_classical,
            contains_botanicals=product.contains_botanical_resources,
            contains_synthetics=product.contains_synthetic_compounds,
            classification=analysis.classification if analysis else "None",
            confidence_level=analysis.confidence_level if analysis else "None",
            risk_flags=analysis.risk_flags if analysis else "None",
            evidence_text=evidence_text
        )
        
        print(f"[IP_STRATEGY] Evaluating IP routes via LLM")
        llm_response_dict = await self.llm.generate_structured(prompt)
        
        print(f"[IP_STRATEGY] Synthesizing strategy")
        # Defensive parsing for priority_actions in case LLM returns list of dicts
        if "priority_actions" in llm_response_dict:
            actions = llm_response_dict["priority_actions"]
            if isinstance(actions, list) and len(actions) > 0 and isinstance(actions[0], dict):
                llm_response_dict["priority_actions"] = [
                    a.get("action", str(a)) for a in actions
                ]
                
        try:
            llm_output = IPStrategyLLMOutput(**llm_response_dict)
        except Exception as e:
            print(f"[IP_STRATEGY] Validation Error: {e}")
            fallback_dict = {
                "overall_strategy": {
                    "headline": "Strategy Analysis Incomplete",
                    "summary": "The AI analysis could not be fully completed due to an unexpected response format from the language model. Please click Recalculate.",
                    "primary_route": "TRADEMARK",
                    "secondary_routes": []
                },
                "routes": [],
                "priority_actions": [
                    "Retry the strategy generation by clicking Recalculate.",
                    "Check API limits or network stability if the issue persists."
                ]
            }
            llm_output = IPStrategyLLMOutput(**fallback_dict)
        
        print(f"[IP_STRATEGY] Calculating priorities (Deterministic Overrides)")
        final_response = self._apply_deterministic_overrides(product, analysis, llm_output)
        
        print(f"[IP_STRATEGY] Strategy analysis completed")
        return final_response

import json
from datetime import datetime
from typing import Dict, Any, List
from agents.llm_provider import LLMProvider
from services.rag_adapter import RAGAdapter
from models import Product, Analysis
from risk_scanner.prompts import RISK_SCANNER_PROMPT
from risk_scanner.schemas import ComplianceRiskScanResult, OverallRisk, RiskLevel, RiskItem

class ComplianceRiskAnalyzer:
    def __init__(self):
        self.llm = LLMProvider()
        self.rag = RAGAdapter()
        
    def _calculate_deterministic_score(self, risks: List[RiskItem]) -> OverallRisk:
        score_map = {
            RiskLevel.LOW: 15,
            RiskLevel.MEDIUM: 40,
            RiskLevel.HIGH: 75,
            RiskLevel.UNKNOWN: 50
        }
        
        if not risks:
            return OverallRisk(score=50, level=RiskLevel.UNKNOWN)
            
        total_score = sum(score_map[r.level] for r in risks)
        average_score = total_score // len(risks)
        
        if average_score <= 24:
            overall_level = RiskLevel.LOW
        elif average_score <= 49:
            overall_level = RiskLevel.MEDIUM
        else:
            overall_level = RiskLevel.HIGH
            
        return OverallRisk(score=average_score, level=overall_level)

    async def analyze(self, product: Product, analysis: Analysis) -> ComplianceRiskScanResult:
        print(f"[RISK_SCANNER] Starting risk scan for product {product.id}")
        
        # 1. Collect RAG Evidence (simplified, checking relevant domains)
        print(f"[RISK_SCANNER] Collecting evidence")
        ing_strings = [
            (i.get("ingredient_name") or i.get("botanical_name") or str(i)) if isinstance(i, dict) else str(i)
            for i in (product.ingredients or [])
        ]
        search_query = f"{product.name} {product.intended_use or ''} {', '.join(ing_strings)}"
        matches = await self.rag.search(search_query, top_k=5)
        
        evidence_text = "No relevant prior-art evidence was retrieved from the current knowledge base."
        if matches:
            evidence_text = json.dumps(matches[:3], indent=2)
            
        # 2. Prepare Prompt
        prompt = RISK_SCANNER_PROMPT.format(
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
        
        print(f"[RISK_SCANNER] Running compliance risk analysis via LLM")
        llm_response = await self.llm.generate_structured(prompt)
        
        risks_data = llm_response.get("risks", [])
        priority_actions = llm_response.get("priority_actions", [])
        
        # Parse risks
        parsed_risks = []
        for r_data in risks_data:
            try:
                parsed_risks.append(RiskItem(**r_data))
            except Exception as e:
                print(f"[RISK_SCANNER] Error parsing risk item: {e}")
                
        # 3. Deterministic Scoring
        print(f"[RISK_SCANNER] Calculating deterministic risk score")
        overall_risk = self._calculate_deterministic_score(parsed_risks)
        
        print(f"[RISK_SCANNER] Risk scan completed")
        
        return ComplianceRiskScanResult(
            product_id=product.id,
            overall_risk=overall_risk,
            risks=parsed_risks,
            priority_actions=priority_actions,
            generated_at=datetime.utcnow().isoformat()
        )

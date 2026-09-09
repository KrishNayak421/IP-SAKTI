import json
from agents.base import BaseAgent
from agents.context import AgentContext, AgentResult, Confidence, SafetyDecision, CitationMapping

class EvidenceSafetyAgent(BaseAgent):
    @property
    def name(self) -> str:
        return "Evidence_Safety_Agent"

    async def run(self, context: AgentContext) -> AgentResult:
        print(f"[{self.name}] Validating evidence and checking safety...")
        
        # Aggregate all evidence
        all_evidence = []
        for result in context.agent_results.values():
            all_evidence.extend(result.retrieved_evidence)
            
        # Deduplicate evidence by chunk_id
        unique_evidence = {e["chunk_id"]: e for e in all_evidence}.values()
        evidence_str = "\n".join([f"ID: {e['chunk_id']} | Text: {e.get('text', '')}" for e in unique_evidence])
        
        prompt = f"""
You are the Evidence, Citation & Safety Agent.
Original User Query: "{context.original_query}"

Review the following retrieved evidence:
{evidence_str}

Your responsibilities:
1. Validate if the evidence is sufficient to answer the query.
2. Determine a confidence score (0.0 to 1.0) based on evidence relevance.
3. Determine a safety decision: 'ANSWER', 'ANSWER_WITH_CAUTION', 'ABSTAIN', 'ESCALATE'.
4. Generate the final answer. Use references to chunk_ids like [chunk_id].

Return a JSON object:
{{
  "decision": "ANSWER" | "ANSWER_WITH_CAUTION" | "ABSTAIN" | "ESCALATE",
  "confidence_score": 0.8,
  "confidence_level": "HIGH" | "MEDIUM" | "LOW",
  "final_answer": "Your detailed, evidence-backed answer...",
  "reasoning": "Reason for the safety decision",
  "requires_escalation": false
}}
"""
        llm_result = await self.llm.generate_structured(prompt)
        
        context.safety_decision = SafetyDecision(
            decision=llm_result.get("decision", "ANSWER_WITH_CAUTION"),
            requires_escalation=llm_result.get("requires_escalation", False),
            reasoning=llm_result.get("reasoning", "Fallback reasoning")
        )
        
        context.confidence = Confidence(
            score=llm_result.get("confidence_score", 0.5),
            level=llm_result.get("confidence_level", "MEDIUM")
        )
        
        context.final_answer = llm_result.get("final_answer", "Unable to generate an answer based on current evidence.")
        
        # Create citations from unique evidence
        context.citations = [
            CitationMapping(
                chunk_id=e["chunk_id"],
                source_title=e.get("title", ""),
                page=e.get("start_page"),
                section=e.get("section_title") or e.get("rule_title"),
                text=e.get("text", "")
            )
            for e in unique_evidence
        ]

        return AgentResult(
            agent_name=self.name,
            findings="Evidence validated successfully.",
        )

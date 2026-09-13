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
You are the Evidence, Citation & Safety Agent for IP-SAKTI (Indian IP & Regulatory Assistant).
Original User Query: "{context.original_query}"

Review the following retrieved legal and regulatory evidence from official Indian acts and rules:
{evidence_str}

Your responsibilities:
1. Synthesize a comprehensive, authoritative, and helpful answer to the user query using the retrieved evidence as your primary statutory authority.
2. Embed citation references inline using [chunk_id: <chunk_id>] immediately after every statement or rule based on a retrieved chunk.
3. Determine confidence score (0.0 to 1.0) and level:
   - "HIGH" (0.8 - 1.0): Evidence directly and solidly addresses the core question. Decision: "ANSWER".
   - "MEDIUM" (0.5 - 0.79): Evidence covers key statutory provisions, relevant sections, or closely related rules. Answer factually citing these chunks, and note any specific procedural aspects requiring confirmation. Decision: "ANSWER_WITH_CAUTION".
   - "LOW" (< 0.5): Evidence is sparse, tangentially related, or missing. Decision: "ANSWER_WITH_CAUTION" (or "ABSTAIN" only if completely irrelevant).
4. Provide actionable guidance and next steps.

Return a JSON object:
{{
  "decision": "ANSWER" | "ANSWER_WITH_CAUTION" | "ABSTAIN" | "ESCALATE",
  "confidence_score": 0.85,
  "confidence_level": "HIGH" | "MEDIUM" | "LOW",
  "final_answer": "Your detailed, evidence-backed answer with [chunk_id: <id>] citations...",
  "reasoning": "Reason for the decision",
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

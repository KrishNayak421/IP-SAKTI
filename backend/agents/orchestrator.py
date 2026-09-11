import asyncio
import uuid
import re
from agents.context import AgentContext, AgentQueryRequest, AgentQueryResponse
from agents.llm_provider import LLMProvider
from agents.legal_ip_agent import LegalIPAgent
from agents.prior_art_tk_agent import PriorArtTKAgent
from agents.formulation_agent import FormulationAgent
from agents.abs_agent import ABSAgent
from agents.evidence_safety_agent import EvidenceSafetyAgent

class Orchestrator:
    def __init__(self):
        self.llm = LLMProvider()
        self.available_agents = {
            "legal_ip": LegalIPAgent(),
            "prior_art_tk": PriorArtTKAgent(),
            "formulation": FormulationAgent(),
            "abs": ABSAgent()
        }
        self.evidence_agent = EvidenceSafetyAgent()

    async def route_query(self, query: str) -> list[str]:
        """Determine which specialist agents to invoke."""
        prompt = f"""
Analyze the user query: "{query}"

Which of the following specialist agents should handle this query?
- "legal_ip": For patents, trademarks, general Indian IP, acts, rules.
- "prior_art_tk": For traditional knowledge, TKDL, novelty, existing formulations.
- "formulation": For product classification, ingredients, categories.
- "abs": For Access and Benefit Sharing, biodiversity compliance, Indian medicinal plants.

Return a JSON object with a list of agent keys:
{{
  "selected_agents": ["legal_ip", "prior_art_tk"]
}}
"""
        result = await self.llm.generate_structured(prompt)
        selected = result.get("selected_agents", ["legal_ip"]) # default to legal_ip
        
        # Ensure only valid agents are selected
        valid_selected = [a for a in selected if a in self.available_agents]
        return valid_selected if valid_selected else ["legal_ip"]

    async def run(self, request: AgentQueryRequest) -> AgentQueryResponse:
        request_id = str(uuid.uuid4())
        print(f"[ORCHESTRATOR] Received query: {request.query}")
        
        # --- LLM Intent Gate ---
        intent_prompt = f"""
Analyze the user query: "{request.query}"

Classify it as either:
- "CONVERSATIONAL": greetings, thanks, goodbye, simple acknowledgements, casual small talk.
- "SUBSTANTIVE": anything requiring IP, Ayurveda, legal, regulatory, formulation, prior-art, ABS, or other domain knowledge.

Return a JSON object:
{{"intent": "CONVERSATIONAL"}} or {{"intent": "SUBSTANTIVE"}}
"""
        intent_result = await self.llm.generate_structured(intent_prompt)
        intent = intent_result.get("intent", "SUBSTANTIVE")
        
        if intent == "CONVERSATIONAL":
            print("[ORCHESTRATOR] Intent: CONVERSATIONAL -> Early exit")
            
            response_prompt = f"""
The user sent a conversational message: "{request.query}"
Reply with a short, polite, natural response (1-2 sentences). Do not offer legal advice.
Return ONLY the text response.
"""
            conv_response = await self.llm.generate_text(response_prompt)
            
            return AgentQueryResponse(
                request_id=request_id,
                answer=conv_response or "Hello! How can I assist you with your IP or legal queries today?",
                agents_used=[],
                citations=[],
                confidence={"score": 1.0, "level": "HIGH"},
                safety={"decision": "SAFE", "requires_escalation": False, "reasoning": "Conversational intent"}
            )
        # --- END LLM Intent Gate ---
        
        context = AgentContext(
            request_id=request_id,
            original_query=request.query,
            jurisdiction=request.jurisdiction,
            language=request.language
        )
        
        selected_agent_keys = await self.route_query(request.query)
        context.selected_agents = selected_agent_keys
        print(f"[ORCHESTRATOR] Selected agents: {', '.join(selected_agent_keys)}")
        
        # Execute specialist agents concurrently
        tasks = []
        for key in selected_agent_keys:
            agent = self.available_agents[key]
            tasks.append(self._run_agent_safe(agent, context))
            
        results = await asyncio.gather(*tasks)
        
        # Store results in context
        for result in results:
            if result:
                context.agent_results[result.agent_name] = result
                print(f"[ORCHESTRATOR] Completed: {result.agent_name}")
                
        # Run Evidence and Safety Agent
        await self.evidence_agent.run(context)
        print(f"[ORCHESTRATOR] Completed Evidence & Safety validation")
        print(f"[ORCHESTRATOR] Safety Decision: {context.safety_decision.decision}")
        
        # Fallback Router: If confidence is LOW or evidence is insufficient, route directly to LLM
        if context.confidence.level == "LOW" or context.safety_decision.decision in ["ABSTAIN", "ESCALATE"]:
            print("[ORCHESTRATOR] Routing to LLM (Insufficient RAG evidence)")
            
            fallback_prompt = f"""
You are an expert legal and regulatory assistant specializing in Indian IP, Traditional Knowledge, and Formulations.
The user asked: "{request.query}"

Please provide a highly accurate, comprehensive, and helpful answer based on your broad pre-trained knowledge.
Ensure your tone is professional, objective, and clearly structured. 
Do not hallucinate specific citations if you do not know them perfectly, but do provide the legal or regulatory principles that apply.
"""
            llm_fallback_answer = await self.llm.generate_text(fallback_prompt)
            
            if llm_fallback_answer:
                context.final_answer = llm_fallback_answer
                # Adjust safety decision since we used a general LLM bypass
                context.safety_decision.decision = "ANSWER_WITH_CAUTION"
                context.safety_decision.reasoning = "Answer generated via direct LLM fallback due to insufficient corpus evidence."
        
        # Format Final Response
        citations_dict = [c.dict() for c in context.citations]
        
        return AgentQueryResponse(
            request_id=context.request_id,
            answer=context.final_answer or "An error occurred while generating the response.",
            agents_used=[self.available_agents[k].name for k in selected_agent_keys] + [self.evidence_agent.name],
            citations=citations_dict,
            confidence=context.confidence.dict() if context.confidence else {},
            safety=context.safety_decision.dict() if context.safety_decision else {}
        )

    async def _run_agent_safe(self, agent, context):
        try:
            return await agent.run(context)
        except Exception as e:
            print(f"[ORCHESTRATOR] Agent {agent.name} failed: {e}")
            return None

from agents.base import BaseAgent
from agents.context import AgentContext, AgentResult

class PriorArtTKAgent(BaseAgent):
    @property
    def name(self) -> str:
        return "Prior_Art_TK_Agent"

    async def run(self, context: AgentContext) -> AgentResult:
        print(f"[{self.name}] Rewriting query for Prior-Art/TK focus...")
        
        prompt = f"""
You are a Prior-Art and Traditional Knowledge (TK) specialist agent.
User Query: "{context.original_query}"

Transform the query into optimized search terms for retrieving traditional knowledge, existing traditional formulations, prior-art terminology, and TKDL-related evidence.

Return a JSON object:
{{
  "rewritten_queries": ["query1", "query2"],
  "search_focus": ["focus1", "focus2"]
}}
"""
        llm_result = await self.llm.generate_structured(prompt)
        rewritten_queries = llm_result.get("rewritten_queries", [context.original_query])
        search_focus = llm_result.get("search_focus", ["traditional knowledge", "prior art", "TKDL"])
        
        domains = ["traditional_knowledge", "ayush", "patents"] 
        
        primary_query = rewritten_queries[0] if rewritten_queries else context.original_query
        evidence = await self.rag.search(query=primary_query, domains=domains, top_k=10)
        
        return AgentResult(
            agent_name=self.name,
            rewritten_queries=rewritten_queries,
            search_focus=search_focus,
            retrieved_evidence=evidence
        )

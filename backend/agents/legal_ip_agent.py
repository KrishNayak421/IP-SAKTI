from agents.base import BaseAgent
from agents.context import AgentContext, AgentResult

class LegalIPAgent(BaseAgent):
    @property
    def name(self) -> str:
        return "Legal_IP_Agent"

    async def run(self, context: AgentContext) -> AgentResult:
        print(f"[{self.name}] Rewriting query for Legal/IP focus...")
        
        prompt = f"""
You are a Legal & IP specialist agent in an Indian Regulatory context.
User Query: "{context.original_query}"

Transform the query into optimized search terms for retrieving patentability, sections, exclusions, rules, and general IP concepts from a vector database.

Return a JSON object:
{{
  "rewritten_queries": ["query1", "query2"],
  "search_focus": ["focus1", "focus2"]
}}
"""
        llm_result = await self.llm.generate_structured(prompt)
        rewritten_queries = llm_result.get("rewritten_queries", [context.original_query])
        search_focus = llm_result.get("search_focus", ["patents", "trademarks", "designs", "copyrights"])
        
        # Determine relevant domains based on the focus
        # In a real implementation this could be mapped more carefully.
        domains = ["patents", "trademarks", "designs", "ayush"] 
        
        # Retrieve evidence using the first rewritten query
        primary_query = rewritten_queries[0] if rewritten_queries else context.original_query
        evidence = await self.rag.search(query=primary_query, domains=domains, top_k=10)
        
        return AgentResult(
            agent_name=self.name,
            rewritten_queries=rewritten_queries,
            search_focus=search_focus,
            retrieved_evidence=evidence
        )

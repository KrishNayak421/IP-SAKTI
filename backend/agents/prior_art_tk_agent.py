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
        
        domains = ["patents", "biodiversity", "ayush"] 
        
        # Multi-query dual retrieval: search both original query and rewritten query
        queries_to_search = [context.original_query]
        if rewritten_queries and rewritten_queries[0] != context.original_query:
            queries_to_search.append(rewritten_queries[0])
            
        all_evidence = []
        seen_chunks = set()
        for q in queries_to_search:
            ev = await self.rag.search(query=q, domains=domains, top_k=8)
            for item in ev:
                cid = item.get("chunk_id")
                if cid and cid not in seen_chunks:
                    seen_chunks.add(cid)
                    all_evidence.append(item)
                    
        all_evidence.sort(key=lambda x: x.get("score", 0), reverse=True)
        evidence = all_evidence[:10]
        
        return AgentResult(
            agent_name=self.name,
            rewritten_queries=rewritten_queries,
            search_focus=search_focus,
            retrieved_evidence=evidence
        )

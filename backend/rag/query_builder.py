import json
from openai import OpenAI
from pydantic import BaseModel, Field
from typing import List
from rag.state import RAGState
import os

class QueryPlan(BaseModel):
    search_query: str = Field(description="The synthesized query for vector search, incorporating relevant product details and the core question.")
    relevant_domains: List[str] = Field(description="A list of relevant domains. Choose from: 'ayush', 'patents', 'trademarks', 'designs', 'biodiversity', 'traditional_knowledge'.")

def build_query(state: RAGState) -> RAGState:
    """
    Synthesize a contextual regulatory query and determine relevant domains.
    """
    print("[RAG_GRAPH] Node: build_query")
    # Using OpenRouter as in ai_extractor.py
    # Fallback to a default if not found
    api_key = os.getenv("OPENROUTER_API_KEY", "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")
    
    client = OpenAI(
        base_url="https://openrouter.ai/api/v1",
        api_key=api_key,
        timeout=30.0,
    )

    product = state.get("product", {})
    classification_data = state.get("classification", {})
    question = state.get("question", "")
    
    product_name = product.get("name", "Unknown Product")
    classification = classification_data.get("classification", "Unknown")
    ingredients = product.get("ingredients", [])
    dosage_form = product.get("dosage_form", "")
    intended_use = product.get("intended_use", "")
    claims = product.get("claims", [])
    
    prompt = f"""
You are an expert Ayurvedic regulatory query constructor.

User Question: "{question}"

Product Context:
- Name: {product_name}
- Classification: {classification}
- Ingredients: {', '.join(ingredients) if ingredients else 'None specified'}
- Dosage form: {dosage_form or 'None specified'}
- Intended use: {intended_use or 'None specified'}
- Claims: {', '.join(claims) if claims else 'None specified'}

Construct an optimized search query to retrieve relevant legal material from a vector database (Pinecone).
The query should synthesize the product context with the user's question, emphasizing legal concepts (e.g., patentability, Ayurvedic formulations, traditional knowledge, novelty, section 3). Do NOT just repeat the question.

Also, determine the relevant legal domains to filter the search. 
Possible domains: "ayush", "patents", "trademarks", "designs", "biodiversity", "traditional_knowledge", "fssai".
Examples of domain routing:
- "Can this Ayurvedic formulation be patented in India?" -> ["patents", "ayush", "traditional_knowledge"]
- "Can I register the brand name as a trademark?" -> ["trademarks"]
- "Can I sell this product as a nutraceutical?" -> ["fssai", "ayush"]
- "Do I need to consider biodiversity compliance for this formulation?" -> ["biodiversity", "ayush", "traditional_knowledge"]

Return a JSON object exactly matching this structure:
{{
  "search_query": "string of keywords and concepts",
  "relevant_domains": ["domain1", "domain2"]
}}
"""
    try:
        response = client.chat.completions.create(
            model="google/gemini-2.5-flash-lite",
            messages=[
                {"role": "user", "content": prompt}
            ],
            response_format={"type": "json_object"},
            max_tokens=1000
        )
        content = response.choices[0].message.content.strip()
        
        # Clean up markdown if any
        if content.startswith("```json"):
            content = content[7:-3].strip()
        elif content.startswith("```"):
            content = content[3:-3].strip()
            
        data = json.loads(content)
        query_plan = QueryPlan(**data)
        
        state["retrieval_query"] = query_plan.search_query
        state["relevant_domains"] = query_plan.relevant_domains
        
        print(f"[RAG_QUERY] Domains: {query_plan.relevant_domains}")
        print(f"[RAG_QUERY] Constructed query: '{query_plan.search_query[:50]}...'")
        
    except Exception as e:
        print(f"[RAG_QUERY_BUILDER] Error: {e}")
        # Fallback
        state["retrieval_query"] = question
        state["relevant_domains"] = [] # Don't filter if we fail to infer
        print(f"[RAG_QUERY] Fallback to original question. Domains: []")
        
    return state

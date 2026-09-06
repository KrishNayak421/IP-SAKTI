import json
import os
from openai import OpenAI
from pydantic import BaseModel, Field
from typing import List, Dict, Any
from rag.state import RAGState

class RawCitation(BaseModel):
    citation_id: str
    chunk_id: str
    supported_text: str

class GenerationResponse(BaseModel):
    answer: str
    key_points: List[str]
    verification_needed: List[str]
    citations: List[RawCitation]

def generate_answer(state: RAGState) -> RAGState:
    """
    Generate an answer using ONLY the retrieved evidence.
    """
    print("[RAG_GRAPH] Node: generate_answer")
    if not state.get("evidence_sufficient", False):
        print("[RAG_GENERATOR] Evidence insufficient. Generating safe abstention.")
        state["answer"] = "The available regulatory sources do not contain sufficient evidence to answer this confidently."
        state["key_points"] = []
        state["verification_needed"] = ["Consult a legal professional as the exact regulations are not present in the retrieved corpus."]
        state["citations"] = []
        return state
        
    question = state.get("question", "")
    documents = state.get("reranked_documents", [])
    product = state.get("product", {})
    
    print(f"[RAG_GENERATOR] Generating answer from {len(documents)} evidence chunks.")
    
    # Format evidence with clear IDs so model can cite them
    evidence_text = ""
    for doc in documents:
        evidence_text += f"\n--- Evidence ID: {doc.get('chunk_id')} ---\n"
        evidence_text += f"Title: {doc.get('title', 'Unknown')}\n"
        evidence_text += f"Authority: {doc.get('authority', 'Unknown')}\n"
        evidence_text += f"Legal Section: {doc.get('section_title', 'Unknown')} - {doc.get('rule_title', 'Unknown')}\n"
        evidence_text += f"Text: {doc.get('text', '')}\n"
        
    prompt = f"""
You are an expert Ayurvedic regulatory assistant.
Answer the user's question based strictly on the provided evidence.

User Question: "{question}"
Product Context: {product.get("name", "Unknown Product")}

Evidence:
{evidence_text}

Rules:
1. Use ONLY the supplied evidence. Do not rely on internal model knowledge for legal/regulatory claims.
2. Do not invent laws, sections, rules, government requirements, dates, authorities, URLs, or citations.
3. If the evidence is insufficient, say so. Do not fill gaps.
4. Clearly distinguish between source-backed facts, reasonable inferences, and verification required.
5. If sources conflict, explicitly state they conflict.
6. Provide citations to the Evidence ID of the source chunk you used.
7. Never present the response as definitive legal advice.

Return a JSON object exactly matching this structure:
{{
    "answer": "Detailed answer in markdown format. Use inline citations like [C1], [C2].",
    "key_points": ["Point 1", "Point 2"],
    "verification_needed": ["Aspects needing human professional review"],
    "citations": [
        {{
            "citation_id": "C1",
            "chunk_id": "ID of the evidence chunk exactly as provided",
            "supported_text": "The exact sentence from your answer that this chunk supports"
        }}
    ]
}}
"""
    api_key = os.getenv("OPENROUTER_API_KEY", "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")
    client = OpenAI(base_url="https://openrouter.ai/api/v1", api_key=api_key, timeout=30.0)
    
    try:
        print("[RAG_GENERATOR] Gemini request started")
        response = client.chat.completions.create(
            model="google/gemini-2.5-flash-lite",
            messages=[{"role": "user", "content": prompt}],
            response_format={"type": "json_object"}
        )
        print("[RAG_GENERATOR] Gemini response received")
        content = response.choices[0].message.content.strip()
        
        if content.startswith("```json"): content = content[7:-3].strip()
        elif content.startswith("```"): content = content[3:-3].strip()
            
        data = json.loads(content)
        parsed = GenerationResponse(**data)
        
        state["answer"] = parsed.answer
        state["key_points"] = parsed.key_points
        state["verification_needed"] = parsed.verification_needed
        state["citations"] = [c.model_dump() for c in parsed.citations]
        
    except Exception as e:
        print(f"[RAG_GENERATOR] Error generating answer: {e}")
        state["answer"] = "An error occurred while generating the regulatory answer."
        state["key_points"] = []
        state["verification_needed"] = []
        state["citations"] = []
        
    return state

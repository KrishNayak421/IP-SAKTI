import json
import os
from openai import OpenAI
from pydantic import BaseModel, Field
from rag.state import RAGState

class EvidenceAssessment(BaseModel):
    sufficient: bool = Field(description="True if the provided evidence is sufficient to confidently answer the user's question. False if the evidence is weak, irrelevant, or missing.")
    confidence: str = Field(description="Confidence level: HIGH, MEDIUM, LOW")
    reason: str = Field(description="A brief explanation of why the evidence is or isn't sufficient.")

def assess_evidence(state: RAGState) -> RAGState:
    """
    Determine whether the retrieved evidence is sufficient to answer the question.
    """
    print("[RAG_GRAPH] Node: assess_evidence")
    question = state.get("question", "")
    documents = state.get("reranked_documents", [])
    
    if not documents:
        state["evidence_sufficient"] = False
        state["evidence_reason"] = "No relevant regulatory documents found."
        state["confidence"] = "LOW"
        return state
        
    # Prepare evidence text
    evidence_text = ""
    for i, doc in enumerate(documents):
        evidence_text += f"\n--- Document {i+1} ---\n"
        evidence_text += f"Title: {doc.get('title', 'Unknown')}\n"
        evidence_text += f"Domain: {doc.get('domain', 'Unknown')}\n"
        evidence_text += f"Text: {doc.get('text', '')}\n"
        
    prompt = f"""
You are an expert regulatory analyst.
Determine whether the provided regulatory evidence is sufficient to confidently and factually answer the user's question.

User Question: "{question}"

Retrieved Evidence:
{evidence_text}

Rules:
1. Only consider the provided evidence.
2. If the evidence does not contain the answer, mark sufficient = false.
3. If the evidence is tangentially related but missing core facts to answer the question, mark sufficient = false.

Return a JSON object exactly matching this structure:
{{
  "sufficient": true/false,
  "confidence": "HIGH" or "MEDIUM" or "LOW",
  "reason": "Brief explanation"
}}
"""
    api_key = os.getenv("OPENROUTER_API_KEY", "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")
    client = OpenAI(base_url="https://openrouter.ai/api/v1", api_key=api_key, timeout=30.0)
    
    try:
        response = client.chat.completions.create(
            model="google/gemini-2.5-flash-lite",
            messages=[{"role": "user", "content": prompt}],
            response_format={"type": "json_object"},
            max_tokens=2000
        )
        content = response.choices[0].message.content.strip()
        
        if content.startswith("```json"): content = content[7:-3].strip()
        elif content.startswith("```"): content = content[3:-3].strip()
            
        assessment = EvidenceAssessment(**json.loads(content))
        
        state["evidence_sufficient"] = assessment.sufficient
        state["evidence_reason"] = assessment.reason
        state["confidence"] = assessment.confidence
        
        print(f"[RAG_EVIDENCE] Evidence sufficient: {assessment.sufficient}")
        print(f"[RAG_EVIDENCE] Confidence: {assessment.confidence}")
        print(f"[RAG_EVIDENCE] Reason: {assessment.reason[:100]}...")
        
    except Exception as e:
        print(f"[RAG_EVIDENCE] Error assessing evidence: {e}")
        state["evidence_sufficient"] = False
        state["evidence_reason"] = "Failed to assess evidence reliably."
        state["confidence"] = "LOW"
        
    return state

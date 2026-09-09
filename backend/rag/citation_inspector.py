import json
import os
from openai import OpenAI
from pydantic import BaseModel
from typing import List, Dict, Any
from rag.state import RAGState

class ClaimValidation(BaseModel):
    status: str # SUPPORTED, PARTIALLY_SUPPORTED, UNSUPPORTED

def inspect_citations(state: RAGState) -> RAGState:
    """
    Verify that generated citations actually map to retrieved Pinecone chunks
    and use an LLM to validate if the chunk actually supports the claim.
    """
    print("[RAG_GRAPH] Node: inspect_citations")
    if not state.get("evidence_sufficient", False) or not state.get("answer"):
        state["citation_verification"] = []
        return state
        
    raw_citations = state.get("citations", [])
    documents = state.get("reranked_documents", [])
    
    print(f"[RAG_CITATION] Claims to inspect: {len(raw_citations)}")
    
    # Create a lookup map for fast retrieval
    doc_map = {doc.get("chunk_id"): doc for doc in documents if "chunk_id" in doc}
    
    verified_citations = []
    supported_count = 0
    partial_count = 0
    unsupported_count = 0
    
    api_key = os.getenv("OPENROUTER_API_KEY", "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")
    client = OpenAI(base_url="https://openrouter.ai/api/v1", api_key=api_key, timeout=20.0)
    
    for raw in raw_citations:
        citation_id = raw.get("citation_id")
        chunk_id = raw.get("chunk_id")
        supported_text = raw.get("supported_text", "")
        
        # 1. Verify Origin
        if chunk_id not in doc_map:
            print(f"[RAG_CITATION] Warning: LLM cited hallucinated chunk_id: {chunk_id}")
            verified_citations.append({
                "citation_id": citation_id,
                "status": "UNSUPPORTED",
                "doc_id": "Unknown",
                "title": "Unknown Source",
                "authority": "Unknown",
                "supported_text": supported_text
            })
            unsupported_count += 1
            continue
            
        doc = doc_map[chunk_id]
        
        # 2. LLM Validation of the Claim
        validation_prompt = f"""
You are a strict legal auditor.
Your job is to check if a specific claim is supported by a specific piece of evidence.

Claim: "{supported_text}"

Evidence:
"{doc.get('text', '')}"

Determine if the evidence supports the claim. 
Return a JSON object exactly matching this structure:
{{
  "status": "SUPPORTED" | "PARTIALLY_SUPPORTED" | "UNSUPPORTED"
}}
        """
        
        status = "UNSUPPORTED"
        try:
            response = client.chat.completions.create(
                model="google/gemini-2.5-flash-lite",
                messages=[{"role": "user", "content": validation_prompt}],
                response_format={"type": "json_object"},
                max_tokens=2000
            )
            content = response.choices[0].message.content.strip()
            if content.startswith("```json"): content = content[7:-3].strip()
            elif content.startswith("```"): content = content[3:-3].strip()
                
            val_data = json.loads(content)
            status = val_data.get("status", "UNSUPPORTED")
        except Exception as e:
            print(f"[RAG_CITATION] Validation error for {citation_id}: {e}")
            status = "UNSUPPORTED"
            
        if status == "SUPPORTED": supported_count += 1
        elif status == "PARTIALLY_SUPPORTED": partial_count += 1
        else: unsupported_count += 1
        
        # Build the final safe citation
        verified = {
            "citation_id": citation_id,
            "status": status,
            "doc_id": doc.get("doc_id", "Unknown"),
            "title": doc.get("title", "Unknown"),
            "authority": doc.get("authority", "Unknown"),
            "page": doc.get("start_page"),
            "section": doc.get("section_title") or doc.get("rule_title") or doc.get("chapter_title"),
            "supported_text": supported_text
        }
        verified_citations.append(verified)
        
    print(f"[RAG_CITATION] Supported: {supported_count} | Partial: {partial_count} | Unsupported: {unsupported_count}")
    
    # 3. Adjust Confidence based on verification
    if len(raw_citations) > 0:
        if unsupported_count > 0:
            state["confidence"] = "LOW"
            print("[RAG_CITATION] Confidence downgraded to LOW due to unsupported claims.")
        elif partial_count > 0 and state.get("confidence") == "HIGH":
            state["confidence"] = "MEDIUM"
            print("[RAG_CITATION] Confidence downgraded to MEDIUM due to partial claims.")
            
    state["citation_verification"] = verified_citations
    return state

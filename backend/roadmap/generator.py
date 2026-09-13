import json
import os
import uuid
from openai import OpenAI
from pydantic import BaseModel, Field
from typing import List, Optional
from roadmap.state import RoadmapState

class GeneratedCitation(BaseModel):
    chunk_id: str = Field(description="The chunk_id of the evidence used")
    supported_text: str = Field(description="The claim or requirement text this evidence supports")

class GeneratedRoadmapItem(BaseModel):
    title: str
    description: str
    status: str = Field(description="COMPLETED, IN_PROGRESS, REVIEW_REQUIRED, POTENTIAL_RISK, NOT_APPLICABLE, INSUFFICIENT_EVIDENCE")
    priority: str = Field(description="CRITICAL, HIGH, MEDIUM, LOW")
    reason: str
    action: str
    citations: List[GeneratedCitation] = Field(default_factory=list)

class GeneratedRoadmapStage(BaseModel):
    title: str
    description: str
    status: str = Field(description="COMPLETED, IN_PROGRESS, REVIEW_REQUIRED, POTENTIAL_RISK, NOT_APPLICABLE, INSUFFICIENT_EVIDENCE")
    items: List[GeneratedRoadmapItem]

class RoadmapOutput(BaseModel):
    overall_status: str = Field(description="REVIEW_REQUIRED, INSUFFICIENT_EVIDENCE, etc")
    confidence: str = Field(description="HIGH, MEDIUM, LOW")
    stages: List[GeneratedRoadmapStage]
    warnings: List[str]
    disclaimer: str

def generate_roadmap(state: RoadmapState) -> RoadmapState:
    """
    Generate the structured compliance roadmap based on evidence.
    """
    print("[ROADMAP_GRAPH] Node: generate_roadmap")
    
    product = state.get("product", {})
    classification = state.get("classification", {}).get("classification", "Unknown")
    documents = state.get("reranked_documents", [])
    sufficient = state.get("evidence_sufficient", False)
    
    # 1. Handle missing evidence state
    is_fallback = False
    if not sufficient and len(documents) == 0:
        print("[ROADMAP_GENERATOR] Proceeding with low confidence generation (0 documents retrieved).")
        is_fallback = True
        
    # 2. Build context
    product_context = f"""
Product Name: {product.get('name', '')}
Description: {product.get('description', '')}
Dosage Form: {product.get('dosage_form', '')}
Intended Use: {product.get('intended_use', '')}
Claims: {product.get('claims', [])}
Ingredients: {product.get('ingredients', [])}
Classification: {classification}
    """
    
    evidence_text = ""
    if is_fallback:
        evidence_text = "NO SPECIFIC REGULATORY EVIDENCE RETRIEVED. You must generate a generalized best-practice roadmap based on your broad knowledge of this product type, but mark the overall confidence as LOW and use INSUFFICIENT_EVIDENCE for specific citations."
    else:
        for i, doc in enumerate(documents[:20]): # use top 20 max
            evidence_text += f"\n--- Evidence Chunk [{doc.get('chunk_id')}] ---\n"
            evidence_text += f"Domain: {doc.get('domain', 'Unknown')} | Title: {doc.get('title', 'Unknown')}\n"
            evidence_text += f"Text: {doc.get('text', '')}\n"

    prompt = f"""
You are an expert Ayurvedic regulatory consultant generating a Compliance Roadmap.
{'' if is_fallback else 'Use ONLY the supplied evidence. Do not invent laws, rules, sections, forms, fees, authorities, timelines, or approvals.'}
If evidence is insufficient for a specific requirement, mark it INSUFFICIENT_EVIDENCE.
Distinguish established requirements from recommended verifications.
If no evidence is provided, provide a generalized best-practice roadmap, but ensure the overall confidence returned is "LOW".

Product Context:
{product_context}

Retrieved Regulatory Evidence:
{evidence_text}

Generate a comprehensive roadmap containing standard stages:
1. Product Classification (completed)
2. Regulatory Category
3. Manufacturing & Licensing
4. Label & Packaging
5. Claims & Advertising
6. Safety & Evidence
7. Biodiversity & ABS (if biological resources are used)
8. IP Protection
9. Commercialisation

For each item, if it relies on a specific rule or text, provide the chunk_id as a citation.

Return ONLY a valid JSON object matching this exact schema:
{json.dumps(RoadmapOutput.model_json_schema(), indent=2)}
    """
    
    api_key = os.getenv("OPENROUTER_API_KEY", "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")
    client = OpenAI(base_url="https://openrouter.ai/api/v1", api_key=api_key, timeout=60.0)
    
    try:
        response = client.chat.completions.create(
            model="google/gemini-2.5-flash-lite",
            messages=[{"role": "user", "content": prompt}],
            response_format={"type": "json_object"},
            max_tokens=1000
        )
        raw_content = response.choices[0].message.content
        if raw_content is None:
            raise ValueError("The AI model returned an empty response. This may be due to safety filters or API limits.")
            
        content = raw_content.strip()
        
        if content.startswith("```json"): content = content[7:-3].strip()
        elif content.startswith("```"): content = content[3:-3].strip()
            
        data = json.loads(content)
        roadmap_output = RoadmapOutput(**data)
        
        # Format stages and map citations for the state
        formatted_stages = []
        raw_citations = []
        
        for i, s in enumerate(roadmap_output.stages):
            stage_slug = f"stage-{i+1}"
            formatted_items = []
            
            for j, item in enumerate(s.items):
                item_slug = f"{stage_slug}-item-{j+1}"
                
                item_citations = []
                for c in item.citations:
                    cit_id = f"C{len(raw_citations)+1}"
                    raw_citations.append({
                        "citation_id": cit_id,
                        "chunk_id": c.chunk_id,
                        "supported_text": c.supported_text
                    })
                    item_citations.append({"citation_id": cit_id})
                    
                formatted_items.append({
                    "id": item_slug,
                    "title": item.title,
                    "description": item.description,
                    "status": item.status,
                    "priority": item.priority,
                    "reason": item.reason,
                    "action": item.action,
                    "citations": item_citations
                })
                
            formatted_stages.append({
                "id": stage_slug,
                "title": s.title,
                "description": s.description,
                "status": s.status,
                "items": formatted_items
            })
            
        state["roadmap"] = {
            "overall_status": roadmap_output.overall_status,
            "confidence": roadmap_output.confidence,
            "stages": formatted_stages,
            "warnings": roadmap_output.warnings,
            "disclaimer": roadmap_output.disclaimer
        }
        
        # We need this populated to trigger the citation_inspector correctly
        state["citations"] = raw_citations
        # Dummy answer just in case
        state["answer"] = "Roadmap Generated."
        
    except Exception as e:
        print(f"[ROADMAP_GENERATOR] Error generating roadmap: {e}")
        state["roadmap"] = {
            "overall_status": "FAILED",
            "confidence": "LOW",
            "stages": [],
            "warnings": [f"Failed to generate roadmap: {str(e)}"],
            "disclaimer": ""
        }
        state["citations"] = []
        
    return state

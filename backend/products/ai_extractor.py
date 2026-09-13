import json
from openai import OpenAI
from pydantic import BaseModel
from typing import Optional, List

class ProductExtraction(BaseModel):
    ingredients: List[str]
    dosage_form: Optional[str] = None
    intended_use: Optional[str] = None
    claims: List[str]
    contains_botanical_resources: bool
    contains_synthetic_compounds: bool
    appears_classical: bool
    classical_source: Optional[str] = None

def extract_product_info(description: str, name: str) -> ProductExtraction:
    # We should ideally move this API key to .env, but keeping it here to match test.py
    client = OpenAI(
        base_url="https://openrouter.ai/api/v1",
        api_key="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",
        timeout=30.0,  # Add timeout
    )

    prompt = f"""
    You are an expert Ayurvedic regulatory assistant. Extract structured information from the following product.
    
    Product Name: {name}
    Product Description: {description}
    
    CRITICAL INSTRUCTION: If information for a field is NOT provided in the description or name, you MUST return `null` (or false for booleans). Do NOT hallucinate or guess missing information.
    
    Return a raw JSON object (and nothing else) matching exactly this structure:
    {{
      "ingredients": ["list", "of", "ingredients"] or [],
      "dosage_form": "string" or null,
      "intended_use": "string" or null,
      "claims": ["list", "of", "claims"] or [],
      "contains_botanical_resources": true/false,
      "contains_synthetic_compounds": true/false,
      "appears_classical": true/false,
      "classical_source": "string" or null
    }}
    """
    
    print("--------------------------------------------------")
    print(f"[AI_EXTRACTOR] Calling OpenRouter LLM for product: {name}")
    print("--------------------------------------------------")
    
    try:
        response = client.chat.completions.create(
            model="google/gemini-2.5-flash-lite",
            messages=[
                {"role": "user", "content": prompt}
            ],
            response_format={"type": "json_object"},
            max_tokens=1000
        )
        
        print("[AI_EXTRACTOR] Received response from OpenRouter LLM.")
        
        content = response.choices[0].message.content.strip()
        
        # Clean up if the model returned markdown blocks
        if content.startswith("```json"):
            content = content[7:-3].strip()
        elif content.startswith("```"):
            content = content[3:-3].strip()
            
        data = json.loads(content)
        return ProductExtraction(**data)
    except Exception as e:
        print(f"[AI_EXTRACTOR] Error during extraction: {str(e)}")
        # Return a safe fallback rather than crashing the analysis
        return ProductExtraction(
            ingredients=[],
            dosage_form=None,
            intended_use=None,
            claims=[],
            contains_botanical_resources=False,
            contains_synthetic_compounds=False,
            appears_classical=False,
            classical_source=None
        )

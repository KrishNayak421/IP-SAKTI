import os
import json
from openai import OpenAI

class LLMProvider:
    def __init__(self):
        api_key = os.getenv("OPENROUTER_API_KEY", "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")
        self.client = OpenAI(
            base_url="https://openrouter.ai/api/v1",
            api_key=api_key,
            timeout=30.0,
        )
        self.model = "google/gemini-2.5-flash-lite"
        
    async def generate_structured(self, prompt: str) -> dict:
        """Generate structured JSON output from the LLM."""
        try:
            response = self.client.chat.completions.create(
                model=self.model,
                messages=[
                    {"role": "user", "content": prompt}
                ],
                response_format={"type": "json_object"},
                max_tokens=4096
            )
            content = response.choices[0].message.content.strip()
            
            # Clean up markdown if any
            if content.startswith("```json"):
                content = content[7:-3].strip()
            elif content.startswith("```"):
                content = content[3:-3].strip()
                
            return json.loads(content)
        except Exception as e:
            print(f"[LLMProvider] Error during structured generation: {e}")
            return {}

    async def generate_text(self, prompt: str) -> str:
        """Generate raw text output from the LLM."""
        try:
            response = self.client.chat.completions.create(
                model=self.model,
                messages=[
                    {"role": "user", "content": prompt}
                ],
                max_tokens=4096
            )
            return response.choices[0].message.content.strip()
        except Exception as e:
            print(f"[LLMProvider] Error during text generation: {e}")
            return ""

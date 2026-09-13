import os
import json
from typing import Optional, AsyncGenerator
from openai import OpenAI, AsyncOpenAI

class LLMProvider:
    def __init__(self):
        self.api_key = os.getenv("OPENROUTER_API_KEY", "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")
        self.client = OpenAI(
            base_url="https://openrouter.ai/api/v1",
            api_key=self.api_key,
            timeout=30.0,
        )
        self.async_client = AsyncOpenAI(
            base_url="https://openrouter.ai/api/v1",
            api_key=self.api_key,
            timeout=60.0,
        )
        self.model = os.getenv("LLM_MODEL", "openai/gpt-4o-mini")
        
    async def generate_structured(self, prompt: str) -> dict:
        """Generate structured JSON output from the LLM."""
        # Use a highly reliable model for JSON generation
        model_to_use = "openai/gpt-4o-mini"
        
        for attempt in range(3):
            try:
                response = self.client.chat.completions.create(
                    model=model_to_use,
                    messages=[
                        {"role": "user", "content": prompt}
                    ],
                    response_format={"type": "json_object"},
                    max_tokens=1500
                )
                content = response.choices[0].message.content.strip()
                
                # Clean up markdown if any
                if content.startswith("```json"):
                    content = content[7:-3].strip()
                elif content.startswith("```"):
                    content = content[3:-3].strip()
                    
                result = json.loads(content)
                if result:  # Ensure it's not an empty dict
                    return result
                    
            except Exception as e:
                print(f"[LLMProvider] Error during structured generation attempt {attempt + 1}: {e}")
                
        return {}

    async def generate_text(self, prompt: str) -> str:
        """Generate raw text output from the LLM."""
        try:
            response = self.client.chat.completions.create(
                model=self.model,
                messages=[
                    {"role": "user", "content": prompt}
                ],
                max_tokens=2000
            )
            return response.choices[0].message.content.strip()
        except Exception as e:
            print(f"[LLMProvider] Error during text generation: {e}")
            return ""

    async def generate_text_stream(self, prompt: str, system_prompt: Optional[str] = None) -> AsyncGenerator[str, None]:
        """Stream raw text tokens from the LLM with smooth token pacing."""
        import asyncio
        import re

        messages = []
        if system_prompt:
            messages.append({"role": "system", "content": system_prompt})
        messages.append({"role": "user", "content": prompt})

        try:
            stream = await self.async_client.chat.completions.create(
                model=self.model,
                messages=messages,
                stream=True,
                max_tokens=2500,
            )
            async for chunk in stream:
                if chunk.choices and len(chunk.choices) > 0:
                    delta = chunk.choices[0].delta.content or ""
                    if delta:
                        # OpenRouter often sends large 50-200 char bursts.
                        # Break large chunks into natural word/punctuation pieces with tiny delay to smooth out the flow.
                        if len(delta) > 12:
                            pattern = re.compile(r'(\s+|\S+)')
                            parts = [m.group(0) for m in pattern.finditer(delta) if m.group(0)]
                            for part in parts:
                                yield part
                                await asyncio.sleep(0.012)
                        else:
                            yield delta
        except Exception as e:
            print(f"[LLMProvider] Error during text streaming: {e}")
            yield f"\n[Streaming error: {str(e)}]"

    async def translate_to_english(self, text: str) -> str:
        """Translate Hindi text to English for RAG processing."""
        prompt = f"""
You are an expert professional translator.
Translate the following Hindi text into English. 
Return ONLY the English translation, with no additional commentary, quotes, or markdown.

Text to translate:
{text}
"""
        return await self.generate_text(prompt)
        
    async def translate_to_hindi(self, text: str) -> str:
        """Translate English text to Hindi for user response."""
        prompt = f"""
You are an expert professional translator.
Translate the following English text into Hindi.
Ensure the translation is natural, professional, and retains all technical/regulatory meaning.
Return ONLY the Hindi translation, with no additional commentary, quotes, or markdown.

Text to translate:
{text}
"""
        return await self.generate_text(prompt)

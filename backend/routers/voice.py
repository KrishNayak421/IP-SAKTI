import os
import httpx
from fastapi import APIRouter, UploadFile, File, HTTPException, Form
from dotenv import load_dotenv

load_dotenv()

router = APIRouter(prefix="/voice", tags=["voice"])

@router.post("/transcribe")
async def transcribe_audio(audio: UploadFile = File(...), language: str = Form("hi")):
    """
    Transcribes audio using Deepgram. Defaults to Hindi (hi).
    """
    api_key = os.getenv("DEEPGRAM_API_KEY")
    if not api_key:
        raise HTTPException(status_code=500, detail="Deepgram API key not configured")

    url = f"https://api.deepgram.com/v1/listen?model=nova-2&language={language}"
    
    # Read the audio file
    audio_content = await audio.read()
    
    headers = {
        "Authorization": f"Token {api_key}",
        "Content-Type": audio.content_type or "audio/webm",
    }
    
    try:
        async with httpx.AsyncClient() as client:
            response = await client.post(url, content=audio_content, headers=headers, timeout=30.0)
            
        if response.status_code != 200:
            print(f"[VOICE] Deepgram Error: {response.text}")
            raise HTTPException(status_code=response.status_code, detail="Error from Deepgram API")
            
        data = response.json()
        transcript = data.get("results", {}).get("channels", [{}])[0].get("alternatives", [{}])[0].get("transcript", "")
        
        return {"transcript": transcript, "language": language}
        
    except Exception as e:
        print(f"[VOICE] Exception during transcription: {e}")
        raise HTTPException(status_code=500, detail="Failed to transcribe audio")

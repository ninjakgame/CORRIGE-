import os
import re
from typing import List
import httpx
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

app = FastAPI(title="CORRIGE+ API", version="1.0.0",
              description="API de correção textual sem banco de dados.")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

LANGUAGETOOL_URL = os.getenv("LANGUAGETOOL_URL", "http://localhost:8010")

class TextRequest(BaseModel):
    text: str = Field(min_length=1, max_length=30000)

class Suggestion(BaseModel):
    offset: int
    length: int
    original: str
    replacements: List[str]
    message: str
    category: str

class CheckResponse(BaseModel):
    suggestions: List[Suggestion]
    word_count: int
    character_count: int

@app.get("/api/health")
async def health():
    return {"status": "ok", "database": False}

@app.post("/api/check", response_model=CheckResponse)
async def check_text(payload: TextRequest):
    text = payload.text
    suggestions = []

    # LanguageTool: ortografia, gramática, acentuação e pontuação.
    try:
        async with httpx.AsyncClient(timeout=45.0) as client:
            response = await client.post(
                f"{LANGUAGETOOL_URL}/v2/check",
                data={"text": text, "language": "pt-BR"}
            )
            response.raise_for_status()
            result = response.json()
    except (httpx.HTTPError, ValueError) as exc:
        raise HTTPException(
            status_code=503,
            detail="Não foi possível acessar o serviço de correção. Verifique se o Docker está executando."
        ) from exc

    for match in result.get("matches", []):
        replacements = [r.get("value", "") for r in match.get("replacements", [])[:5]]
        category = (match.get("rule", {}).get("category", {}).get("name") or "Sugestão")
        suggestions.append({
            "offset": match.get("offset", 0),
            "length": match.get("length", 0),
            "original": text[match.get("offset", 0):match.get("offset", 0) + match.get("length", 0)],
            "replacements": replacements,
            "message": match.get("message", "Verifique este trecho."),
            "category": category
        })

    # Regras simples adicionais para espaços duplicados.
    for match in re.finditer(r" {2,}", text):
        suggestions.append({
            "offset": match.start(),
            "length": match.end() - match.start(),
            "original": match.group(),
            "replacements": [" "],
            "message": "Há espaços duplicados neste trecho.",
            "category": "Espaçamento"
        })

    # Sinaliza sequências de 3+ letras iguais; não altera automaticamente.
    for match in re.finditer(r"([A-Za-zÀ-ÿ])\1{2,}", text, flags=re.IGNORECASE):
        suggestions.append({
            "offset": match.start(),
            "length": match.end() - match.start(),
            "original": match.group(),
            "replacements": [],
            "message": "Possível repetição excessiva de letras. Confira o contexto antes de corrigir.",
            "category": "Letras repetidas"
        })

    suggestions.sort(key=lambda item: (item["offset"], item["length"]))
    return {
        "suggestions": suggestions,
        "word_count": len(text.split()),
        "character_count": len(text)
    }

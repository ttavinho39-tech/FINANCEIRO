from __future__ import annotations

import io
import os
from typing import Literal

import fitz
import pytesseract
from fastapi import FastAPI, File, HTTPException, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from PIL import Image
from pydantic import BaseModel

MAX_BYTES = 25 * 1024 * 1024
MAX_PAGES = 30
MIN_TEXT_CHARS = 30

app = FastAPI(
    title="Guri Finanças — Leitor de Extratos",
    version="1.0.0",
    description="Extrai texto de PDFs bancários sem guardar os arquivos enviados.",
)

origins = [x.strip() for x in os.getenv("CORS_ORIGINS", "").split(",") if x.strip()]
if origins:
    app.add_middleware(
        CORSMiddleware,
        allow_origins=origins,
        allow_credentials=False,
        allow_methods=["GET", "POST"],
        allow_headers=["Content-Type", "Authorization"],
    )


class ExtractionResponse(BaseModel):
    ok: bool
    pages: int
    processed_pages: int
    extraction_method: Literal["text", "ocr", "mixed"]
    text: str
    characters: int
    truncated: bool = False


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok", "service": "guri-statement-reader", "version": "1.0.0"}


@app.middleware("http")
async def optional_api_key(request: Request, call_next):
    expected = os.getenv("STATEMENT_READER_API_KEY", "").strip()
    if expected and request.url.path != "/health":
        supplied = request.headers.get("authorization", "")
        if supplied != f"Bearer {expected}":
            return __import__("starlette.responses", fromlist=["JSONResponse"]).JSONResponse(
                status_code=401, content={"detail": "API key ausente ou inválida."}
            )
    return await call_next(request)


@app.post("/v1/extract", response_model=ExtractionResponse)
async def extract_statement(file: UploadFile = File(...)) -> ExtractionResponse:
    filename = (file.filename or "").lower()
    if not filename.endswith(".pdf"):
        raise HTTPException(status_code=415, detail="Envie um arquivo PDF.")
    data = await file.read(MAX_BYTES + 1)
    if len(data) > MAX_BYTES:
        raise HTTPException(status_code=413, detail="PDF excede o limite de 25 MB.")
    if not data.startswith(b"%PDF-"):
        raise HTTPException(status_code=400, detail="O arquivo não parece ser um PDF válido.")

    try:
        document = fitz.open(stream=data, filetype="pdf")
    except Exception as exc:
        raise HTTPException(status_code=400, detail="Não foi possível abrir este PDF.") from exc

    with document:
        total_pages = document.page_count
        if total_pages < 1:
            raise HTTPException(status_code=400, detail="PDF sem páginas.")
        if total_pages > MAX_PAGES:
            raise HTTPException(status_code=413, detail=f"PDF tem {total_pages} páginas; limite atual: {MAX_PAGES}.")

        page_texts: list[str] = []
        methods: set[str] = set()
        for index in range(total_pages):
            page = document.load_page(index)
            text = page.get_text("text", sort=True).strip()
            if len("".join(text.split())) >= MIN_TEXT_CHARS:
                page_texts.append(text)
                methods.add("text")
                continue

            # OCR só nas páginas sem camada textual útil; evita OCR desnecessário.
            try:
                pix = page.get_pixmap(matrix=fitz.Matrix(2, 2), alpha=False)
                image = Image.open(io.BytesIO(pix.tobytes("png")))
                text = pytesseract.image_to_string(image, lang="por+eng").strip()
            except Exception as exc:
                raise HTTPException(
                    status_code=422,
                    detail=f"Falha no OCR da página {index + 1}. Tente exportar o extrato em OFX ou CSV.",
                ) from exc
            page_texts.append(text)
            methods.add("ocr")

        extracted = "\n\n".join(
            f"[PÁGINA {index + 1}]\n{text}" for index, text in enumerate(page_texts)
        ).strip()
        if len("".join(extracted.split())) < MIN_TEXT_CHARS:
            raise HTTPException(
                status_code=422,
                detail="Não foi possível reconhecer texto neste PDF. Tente baixar o extrato em OFX ou CSV.",
            )

        method = "mixed" if len(methods) > 1 else ("ocr" if "ocr" in methods else "text")
        return ExtractionResponse(
            ok=True,
            pages=total_pages,
            processed_pages=total_pages,
            extraction_method=method,
            text=extracted,
            characters=len(extracted),
        )

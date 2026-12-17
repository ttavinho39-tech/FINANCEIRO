# Leitor de extratos — Python

Serviço separado para extrair texto de PDFs bancários. O serviço não classifica lançamentos nem grava dados: ele devolve texto ao importador JavaScript atual, que continua responsável pela categorização, detecção de duplicados e prévia de confirmação.

## Recursos
- PDFs digitais via PyMuPDF.
- OCR em português/inglês apenas nas páginas sem camada textual útil.
- Limite de 25 MB e 30 páginas por arquivo.
- Arquivo processado em memória; não é salvo em disco nem no Firebase.
- `GET /health` e `POST /v1/extract`.

## Executar localmente
```bash
cd services/statement-reader
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
# Instale também Tesseract e os idiomas por+eng no sistema.
uvicorn app:app --reload --host 127.0.0.1 --port 8000
```

## Container
```bash
docker build -t guri-statement-reader .
docker run --rm -p 8000:8000 -e CORS_ORIGINS=https://SEU-DOMINIO guri-statement-reader
```

Opcionalmente defina `STATEMENT_READER_API_KEY`; quando definida, endpoints exceto /health exigem `Authorization: Bearer <chave>`. Não coloque uma chave privada no JavaScript público. Para produção, publique atrás de um gateway com autenticação/rate-limit e configure CORS para o domínio exato da dashboard.

## Contrato da API
`POST /v1/extract` com multipart field `file` (PDF). Resposta contém `ok`, `pages`, `processed_pages`, `extraction_method` (text/ocr/mixed), `text`, `characters` e `truncated`.

## Estado de integração
Esta primeira etapa cria o serviço e o contrato tipado. A dashboard existente ainda usa PDF.js/Tesseract no navegador como fallback; não configure uma URL de produção até o serviço estar hospedado e testado. A lógica de negócio do importador e o Firebase Realtime Database permanecem intactos.

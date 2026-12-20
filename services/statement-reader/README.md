# Guri Finparser API

Serviço Go para interpretar extratos usando a biblioteca open-source Finparser.

## API
- GET /health
- POST /v1/parse — multipart/form-data, campo file.

A resposta contém as transações padronizadas, totais de entradas/saídas, avisos e reconciliação dos saldos. O arquivo é processado em memória; não é gravado em disco ou no Firebase.

## Desenvolvimento
Requer Go 1.24+.

```bash
go test ./...
go run .
```

## Limites e formatos
Upload máximo: 20 MB. O Finparser identifica o formato pelo conteúdo. PDF escaneado sem camada de texto não tem OCR; exporte como OFX ou CSV. Excel binário antigo (.xls) não é suportado; use .xlsx ou CSV.

## Implantação
O Render constrói este diretório pelo Dockerfile. A variável PORT é fornecida pelo Render. CORS_ORIGINS pode conter origens separadas por vírgula; vazio permite CORS sem credenciais.

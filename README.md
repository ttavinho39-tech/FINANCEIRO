# Guri Finanças

Dashboard financeira compartilhada para Vieira, Cauã, Dilo e Vareio.

## Aplicação
- Front-end estático em index.html, publicado pelo GitHub Pages.
- Firebase Authentication com e-mail e senha.
- Firebase Realtime Database no projeto dashboard-financeira-2cb13.
- Dados pessoais separados em spaces/{pessoa}; vínculo de login em userProfiles/{uid}.

## Leitura de extratos — Finparser
A importação usa a biblioteca open-source finparser-lib (https://github.com/gustavoz65/finparser-lib), executada no serviço Go em services/statement-reader.

Formatos aceitos: PDF com camada de texto, OFX, CSV, XLSX, HTML, QIF, ISO 20022 e MT940 (conforme a detecção da biblioteca). Arquivos são recebidos em memória, processados e descartados; não são gravados no Firebase nem em armazenamento permanente.

O serviço devolve transações normalizadas, totais de entradas/saídas e o resultado de Statement.Reconcile(). Se os saldos do extrato não fecharem, a interface bloqueia a importação. Quando o extrato não contém saldos suficientes para conferir, a interface informa que a validação é parcial ou indisponível e exige revisão da prévia.

Limitações:
- PDF escaneado sem camada de texto não tem OCR nesta versão.
- Excel binário antigo .xls não é suportado; salve como .xlsx ou exporte CSV.
- A biblioteca declara fixtures bancários sintéticos; cada layout real deve ser validado com extratos de teste antes de ser considerado plenamente compatível.
- O Finparser não garante leitura perfeita de todo banco/layout; a conferência de saldo é o critério de segurança quando o extrato fornece saldos.

## Executar o serviço localmente
```bash
cd services/statement-reader
go run .
```
O serviço escuta em PORT (padrão 8000). Endpoint de saúde: GET /health. Importação: POST /v1/parse com multipart field file.

## Publicação
O Render usa render.yaml e constrói services/statement-reader/Dockerfile. O front-end chama:
https://us-guri-statement-reader.onrender.com/v1/parse

Configure CORS_ORIGINS no Render com a origem exata da dashboard, por exemplo https://ttavinho39-tech.github.io. Se estiver vazio, o serviço aceita CORS de qualquer origem (sem credenciais). O serviço não exige chave embutida no JavaScript público.

## Segurança do Firebase
Não publique regras de banco sem revisão. Faça backup do Realtime Database e teste permissões no Rules Playground antes de alterar regras. A configuração Firebase no front-end é pública por natureza; a proteção depende das regras corretas e do controle de acesso.

## Integrações
Open Finance e WhatsApp não estão implementados. Consulte docs/INTEGRACOES.md.
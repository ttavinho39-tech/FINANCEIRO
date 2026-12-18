# Ambiente de teste — importador Stoic Budget

## O que esta integração executa

O US GURI passa a ter uma configuração de execução que incorpora o Stoic Budget completo
(frontend, API, PostgreSQL e Redis) pelo submódulo fixado em
`28782ec6271f247f84e73d3139c8789eff807c96`.

O Stoic é a primeira base funcional escolhida para testar importação CSV/OFX,
processamento de extratos, workspaces e detecção de duplicados. O Financial Planner
continua no repositório como referência de funcionalidades de contas/orçamento; seu
importador não foi ligado porque o parser atual do projeto restringe a moeda a USD,
o que não atende ao requisito BRL sem alterações profundas.

## Como iniciar em um servidor com Docker Compose v2.20+

1. Clone o repositório incluindo os submódulos:

   ```bash
   git clone --branch integracao-financial-planner --recurse-submodules https://github.com/ttavinho39-tech/FINANCEIRO.git
   cd FINANCEIRO
   ```

2. Crie o arquivo de ambiente a partir do exemplo upstream:

   ```bash
   cp stoic-budget/.env.example .env
   ```

3. Edite `.env`. Troque obrigatoriamente as credenciais de banco padrão e gere três
   segredos fortes (não publique nem envie esses valores):

   ```bash
   openssl rand -base64 32
   ```

   Configure `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`,
   `JWT_SECRET`, `JWT_REFRESH_SECRET` e `INTEGRATIONS_ENCRYPTION_KEY`.
   Para teste local, mantenha `FRONTEND_URL`, `APP_URL` e
   `NEXT_PUBLIC_API_URL` apontando para localhost, conforme o exemplo.

4. Suba o ambiente:

   ```bash
   docker compose -f docker-compose.guri.yml up -d
   docker compose -f docker-compose.guri.yml ps
   ```

5. Acesse `http://localhost:3000`, crie o primeiro usuário e teste a importação
   CSV e OFX com arquivos de teste. Os dados ficam nos volumes Docker persistentes.

## Limitações conhecidas antes de produção

- GitHub Pages hospeda somente a dashboard estática atual; não executa API, banco ou
  filas. Este ambiente exige servidor com Docker e HTTPS.
- A dashboard antiga não foi substituída e continua publicada em
  https://ttavinho39-tech.github.io/FINANCEIRO/.
- A integração funcional usa o aplicativo completo do Stoic como ambiente de teste;
  ainda não existe sincronização de dados entre a interface antiga US GURI e o Stoic.
- O suporte a moeda BRL, formatos específicos de bancos brasileiros e quatro membros
  precisa ser validado com extratos reais anonimizados antes de considerar o sistema
  pronto para uso.
- O Financial Planner não foi incorporado ao runtime: além de duplicar responsabilidades,
  o parser de importação inspecionado rejeita moedas diferentes de USD.
- Não use extratos reais nem convide outras pessoas até concluir a configuração de
  segurança, HTTPS, backups e testes de importação.

## Referências e licenças

- Stoic Budget (MIT): https://github.com/stoic-budget/stoic-budget
- Financial Planner (MIT): https://github.com/dflippojr/financial-planner

Os submódulos mantêm os commits upstream fixados para que o ambiente possa ser reproduzido.

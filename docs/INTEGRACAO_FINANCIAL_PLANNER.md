# Integração do Financial Planner — US GURI

## Estado desta etapa

O repositório upstream foi ligado como submódulo Git em `financial-planner/`, fixado no commit `55ed9fe9f9fc92dfa299159f78933a71ea610b53` (2026-12-16). O código original da dashboard US GURI permanece intacto nesta branch.

Upstream: https://github.com/dflippojr/financial-planner

## Requisitos obrigatórios antes de produção

1. **BRL:** o upstream atualmente força `Account.currency = USD` com uma constraint de banco. Não basta mudar o símbolo exibido. É necessário alterar modelo, migration, validações, fixtures, importadores, cálculos, relatórios e testes para BRL.
2. **Quatro participantes:** o modelo de Household/Membership aceita membros convidados; as contas só ficam visíveis ao grupo quando são compartilhadas com escopo household. Configurar a experiência para que os quatro participantes compartilhem as contas e confirmar os relatórios agregados.
3. **Importação:** CSV e OFX têm código de importação. XLS/XLSX ainda precisa ser implementado e testado. Preservar idempotência e deduplicação; não remover proteções contra lançamentos repetidos.
4. **Deploy:** é uma aplicação Django + PostgreSQL + Docker Compose, não hospedável como app funcional no GitHub Pages. O deploy requer uma VM/host com Docker, volume persistente, HTTPS, backups e variáveis secretas.
5. **Visual:** integrar a identidade US GURI sem quebrar fluxos e acessibilidade do app-base.

## Segurança e dados

- Não inserir extratos reais, senhas, tokens, chaves ou arquivos .env no Git.
- Não apontar produção para a base antiga até concluir migração e validar backup/restauração.
- Não publicar como pronto enquanto testes de BRL, quatro membros, CSV/OFX/XLSX, login e persistência não passarem.

## Próxima sequência técnica

- Criar uma branch de adaptação dentro do submódulo ou manter um fork próprio para as mudanças.
- Implementar BRL em todo o domínio financeiro e migrations.
- Implementar parser XLSX com testes sintéticos e deduplicação.
- Testar household com quatro membros e contas compartilhadas.
- Integrar o tema US GURI.
- Construir e validar a imagem Docker; só então preparar o deploy na Oracle Cloud.

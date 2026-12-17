# Segurança do Firebase — Guri Finanças

## Estado encontrado
- O app usa **Realtime Database** (`db.ref("spaces/<pessoa>")`) e Authentication. Não usa Firestore.
- O repositório **não tinha arquivo de regras**. O README admite que a visão de grupo lê o espaço de todos.
- Estrutura: `userProfiles/<uid> = { person }` e `spaces/<pessoa> = { accounts, tx, settings, imports... }`.

## Proposta de regras no ZIP — ainda NÃO aprovada nem aplicada

Os arquivos `database.rules.json` e `database.rules.grupo-leitura.json` foram deixados fora desta integração até serem validados. Não copie nem publique regras sem revisar os pontos abaixo. O ZIP original contém duas propostas, mas elas não foram testadas no emulador.
- Tudo negado por padrão.
- `userProfiles/<uid>`: o usuário só **lê** o próprio; **ninguém grava pelo app** (o vínculo uid→pessoa é feito por você no console).
- `spaces/<pessoa>`: lê e grava **somente** quem tem `userProfiles/<seu uid>/person` igual a `<pessoa>`.
- Validação de lançamentos: `date` AAAA-MM-DD, `desc` ≤ 120 caracteres, `type` só `e`/`g`, `val` número (ou texto numérico) ≥ 0,
  `id`/`cat`/`acc`/`imp` com limite de tamanho. Campos desconhecidos **não** são bloqueados (para não quebrar dados antigos).
- `settings` e demais chaves não têm validação detalhada (não vi todas no código): tarefa para a Fase 2.

### ⚠️ Consequência importante
Com as regras estritas, **a aba "Geral" e a visualização do espaço dos amigos deixam de funcionar** (o app mostra
"Verifique as permissões de leitura"). Você pediu "cada usuário acessa somente os próprios dados", então este é o padrão.
Se o grupo quiser continuar vendo os gastos uns dos outros (somente leitura), use `database.rules.grupo-leitura.json`:
qualquer um dos 4 usuários cadastrados **lê** todos os espaços, mas só **grava** no próprio. Decisão sua.

## Ordem segura para publicar (evita se trancar para fora)
1. Exporte o banco (backup) e copie as regras atuais para um arquivo.
2. Confirme no console que existem **4 nós** `userProfiles/<uid>` com `person` = Vareio, Dilo, Cauã e Vieira.
3. Cole as novas regras na aba **Rules** e use o **Rules Playground** (simulador) para testar:
   - autenticado como o uid do Vieira: ler/gravar `spaces/Vieira` → **permitido**; ler `spaces/Dilo` → **negado**;
   - sem autenticação: tudo **negado**; gravar `tx` com `type:"x"` ou `date:"ontem"` → **negado**.
4. Só então **Publicar** e testar os 4 logins reais no app.
> As regras **não foram executadas em emulador** nesta entrega; teste no Playground antes de publicar.

## Outras proteções recomendadas
- **Chave de API:** no Google Cloud Console → APIs e serviços → Credenciais, restrinja a chave web a referenciadores HTTP
  (`https://<usuario>.github.io/*` e `http://localhost:*`). A config do Firebase no frontend é pública por natureza; a proteção real são as regras.
- **Authentication:** mantenha só e-mail/senha e Google; confira "Authorized domains"; se o projeto oferecer, desative a criação
  livre de contas (as regras já impedem acesso sem `userProfiles`, mas isso reduz abuso).
- **App Check:** avalie ativar com reCAPTCHA para Realtime Database e Authentication. Exige adicionar o SDK de App Check ao
  `index.html`; comece em modo de **monitoramento** antes de impor.
- **Arquivos importados:** o app lê PDF/CSV/OFX só no navegador (nada vai a servidor). O pacote limita tamanho (PDF 25 MB, CSV/OFX 5 MB),
  limita 2000 linhas por importação, valida extensão e usa `textContent` (sem `innerHTML`) para evitar injeção. Reimportar o mesmo arquivo
  marca os lançamentos como possíveis duplicados.
- **Terceiros:** pdf.js e tesseract.js vêm de CDN. Fixe versão exata (o Tesseract está em `@5`) e avalie SRI/hospedar localmente.

## Backup, exportação e exclusão (LGPD)
- **Backup:** botão de backup JSON do app e Export JSON no console. Guarde fora do GitHub.
- **Exportar dados de uma pessoa:** console → Realtime Database → nó `spaces/<pessoa>` → Export JSON.
- **Excluir:** apague o nó `spaces/<pessoa>` e `userProfiles/<uid>`, e exclua o usuário em Authentication → Users.
- Nunca commite exports, `.env`, chaves de service account ou extratos reais.

# Guri Finanças — pacote de melhorias (Fase 1)

Cole o bloco abaixo no chat do Claude Code (claude.ai/code) com o repositório
`ttavinho39-tech/FINANCEIRO` conectado. Envie também os arquivos deste pacote.

---

## PROMPT PARA O CLAUDE CODE

Estou melhorando a dashboard "Guri Finanças" (HTML + Firebase **Realtime Database** + Authentication).
Não recrie nada do zero, não mude o design aprovado (login neutro preto/cinza, sem vermelho, sem fotos de perfil)
e não remova funcionalidades. Este pacote traz a Fase 1 pronta e testada. Faça, nesta ordem:

1. **Segurança do rollback primeiro:** `git tag v12-antes-importador` e `git push --tags`. Crie a branch `melhorias-fase1`.
2. Copie para a raiz do repo: `statement-importer.js`, `statement-import-ui.js`, `aplicar_patch.py`,
   `database.rules.json`, `database.rules.grupo-leitura.json`, `.env.example`, `tests/importer.test.js`, pasta `docs/`.
3. Rode `python3 aplicar_patch.py`. Ele (a) corrige o bug da `smartCategory` (barra invertida dupla na regex que
   impedia remover acentos), (b) carrega os dois novos scripts antes de `</body>`, (c) sobe o cache do `sw.js`
   (v12→v13) e inclui os novos arquivos no APP_SHELL. É idempotente.
4. Rode `node tests/importer.test.js`. Esperado: **20 passaram, 0 falharam**.
5. Abra o app localmente e teste com extratos **fictícios** (PDF, CSV e OFX): prévia, edição de categoria/descrição,
   duplicados, "Desfazer" e "Apagar em lote". Se algo falhar, corrija sem alterar o visual.
6. Adicione `.env` e `secrets/` ao `.gitignore`. Remova `statement-parser.js` (código morto: o `index.html` nunca o carregou).
7. Atualize o `README.md` (instalar, rodar os testes, publicar, rollback — ver abaixo).
8. Faça commits pequenos e abra um Pull Request. **Não ative o GitHub Pages nem publique as regras do Firebase
   ainda.** Siga `docs/SEGURANCA-FIREBASE.md` e me avise antes.

Depois da Fase 1, continue com a **Fase 2** (ainda NÃO implementada neste pacote), sem quebrar o que existe:
comparação com o mês anterior, gráfico de receitas x despesas, gastos por categoria, evolução do saldo,
resumo semanal/mensal, previsão de saldo até o fim do mês (rotulada como estimativa), alerta de orçamento próximo do limite,
"quanto ainda posso gastar", detecção de cobranças recorrentes e de gastos que subiram vs. mês anterior.
O app já tem meta de economia, limite mensal, contas recorrentes e patrimônio: reaproveite.

Não invente integrações. Open Finance e WhatsApp dependem de backend, credenciais e contratação (ver `docs/INTEGRACOES.md`).

---

## Instalar e rodar localmente
```
git clone https://github.com/ttavinho39-tech/FINANCEIRO && cd FINANCEIRO
python3 -m http.server 8080      # abra http://localhost:8080
node tests/importer.test.js      # testes do importador (sem dependências)
```

## Publicar (somente depois de publicar as regras e testar os 4 logins)
GitHub → Settings → Pages → Branch `main`, pasta `/ (root)`. Adicione o domínio `*.github.io` em
Firebase Authentication → Settings → Authorized domains.

## Voltar à versão anterior
- **Código:** `git revert <hash-do-merge>` (preferível) ou `git checkout v12-antes-importador -- .` e novo commit.
- **Cache do navegador:** ao reverter, suba o número do `CACHE_NAME` em `sw.js` (ex.: v14) para o navegador descartar o cache.
- **Regras do Firebase:** antes de publicar, copie as regras atuais do console para um arquivo `regras-anteriores.json`.
  Para voltar, cole esse conteúdo na aba Rules e publique.
- **Dados:** antes de qualquer mudança, exporte o banco (console → Realtime Database → ⋮ → Export JSON) e use também o
  backup JSON do próprio app. Guarde fora do repositório (contém dados financeiros).

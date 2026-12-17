# Guri Finanças

Dashboard financeira compartilhada para Vieira, Cauã, Dilo e Vareio.

## Configuração atual
- Front-end HTML preservado em `index.html`.
- Firebase Authentication com e-mail e senha.
- Firebase **Realtime Database** no projeto `dashboard-financeira-2cb13`.
- Os dados de cada pessoa ficam em `spaces/{pessoa}`; o vínculo de usuário fica em `userProfiles/{uid}`.

## Importação de extratos — Fase 1
A branch `melhorias-fase1` adiciona um importador local para PDF (texto extraível), CSV e OFX, com reconhecimento inicial de Inter, Mercado Pago, PicPay, Itaú, Bradesco e Nubank.

O fluxo oferece prévia antes de salvar, edição de descrição/categoria/tipo/conta, identificação de possíveis duplicados, histórico, desfazer uma importação e exclusão em lote. Os arquivos são processados no navegador; não são enviados a um serviço externo.

### Testar localmente
```bash
python3 -m http.server 8080
# abra http://localhost:8080
node tests/importer.test.js
```

Os testes usam somente dados fictícios. O importador não foi validado com extratos reais nem com os quatro logins em navegador. PDFs escaneados dependem do OCR existente no app; prefira OFX ou CSV quando disponíveis.

## Segurança do Firebase
**Não publique regras de banco a partir deste pacote sem revisão.** Os arquivos de regras propostos no ZIP não foram instalados nem aplicados. Consulte `docs/SEGURANCA-FIREBASE.md`, faça backup do Realtime Database e teste as permissões no Rules Playground antes de qualquer publicação.

A configuração do Firebase no front-end é pública por natureza; a proteção dos dados depende das regras corretas do Realtime Database e do controle de acesso.

## Notificações no celular
A central de avisos locais observa novos lançamentos dos outros integrantes enquanto a dashboard está aberta; pode exibir alertas do aparelho mediante permissão. O histórico é local ao dispositivo e não há entrega quando a página está fechada/suspensa. Consulte `docs/NOTIFICACOES-PUSH.md`. Nenhum faturamento foi ativado.

## Integrações externas
Open Finance e WhatsApp **não estão implementados**. Consulte `docs/INTEGRACOES.md`: ambos exigem backend e credenciais, e podem gerar custos.

## Publicação e rollback
Esta branch é uma proposta para revisão. A dashboard publicada continua na `main`; só publique depois de revisar o diff, testar os quatro logins e aprovar as regras de segurança. Para reverter uma futura integração, prefira `git revert <commit>` e atualize a versão do cache em `sw.js`.


## Assistente IA
O chat integrado usa uma chave Gemini pessoal, mantida apenas na sessão do navegador. A opção de contexto financeiro é desligada por padrão e, quando ativada, compartilha apenas um resumo do espaço pessoal com o Gemini. Não há faturamento automático nem integração com Firebase para IA. Veja [docs/ASSISTENTE-IA.md](docs/ASSISTENTE-IA.md) para ativação, limites e privacidade.

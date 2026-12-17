# Relatório — Fase 1 (Guri Finanças)

## Problemas encontrados no código atual
1. **Importador de PDF retornava 0 lançamentos** em Nubank, Itaú e Inter (testado com extratos fictícios): só reconhecia datas numéricas com ano no início da linha (formato do Mercado Pago).
2. **Dois leitores de extrato**: `statement-parser.js` (completo) nunca era carregado pelo `index.html`; rodava só o código embutido.
3. **`smartCategory` não removia acentos** (`[\\u0300-\\u036f]` com barra dupla): "Farmácia" não virava "Saúde".
4. Sem prévia, sem edição, sem desfazer, sem exclusão em lote, mensagem final sem contagem de recusados/duplicados, destino sempre na 1ª conta.
5. CSV/OFX lidos como UTF-8: arquivos de banco em Windows-1252 quebravam acentos e o reconhecimento de cabeçalho ("Histórico").
6. Sem arquivo de regras do Firebase no repositório; visão de grupo lia todos os espaços.

## Implementado
| Item | Arquivo |
|---|---|
| Leitor único: PDF (texto), CSV, OFX; 6 bancos; datas BR (dd/mm/aaaa, dd/mm, "02 JAN 2025", "5 de janeiro de 2025"); valores com vírgula, sinal, parênteses, D/C | `statement-importer.js` |
| Direção incerta marcada "Revisar" (nunca adivinhada); transferências internas (cofrinho etc.) desmarcadas | idem |
| Duplicados por **contagem** (dois cafés iguais no mesmo dia continuam válidos) | idem |
| Rejeições com motivo e linha; "0 importados" sempre explicado | idem |
| Prévia editável (descrição, categoria, tipo, conta), seleção, desfazer importação, exclusão em lote, histórico, painel de integrações | `statement-import-ui.js` |
| Decodificação UTF-8 → Windows-1252; limites de tamanho/linhas; sem `innerHTML` com dados do usuário | idem |
| Regras do Firebase (estritas e variante de grupo) | `database.rules*.json` |
| Correção de acentos, scripts, cache do service worker | `aplicar_patch.py` |

## Arquivos
Criados: `statement-importer.js`, `statement-import-ui.js`, `aplicar_patch.py`, `database.rules.json`,
`database.rules.grupo-leitura.json`, `.env.example`, `.gitignore.sugerido`, `tests/importer.test.js`,
`docs/{RELATORIO,SEGURANCA-FIREBASE,INTEGRACOES}.md`, `LEIA-ME-PRIMEIRO.md`.
Modificados pelo patch: `index.html` (1 correção + 2 tags), `sw.js` (cache v13 + 2 arquivos).
A remover: `statement-parser.js` (código morto).

## Testes realizados
- `node tests/importer.test.js`: **20 passaram, 0 falharam** (valores, datas, acentos, PDF dos 6 bancos, CSV, OFX, duplicados).
  Todos os dados são fictícios e anonimizados.
- Teste de integração da interface em jsdom (app simulado): prévia → bloqueio de tipo indefinido → importação → desfazer → exclusão em lote. OK.
- `aplicar_patch.py` aplicado duas vezes em cópia limpa do repo: idempotente; testes seguem passando.

## NÃO testado / limites (leia)
- Não foi testado em navegador real com Firebase, nem com **PDFs reais**. Os PDFs dos bancos mudam de layout; extratos reais podem
  exigir ajustes. Por isso a prévia e a marcação "Revisar" existem. Prefira OFX/CSV quando o banco oferecer.
- PDF escaneado depende do OCR (Tesseract) já existente no app.
- As regras do Firebase **não foram rodadas em emulador**; teste no Rules Playground antes de publicar.
- O formato exato das colunas de cada banco foi modelado a partir de padrões conhecidos, não de arquivos reais.

## Ainda não feito
- **Fase 2** (gráficos, comparativos, previsão, alertas, recorrentes inteligentes): ver prompt em `LEIA-ME-PRIMEIRO.md`.
- **Fase 3** (Open Finance, WhatsApp): só pesquisa e desenho; dependem de backend, credenciais e contratação.
- App Check, restrição da chave de API e validação das chaves de `settings` nas regras.

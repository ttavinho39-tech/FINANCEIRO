# Guri Finanças — Relatório de continuidade entre IAs
**Atualizado:** 17/12/2026  
**Repositório oficial:** https://github.com/ttavinho39-tech/FINANCEIRO  
**Dashboard:** https://ttavinho39-tech.github.io/FINANCEIRO/

## Objetivo
Este documento é o handoff do projeto para qualquer IA ou colaborador que venha a continuar o trabalho. Leia antes de modificar arquivos. Atualize este relatório após mudanças importantes para manter a continuidade entre assistentes.

## Produto
Dashboard financeira compartilhada para quatro integrantes: Vieira, Cauã, Dilo e Vareio. Interface HTML/CSS/JS estática, Firebase Authentication e Firebase Realtime Database. Prioridade: uso mobile, fácil entendimento, organização e recursos gratuitos.

## Direção visual aprovada
O usuário aprovou o redesign **futurista e simplificado**. Não voltar ao visual oficial/antigo por engano.
- Base escura: preto, grafite e cinza; aparência moderna/futurista, organizada, sem excesso de enfeites.
- Simplificar a hierarquia e deixar resumo, lançamento e movimentações fáceis de encontrar.
- Ferramentas secundárias podem ficar agrupadas/recolhidas, mas não apagar funcionalidades nem dados.
- Sem fotos e sem personalização de cores livre.
- Login neutro preto/cinza.
- Marca “US GURI FINANÇAS” centralizada/visível.

## Cores individuais obrigatórias
As cores pertencem ao perfil ativo e devem aparecer em acentos visuais, cabeçalho, tabs, saldo/hero, botões, foco e detalhes:
- Vieira: vermelho **#D32F2F**
- Cauã: azul **#2878C8**
- Dilo: verde **#16A34A**
- Vareio: roxo **#8B5CF6**
- Geral/comparativo: cinza neutro.
**Não aplicar roxo globalmente.** A cor Vareio só aparece quando Vareio está selecionado. Preservar o tema dinâmico em `applyTheme()` e as variáveis CSS `--accent`, `--red`, `--redtx`, `--accent-soft`, `--accent-bg`. Evitar `!important` em valores que bloqueiem o JS de trocar tema.

## Funcionalidades e contexto já existente
- Login e espaços pessoais dos quatro integrantes, sincronizados pelo Firebase.
- Dashboard/resumo mensal, saldo, entradas e gastos, histórico de movimentações, comparativo Geral, gráficos/ranking.
- Importador de extratos PDF textual, CSV e OFX com parser/heurísticas para Inter, Mercado Pago, PicPay, Itaú, Bradesco e Nubank; revisão/preview, detecção de duplicatas e exclusão/undo em lote conforme implementação atual.
- Notificações locais dentro do app aberto, toast/central/histórico e browser notification se concedida. Não há push confiável quando o app está fechado.
- PWA instalável (não é APK nativo).
- Assistente IA com Gemini Flash e chave pessoal de AI Studio configurada no navegador/sessionStorage; contexto financeiro opcional e desligado por padrão. A chave não deve ser publicada no GitHub. Arquitetura atual é protótipo para uso/testes, não backend público seguro.
- Assistente não deve modificar gastos sem ação explícita do usuário.

## Restrições críticas
1. Trabalhar exclusivamente no repo `ttavinho39-tech/FINANCEIRO`.
2. Não alterar regras/permissões Firebase, autenticação, estrutura de dados ou credenciais sem autorização explícita.
3. Não ativar faturamento/Blaze nem serviços pagos. Usuário quer soluções gratuitas e sem cobrança surpresa.
4. Não publicar API keys, tokens, dados bancários ou informações pessoais no código/relatório.
5. Não remover funcionalidades, transações ou dados para simplificar visual.
6. Não dizer que houve teste visual/browser ou deploy live sem realmente confirmar.
7. Preferir mudanças pequenas, revisáveis em PR; informar exatamente o que mudou e o que não foi testado.

## Estado e histórico de redesign
- PR #3: redesign simplificado/escuro, preservou funcionalidades e agrupou ferramentas avançadas.
- PR #4: corrigiu CSS que bloqueava as cores individuais via `applyTheme()`.
- PR #5: atualização de cache PWA.
- PR #6: foi um retorno indevido ao estilo anterior após o usuário pedir usar a versão pré-futurista como base; usuário esclareceu que queria **manter o futurista simplificado e recuperar as cores individuais**, não abandonar o futurismo.
- Mudança atual proposta: reaplicar no `index.html` o layout futurista responsivo, com cores dinâmicas ligadas às variáveis CSS, login neutro e layout de duas colunas no desktop/uma no mobile. Ver PR correspondente e testar visualmente antes de declarar concluído.

## Como colaborar com outras IAs
- Começar lendo este arquivo e verificando o estado real da branch `main` (o relatório é contexto, não substitui a inspeção do código).
- Ao pedir mudanças, informar arquivo, objetivo, requisitos preservados, testes executados e limitações.
- Após concluir, atualizar este relatório com decisões, commits/PRs, estado dos testes e próximos pontos pendentes.
- Nunca assumir que uma IA anterior realmente publicou/deployou ou testou algo só porque o relatório diz que foi planejado; verificar GitHub e site.

## Próximo teste recomendado
Abrir dashboard em mobile e desktop e alternar Vieira/Cauã/Dilo/Vareio; conferir se cada perfil colore seus próprios acentos e se o tema não fica preso ao roxo. Verificar PWA/cache após deploy Pages. Testes visuais ainda precisam ser feitos.


## Atualização 17/12/2026 — simplificação intuitiva
- Ajuste adicional de espaçamento, tamanhos, navegação, tabs e cartões para reduzir ruído visual e facilitar uso mobile.
- Prioridade visual: mês, seleção de integrante, saldo/resumo, lançamento e histórico; ferramentas extras seguem agrupadas.
- Tema futurista preto/grafite preservado; cores individuais continuam controladas por `applyTheme()` e `--accent` (Vieira vermelho, Cauã azul, Dilo verde, Vareio roxo). Login neutro.
- Alteração em CSS no fim do `index.html`, sem mudanças em dados, lógica ou Firebase.
- PR #8: ajuste de usabilidade visual; teste visual e deploy live ainda devem ser confirmados.

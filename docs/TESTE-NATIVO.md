# Teste nativo no celular — Guri Finanças

## O que está pronto nesta branch
- Dashboard instalável como PWA pela tela inicial do celular.
- Manifest com o nome Guri Finanças.
- Service worker atualizado e preparado para exibir notificações do sistema.
- Central local de notificações, contador, histórico, marcar como lidas e limpar.
- Observação de novos lançamentos dos outros integrantes enquanto a dashboard está aberta.
- Sem Firebase Cloud Messaging, Cloud Functions, plano Blaze ou faturamento.

## Preparação
1. Publique esta branch em um endereço HTTPS de teste (GitHub Pages ou hospedagem equivalente). Não altere as regras do Realtime Database para este teste.
2. Use dois celulares ou dois navegadores separados, cada um com um login diferente (por exemplo, Vieira e Vareio).
3. No Android, abra o endereço no Chrome. No iPhone, abra no Safari.
4. Instale o app: Android — menu ⋮ → Instalar app / Adicionar à tela inicial; iPhone — Compartilhar → Adicionar à Tela de Início.
5. Abra o Guri Finanças instalado, entre na conta e abra Avisos.
6. Toque em “Ativar avisos do celular” e permita notificações quando o navegador pedir.

## Teste de ponta a ponta
1. Deixe a dashboard aberta e autenticada no aparelho do Vieira.
2. No outro aparelho, entre como Vareio e adicione um gasto fictício com descrição identificável, por exemplo “TESTE AVISO”.
3. Confira no aparelho do Vieira:
   - aviso dentro da dashboard;
   - contador de não lidas;
   - registro na central;
   - notificação do sistema, se o navegador/sistema operacional permitir.
4. Toque em “Ver lançamento” e confira se abre a área do Vareio e destaca o item.
5. Marque como lida, limpe o histórico e confira se a central atualiza.
6. Repita com outros pares de usuários e teste uma entrada, além de um gasto.
7. Remova os lançamentos fictícios depois do teste.

## Limitações importantes
- É um teste de PWA/web app instalado, não um aplicativo nativo publicado na Play Store ou App Store.
- Os avisos são locais e dependem da dashboard estar aberta, conectada e autenticada. O sistema pode suspender abas em segundo plano; não há garantia de aviso se o navegador encerrar/suspender a página.
- Não há entrega de notificações com o app fechado. Isso exigiria backend/push, que foi expressamente deixado de fora para evitar cobrança.
- O histórico fica no armazenamento local daquele navegador/aparelho; não sincroniza entre celulares.
- A leitura de `spaces/{pessoa}/tx` continua dependendo das regras atuais do Realtime Database. Se aparecer erro de permissão no console ou nenhum aviso chegar, revisar as regras e o acesso em grupo antes de publicar. Não aplicar as regras propostas automaticamente.
- Notificações do sistema variam conforme navegador, versão do Android/iOS, modo de instalação e permissões. A central e o aviso dentro da tela são os primeiros itens a validar.

## Critério para considerar aprovado
- Os quatro logins continuam funcionando.
- Cada pessoa consegue criar e apagar somente os próprios lançamentos.
- O usuário que está com a dashboard aberta recebe o aviso de um lançamento novo de outro integrante.
- O aviso abre a pessoa e o lançamento corretos.
- Nenhum dado real é usado no teste; nenhuma regra do Firebase é alterada.

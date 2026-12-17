# Notificações da Guri Finanças

## Alternativa gratuita implementada nesta branch
A dashboard agora possui uma central de notificações locais e observa os lançamentos novos dos outros integrantes no Realtime Database enquanto o usuário está autenticado e com a página aberta.

- Detecta novos lançamentos nos espaços dos outros integrantes; não notifica alterações antigas no primeiro carregamento.
- Mantém até 60 avisos no histórico local do navegador.
- Permite abrir o lançamento na área da pessoa que o registrou e destacá-lo.
- Permite marcar avisos como lidos, limpar o histórico e, opcionalmente, ativar alertas do sistema operacional.
- Os alertas do sistema usam a permissão de notificações do navegador e o Service Worker; a permissão só é solicitada quando o usuário toca em “Ativar avisos do celular”.
- O histórico e a preferência de alertas ficam no armazenamento local do aparelho, separados pelo UID autenticado. Não são enviados ao Firebase nem sincronizados entre dispositivos.

## Limitações importantes
- O aviso depende de a dashboard estar aberta e conectada ao Firebase em cada aparelho que deve receber os avisos. Pode funcionar com a aba em segundo plano se o navegador mantiver a página ativa, mas o sistema pode suspender abas e interromper a observação.
- **Não é push real:** se a dashboard estiver fechada, o navegador encerrado, o aparelho sem conexão ou a página suspensa, nenhum aviso novo será recebido. Não há backend que detecte eventos com os clientes offline.
- A central é local a cada navegador/aparelho; não é um feed compartilhado entre dispositivos.
- Nesta fase, são avisos de novos lançamentos. Edição, exclusão e reações compartilhadas não estão implementadas.
- O app já consulta os espaços dos integrantes para a visão Geral; as notificações usam leitura em tempo real desses mesmos espaços. Se as regras atuais do Realtime Database não permitirem essa leitura, os avisos podem não funcionar. Nenhuma regra foi alterada nesta branch.

## Como usar
1. Entre na Guri Finanças.
2. Abra **Avisos** no cabeçalho.
3. Opcional: toque em **Ativar avisos do celular** e aceite a permissão do navegador.
4. Mantenha a dashboard aberta e conectada. Quando outra pessoa adicionar um lançamento, ele aparece na central; se os alertas estiverem ativados, aparece também um aviso do aparelho.
5. Toque em **Ver lançamento** para abrir a área do integrante e destacar o registro.

## Push real no futuro
O Firebase Cloud Messaging (FCM) não cobra pelo envio, mas a entrega com a aplicação fechada precisa de um serviço confiável no servidor para observar mudanças e enviar mensagens. Cloud Functions exige o plano Blaze e faturamento vinculado. Como o usuário não autorizou faturamento, essa arquitetura não foi habilitada nem será ativada nesta fase.

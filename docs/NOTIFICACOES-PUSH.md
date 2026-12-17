# Notificações da Guri Finanças — proposta

## O comportamento desejado
Quando uma pessoa registra um gasto, as outras pessoas que aceitaram receber avisos podem receber uma notificação no celular, por exemplo: “Vareio adicionou um gasto · R$ 85,00 · Alimentação”. Ao tocar, o app abre o lançamento. Na tela do app, a pessoa pode reagir (👍, ❤️ etc.).

## Arquitetura segura
1. Cada pessoa ativa notificações por um botão dentro do app; o navegador pede permissão somente após esse toque.
2. O navegador registra a assinatura push e a associa ao UID autenticado. Tokens/assinaturas nunca ficam públicos nem são enviados para o cliente de outra pessoa.
3. Um backend confiável detecta novos lançamentos em `spaces/{pessoa}/tx` e envia FCM apenas aos outros membros que optaram por receber.
4. O Service Worker mostra o aviso e trata o clique, abrindo o app no lançamento correto.
5. As reações são gravadas no Realtime Database com UID e lançamento, obedecendo regras que ainda precisam ser desenhadas e testadas.

## Custo e plano Firebase
- O Firebase Cloud Messaging (FCM) é um produto sem custo.
- O Firebase Cloud Functions, que seria o caminho natural para detectar lançamentos no Realtime Database e enviar FCM com credenciais seguras, exige o plano Blaze e uma conta de faturamento vinculada. Há cotas gratuitas para uso baixo, mas o Blaze é pagamento por uso; não posso prometer custo zero nem habilitar faturamento sem autorização.
- Não coloque credenciais de servidor, service account ou chave privada no `index.html`, no GitHub ou no navegador.
- Sem backend, podemos fazer uma central de notificações dentro do app e avisos locais enquanto o app estiver aberto; isso não é push confiável com o app fechado.

## Compatibilidade de celular
- Android: Chrome e navegadores compatíveis com Web Push, com a dashboard instalada ou aberta e permissão concedida.
- iPhone: Web Push para web apps adicionadas à Tela de Início no iOS/iPadOS 16.4 ou posterior; o usuário precisa adicionar a Guri Finanças à Tela de Início e aceitar as notificações.
- Em todos os casos, a dashboard precisa estar em HTTPS, e o usuário pode desativar os avisos nas configurações do aparelho.

## Próximas etapas técnicas
1. Confirmar se o projeto Firebase está no Spark ou Blaze e se você aceita vincular faturamento para usar Cloud Functions (mesmo com baixo uso, é necessário o Blaze).
2. Gerar a chave pública VAPID em Firebase Console → Configurações do projeto → Cloud Messaging → Configuração da Web.
3. Preparar o Service Worker de mensagens, a tela de preferências e o registro de dispositivos por UID.
4. Implementar função server-side com validação de autoria, exclusão de tokens inválidos, limite anti-spam e envio aos outros membros.
5. Criar regras para tokens, preferências e reações; testar no Emulator Suite/Rules Playground sem afetar as regras atuais.
6. Testar com duas contas e dois celulares: criar gasto, receber aviso com app em segundo plano, abrir o lançamento e reagir.

**Status:** documentação e arquitetura apenas. Nenhum token, credencial, função de envio ou regra foi publicada.

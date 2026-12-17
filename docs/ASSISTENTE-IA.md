# Assistente IA do Guri Finanças

## O que foi adicionado
- Botão flutuante **Assistente IA** e conversa em painel responsivo, adaptado ao celular e desktop.
- Histórico local por usuário e por navegador (não sincronizado entre aparelhos).
- Conversa geral e opção desmarcada por padrão para incluir um resumo do espaço financeiro do próprio usuário.
- Chave pessoal do Gemini guardada somente em `sessionStorage`; não é enviada ao Firebase e é descartada ao encerrar a sessão do navegador.
- Modelo atual: `gemini-3.5-flash-lite` (substitui o antigo `gemini-2.5-flash`, descontinuado em 01/12/2026).

## Ativação
1. Abra a dashboard e entre com seu usuário.
2. Abra **Assistente IA** > **Configurar**.
3. Crie uma chave no Google AI Studio: https://aistudio.google.com/app/apikey
4. Cole a chave e selecione **Usar nesta sessão**.
5. Envie uma mensagem.

## Custos e limites
A integração não ativa faturamento nem usa o projeto Firebase para cobrar. O Gemini pode oferecer cota gratuita, mas há limites, disponibilidade, políticas e condições que podem mudar. Não existe garantia de uso ilimitado ou de gratuidade permanente. Se a cota acabar, o assistente informa o erro; não há fallback pago automático.

## Privacidade e segurança
- A chave é individual e fica apenas na sessão do navegador. Não coloque chaves no código, GitHub ou Firebase.
- A chamada ao Gemini é feita diretamente pelo navegador. Isso é adequado para teste pessoal, mas não é o desenho recomendado para um serviço público: a chave pode ser vista por quem controla o navegador e pode ser exposta em ferramentas de desenvolvedor. Restrinja/monitore a chave no Google AI Studio e revogue-a se houver suspeita de exposição.
- As mensagens enviadas são processadas pelo Google Gemini.
- A opção **Incluir meus dados financeiros nesta conversa** vem desligada. Quando ativada, o navegador lê apenas `spaces/{seu usuário}` e envia ao Gemini um resumo do mês atual. Não envia extratos completos, senhas ou dados dos outros integrantes.
- O histórico da conversa é guardado no armazenamento local do navegador, não no Firebase; limpar os dados do navegador remove esse histórico.
- Não foram alteradas regras, permissões, autenticação ou faturamento do Firebase.

## Limitações da primeira versão
- A IA não consegue criar, editar ou apagar lançamentos.
- O resumo financeiro é limitado ao espaço do usuário autenticado e ao mês atual.
- O histórico não acompanha o usuário em outro aparelho.
- O chat depende de conexão com a internet e de uma chave Gemini válida com cota disponível.

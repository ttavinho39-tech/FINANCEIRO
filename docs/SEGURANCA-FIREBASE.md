# Segurança do Firebase — Guri Finanças

## Estado confirmado no código
- O app usa Firebase Realtime Database (firebase.database() e db.ref("spaces/<pessoa>")) com Firebase Authentication.
- A estrutura principal é userProfiles/<uid> e spaces/<pessoa>.
- A visualização de grupo consulta os espaços das pessoas; por isso, as regras atuais precisam ser entendidas antes de restringir leituras.

## Regras de segurança do ZIP
As duas propostas de regras do ZIP **não foram copiadas para esta branch nem aplicadas**. Elas não foram testadas no Firebase Emulator Suite ou no Rules Playground. Não use regras do ZIP diretamente no console.

Antes de preparar regras novas, é necessário:
1. Exportar o Realtime Database e guardar o backup fora do repositório.
2. Copiar as regras atuais do console para um local seguro.
3. Confirmar como os quatro usuários são vinculados aos perfis e se a aba Geral deve continuar mostrando os dados de todos.
4. Desenhar regras compatíveis com a estrutura real dos dados e testar leitura/gravação de cada pessoa no Rules Playground ou no Emulator Suite.
5. Só depois de validar todos os cenários, publicar e testar os quatro logins reais.

## Pontos que exigem validação
- Restringir a leitura a cada pessoa pode quebrar a aba Geral e a visualização dos espaços dos amigos.
- As regras precisam permitir que o app grave os dados existentes em accounts, tx, settings, imports e demais campos usados. Validar somente uma parte da estrutura pode impedir salvamentos legítimos.
- O vínculo uid → pessoa deve ser provisionado com segurança; não se deve permitir que um usuário escolha ou altere livremente a própria identidade.
- Regras de validação não substituem backup nem testes com dados reais anonimizados.

## Outras proteções recomendadas
- Restrinja a chave web do Firebase por referenciadores HTTP no Google Cloud Console, sem tratar a chave pública como segredo. A proteção real dos dados depende das regras do banco.
- Revise os métodos habilitados no Firebase Authentication e os domínios autorizados.
- Avalie App Check em modo de monitoramento antes de impor.
- Nunca commite exports, .env, chaves de service account ou extratos reais.

## Backup e privacidade
- Use o backup JSON do app e o Export JSON do console. Guarde ambos fora do GitHub.
- Exporte somente os dados necessários e trate extratos e dados financeiros como confidenciais.
- Não apague nós de usuários nem altere regras sem um plano de recuperação testado.

# Ativação do novo leitor financeiro

A página principal foi substituída por um leitor de extratos PDF com Firebase Authentication e Cloud Firestore.

## Obrigatório no Firebase Console
1. Abra o projeto `dashboard-financeira-2cb13`.
2. Entre em **Firestore Database** e crie o banco de dados, caso ainda não exista.
3. Abra **Rules**, cole o conteúdo de `firestore.rules` deste repositório e publique.
4. Confirme que o provedor de login por e-mail/senha está habilitado em Authentication.

## Como funciona
- PDF.js extrai texto no navegador e organiza os itens por coordenadas Y (linhas) e X (colunas).
- As transações identificadas são gravadas na coleção `transacoes_bancarias` com UID do usuário.
- `writeBatch` grava em lotes de até 450 documentos.
- `onSnapshot` atualiza a tabela em tempo real.
- IDs determinísticos SHA-256 evitam reimportação duplicada do mesmo usuário, data, descrição e valor.
- A exclusão é sincronizada pelo Firestore.

## Atenção
O site não migra automaticamente os dados antigos do Realtime Database. A nova aplicação usa Firestore e começa com a coleção nova. Os dados antigos continuam no Realtime Database, sem serem apagados. O parser genérico pode precisar de ajuste para formatos bancários que não sigam data, descrição e valor na mesma linha. PDFs digitalizados sem texto selecionável não são importados nesta versão.

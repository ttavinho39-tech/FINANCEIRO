# Integração da dashboard com Excel

A dashboard aceita arquivos Excel `.xlsx` diretamente no mesmo botão de importação de extratos. O arquivo é lido no navegador; as células da primeira aba não vazia são convertidas para o formato tabular e encaminhadas ao importador existente. O conteúdo não é enviado ao Excel, a um servidor externo ou ao Firebase durante a leitura.

## Fluxo recomendado

1. No banco, baixe o extrato em OFX, CSV ou Excel, quando disponível.
2. Se precisar organizar o arquivo no Excel, abra-o e use **Dados > De Texto/CSV** para importar arquivos delimitados.
3. No Power Query, promova a primeira linha como cabeçalho e mantenha as colunas de data, descrição e valor. Se o banco separar crédito e débito, mantenha essas colunas.
4. Use nomes de coluna simples: `Data`, `Descrição`, `Valor`; ou `Data`, `Descrição`, `Crédito`, `Débito`. Uma coluna `Tipo` ou `Status` também pode ser mantida.
5. Garanta que datas sejam datas reais e valores sejam números (saídas negativas quando usar uma única coluna Valor; entradas positivas).
6. Salve como **Pasta de Trabalho do Excel (.xlsx)** e importe esse arquivo na dashboard.

## Regras importantes

- A dashboard continua usando o importador e o modelo de lançamentos existentes; Excel não substitui o Firebase nem armazena os dados da dashboard.
- O leitor XLSX usa a primeira aba com conteúdo. Se houver várias abas de movimentações, coloque a aba correta primeiro ou exporte apenas a tabela desejada.
- Colunas de saldo não devem ser usadas como coluna Valor.
- Lançamentos pendentes, cancelados ou rejeitados continuam sujeitos aos filtros do importador.
- A prévia, detecção de possíveis duplicados e gravação no espaço pessoal continuam no fluxo atual.
- O leitor da biblioteca XLSX é carregado por CDN; a importação de planilhas exige conexão com a internet.
- Limite atual de arquivo XLS/XLSX: 10 MB.

## Compatibilidade

O importador procura cabeçalhos equivalentes a Data/Date, Descrição/Description/Histórico, Valor/Amount/Value, Crédito/Credit/Entrada e Débito/Debit/Saída. Planilhas com layouts incomuns podem precisar de uma etapa de padronização no Power Query.

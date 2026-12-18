# Integração do Financial Planner — US GURI

## Prioridade atual: importação confiável de extratos

O escopo desta etapa foi reduzido. **Não implementar XLS/XLSX agora.** O objetivo é fazer CSV e OFX importarem lançamentos reais corretamente, sem perder transações e sem criar duplicidades.

Critérios obrigatórios para considerar a importação funcional:

1. Ler CSVs bancários com separador vírgula ou ponto e vírgula, cabeçalhos em português e variações comuns de exportação.
2. Interpretar corretamente datas brasileiras (DD/MM/AAAA) e valores com vírgula decimal e ponto de milhar, sem confundir débito e crédito.
3. Reconhecer colunas de valor único ou colunas separadas de débito/crédito; manter o sinal correto de despesas e receitas.
4. Ler OFX de bancos/cartões, inclusive formatos SGML e XML suportados pelo parser.
5. Mostrar prévia com contagem de lançamentos válidos, inválidos e duplicados, explicando erros por linha.
6. Detectar duplicados de forma idempotente ao reimportar o mesmo extrato, sem descartar duas compras legítimas iguais feitas no mesmo dia.
7. Importar automaticamente todas as linhas válidas após a prévia; não exigir confirmação manual individual de cada gasto.
8. Testar com arquivos sintéticos que reproduzam formatos reais de bancos brasileiros e com reimportação do mesmo arquivo.
9. Não transformar o sistema em leitor de PDF. PDF fica fora desta etapa.

## Estado da integração

O repositório upstream foi ligado como submódulo Git em `financial-planner/`, fixado no commit `55ed9fe9f9fc92dfa299159f78933a71ea610b53`. O código original da dashboard US GURI permanece intacto nesta branch.

Upstream: https://github.com/dflippojr/financial-planner

O upstream já contém parser CSV/OFX, prévia, mapeamento de colunas, fingerprint por conta/data/valor/descrição e testes de deduplicação. Isso é uma base de implementação, não prova de que os extratos específicos do usuário já funcionam. O importador também possui limites e validações de moeda que precisam ser adaptados.

## Requisitos antes de produção

1. **BRL:** o upstream atualmente força `Account.currency = USD` com uma constraint de banco. Adaptar modelo, migrations, validações, importadores, cálculos, relatórios e testes para BRL.
2. **Quatro participantes:** usar Household/Membership e contas compartilhadas com escopo household; testar acesso dos quatro membros e totais consolidados.
3. **Importação:** priorizar CSV e OFX conforme os critérios acima. XLS/XLSX não faz parte do escopo atual.
4. **Deploy:** aplicação Django + PostgreSQL + Docker Compose; GitHub Pages não hospeda o backend. Requer host com Docker, volume persistente, HTTPS, backups e variáveis secretas.
5. **Visual:** integrar identidade US GURI sem quebrar os fluxos de importação.

## Segurança e dados

- Não inserir extratos reais, senhas, tokens, chaves ou arquivos .env no Git.
- Usar dados sintéticos para testes automatizados.
- Não apontar produção para a base antiga até concluir migração e validar backup/restauração.
- Não publicar como pronto enquanto testes de BRL, CSV/OFX, login e persistência não passarem.

## Próxima sequência técnica

1. Adaptar BRL no domínio financeiro.
2. Executar e corrigir os testes existentes de CSV/OFX.
3. Criar testes de importação com formatos brasileiros variados (vírgula decimal, separador ;, datas DD/MM/AAAA, débito/crédito).
4. Validar reimportação e deduplicação.
5. Testar household com quatro membros.
6. Integrar o tema US GURI e preparar deploy.

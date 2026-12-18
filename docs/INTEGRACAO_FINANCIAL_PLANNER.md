# Adoção do Stoic Budget — US GURI

## Decisão

O Stoic Budget passa a ser a base escolhida para a importação e gestão financeira. O Financial Planner foi descartado para esta integração. O projeto original US GURI continua preservado na branch e na produção.

- Repositório upstream: https://github.com/stoic-budget/stoic-budget
- Código incluído como submódulo em `stoic-budget/`
- Commit upstream fixado: `28782ec6271f247f84e73d3139c8789eff807c96`
- Licença upstream declarada: MIT

## O que já existe no Stoic

- Importação de CSV e OFX/QFX, além de outros formatos.
- Detecção de arquivo repetido por hash e identificação de linhas duplicadas entre extratos sobrepostos.
- Pré-configurações CSV para bancos suportados e leitor genérico para outros CSV.
- Workspaces com convites e papéis para uso individual, doméstico ou em equipe.
- Aplicação full-stack com frontend, backend, PostgreSQL e Redis; não é um site estático que possa ser publicado diretamente no GitHub Pages.

## Atenção ao Brasil

A lista upstream consultada apresenta parser PDF nativo para Banco do Brasil, mas não lista presets CSV brasileiros específicos. Para outros bancos, o caminho inicial é importar CSV genérico ou OFX. Precisamos validar o arquivo real do banco utilizado antes de afirmar compatibilidade.

## Escopo imediato

1. Substituir o importador próprio US GURI pelo fluxo de importação do Stoic, sem alterar a dashboard publicada até a validação.
2. Executar localmente a stack oficial do Stoic com Docker Compose e suas dependências.
3. Testar CSV e OFX brasileiros: datas DD/MM/AAAA, valores com vírgula decimal, separador ponto e vírgula, descrições, débito/crédito e moeda BRL.
4. Confirmar que a reimportação do mesmo arquivo não duplica lançamentos e que linhas iguais legítimas não são descartadas incorretamente.
5. Validar workspace com quatro participantes e totais compartilhados.
6. Só então preparar hospedagem persistente com HTTPS e backups.

## Limites e segurança

- O submódulo apenas referencia o código upstream; ele não instala nem publica o aplicativo.
- Não enviar extratos reais, credenciais, tokens ou arquivos .env ao Git.
- Não apontar a produção para o novo sistema antes de testar importação, login, permissões e persistência.
- A dashboard atual permanece intacta até a migração ser aprovada.

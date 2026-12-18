# Integração combinada: Stoic Budget + Financial Planner — US GURI

## Decisão

Usar os dois projetos como bases complementares, sem substituir nem publicar automaticamente a dashboard US GURI atual.

- **Stoic Budget**: principal candidato para aproveitar o mecanismo de importação de extratos (CSV/OFX e formatos adicionais), identificação de arquivos repetidos e tratamento de transações.
  - Repositório: https://github.com/stoic-budget/stoic-budget
  - Submódulo: `stoic-budget/`
  - Commit fixado: `28782ec6271f247f84e73d3139c8789eff807c96`
- **Financial Planner**: candidato para aproveitar funcionalidades de gestão financeira, contas, categorias, orçamento e estrutura de household/membros.
  - Repositório: https://github.com/dflippojr/financial-planner
  - Submódulo: `financial-planner/`
  - Commit fixado: `55ed9fe9f9fc92dfa299159f78933a71ea610b53`

Os dois são projetos completos e independentes. Não se deve executar duas aplicações completas como se fossem um único produto sem antes definir uma integração entre serviços, autenticação e modelo de dados. A estratégia é avaliar e reutilizar os componentes mais adequados de cada um, evitando duplicar funcionalidades.

## Requisitos do US GURI

- Quatro participantes, com visibilidade compartilhada conforme solicitado.
- Dashboard consolidada com totais por participante e total geral.
- Importação funcional de CSV e OFX de bancos brasileiros.
- Valores em BRL, datas brasileiras e separadores decimais locais.
- Detecção confiável de duplicidade sem exigir confirmação manual de cada lançamento.
- Manter a dashboard atual intacta até a nova solução passar pelos testes.

## Validação necessária

1. Executar os dois projetos em ambiente de desenvolvimento isolado e estudar suas APIs, modelos de dados, autenticação e licenças.
2. Testar o Stoic com CSV e OFX brasileiros, incluindo arquivos de bancos diferentes e extratos sobrepostos.
3. Avaliar se o Financial Planner pode fornecer o núcleo de contas/orçamentos/household sem impor restrições incompatíveis com BRL.
4. Definir um contrato de integração: qual serviço recebe e normaliza transações, qual persiste os dados e como a dashboard consome os resultados.
5. Testar usuários, permissões, duplicidade, valores, datas e persistência antes de produção.

## Limitações conhecidas

- O Stoic tem importação CSV/OFX, mas a compatibilidade de cada layout bancário brasileiro precisa ser testada. Presets específicos do Brasil não estão confirmados para todos os bancos.
- O Financial Planner tem restrição de moeda USD no modelo de contas, exigindo adaptação real para BRL; trocar apenas o símbolo não basta.
- Ambos são aplicações full-stack e não podem ser publicados diretamente como um site estático no GitHub Pages.
- Os submódulos apenas fixam referências aos repositórios upstream; não significam que os aplicativos foram instalados, integrados ou testados.
- Hospedagem deve ter armazenamento persistente, HTTPS, backups e gestão segura de segredos.
- Não enviar extratos reais ou credenciais para commits, issues ou arquivos públicos.

## Estado

Esta é uma etapa de preparação. A dashboard de produção permanece inalterada. Nenhuma integração funcional entre os dois projetos está declarada como concluída.

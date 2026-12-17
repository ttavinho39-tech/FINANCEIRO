# US GURI FINANÇAS — atualização v24 no GitHub

Atualização publicada diretamente na branch main do repositório FINANCEIRO.

## Alterações nesta publicação
- Service worker atualizado para cache v24.
- App shell inclui CSS, painel, importador e fontes locais já existentes.
- Removida do cache a referência ao guri-assistant.js, que não existe na árvore atual.
- Manifest PWA alinhado à marca US GURI FINANÇAS.
- Mantida a estrutura Firebase existente; nenhuma regra, autenticação ou banco foi alterado.

## Limites
Esta publicação atualiza o service worker e o manifest. O HTML principal e os módulos do ZIP v24 não foram substituídos integralmente nesta operação. Ainda é necessário testar no site publicado login, gravação Firebase, importação de extratos reais e atualização PWA no Android.
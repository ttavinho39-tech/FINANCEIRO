# Integrações externas — pesquisa (Fase 3)

> Nada disto está implementado. O painel "Integrações" do app mostra **NÃO CONFIGURADO** de propósito.
> Preços mudam: confirme sempre na página oficial antes de contratar. As fontes estão ao final.

## 1. Open Finance (sincronização bancária automática)

| Opção | Custo informado | Requisitos | Observações |
|---|---|---|---|
| **Meu Pluggy** (uso pessoal) | Gratuito, segundo o projeto da comunidade; **sem uso comercial**, com **limite de conexões** (valor não confirmado) | Cada pessoa cria conta em meu.pluggy.ai e conecta os bancos; o desenvolvedor cria app no dashboard da Pluggy | A conexão é só leitura e se atualiza diariamente. Melhor caminho para **testar com a sua conta** |
| **Pluggy (plano comercial)** | ~R$ 2.500/mês (relato em fórum, não oficial) | Contrato comercial | Confirmar com a Pluggy |
| **Belvo** | ~R$ 6.000/mês (relato em fórum) | Contrato comercial | Confirmar com a Belvo |
| **Tecnospeed** | ~R$ 1.500 de entrada + R$ 540/mês (relato em fórum) | Contrato comercial | Confirmar |
| Ligar direto ao Open Finance Brasil | — | Só instituições reguladas participam; empresas comuns entram via transmissora/receptora | **Inviável** para o app |

- **Consentimento:** o usuário autoriza no próprio banco pelo provedor; o Meu Pluggy permite acompanhar e **revogar** consentimentos.
  Renovação/validade variam por banco; confirme na documentação do provedor.
- **Segurança (obrigatório):** nunca guardar senha bancária; credenciais do provedor **só no backend** (ex.: Cloud Functions,
  que normalmente exigem o plano Blaze do Firebase — verifique o preço atual); o frontend só recebe as transações já normalizadas.
- **Alternativa mais barata viável:** continuar com **importação de OFX/CSV** (gratuita, já implementada).
- **Status obrigatório na UI:** `real`, `sandbox`, `simulado`, `indisponível`.

## 2. WhatsApp (registrar gastos por mensagem)

API oficial: **WhatsApp Business Platform (Cloud API)**, da Meta.

| Item | Situação encontrada |
|---|---|
| Mensagens recebidas | Gratuitas |
| Respostas livres (não template) dentro da janela de 24 h | **Desde 1/out/2026:** 1.000 grátis por mês por número comercial; depois, cobradas pela tarifa "utility" do país do destinatário |
| Templates utility | **Cobrados** desde 1/out/2026, inclusive dentro da janela de 24 h |
| Tarifa Brasil | Exemplo de blog: ~US$ 0,0068 por mensagem utility (confirmar na tabela oficial da Meta; a Meta anunciou cobrança em BRL, data pendente) |
| Custo esperado para 4 pessoas | Provavelmente ≈ 0 se ficar abaixo de 1.000 respostas/mês por número, **mais** hospedagem do webhook. **Não é ilimitado.** |
| Requisitos | Conta Meta Business, número de telefone para a API, backend HTTPS para o webhook, aprovação de templates. **Requisitos de número dedicado e verificação não foram confirmados nesta pesquisa** |

**Desenho seguro (quando for implementar):**
1. Vincular telefone: o usuário logado gera um código único e curto no app; envia do WhatsApp; o backend grava `hash(telefone) → uid`.
2. Validar a assinatura `X-Hub-Signature-256` do webhook com o app secret; ignorar números não vinculados.
3. Interpretar "Gastei 25,90 no almoço" com regras (grátis e privado) e perguntar quando faltar dado; confirmar valores ambíguos antes de salvar.
4. Consultar saldo/resumo só para números vinculados, e oferecer "desconectar" (apaga o vínculo).
5. Modo de teste **rotulado "SIMULADO"**, sem fingir conexão.

## Fontes consultadas
- Meta, preços da WhatsApp Business Platform: https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing/
- Resumos de provedores sobre a mudança de out/2026: Twilio (support.twilio.com, artigo 53100480177819), Kommo, Bird, SleekFlow, EngageLab
- Meu Pluggy: https://github.com/pluggyai/meu-pluggy
- Relatos de preço e limites (fórum, não oficiais): TabNews — "estou desenvolvendo um app de finanças pessoais..."

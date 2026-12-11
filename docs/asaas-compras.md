# Carrinho da área do parceiro

## Assinatura para clientes de fora do Brasil

O checkout oferece PayPal em USD. O cartão internacional pelo Asaas pode ser oferecido como alternativa em BRL depois que a conta receber a habilitação de **pagadores estrangeiros** do Asaas. Confirme a liberação com o suporte do Asaas, valide uma cobrança de cartão no ambiente correspondente e só então defina `ASAAS_FOREIGN_CARD_ENABLED=true` na hospedagem. Enquanto a variável estiver ausente ou falsa, a opção não aparece e a API recusa a tentativa.

O site cria o cliente com `foreignCustomer: true`, sem CPF/CNPJ brasileiro, e uma cobrança avulsa de R$ 49,90 com checkout hospedado no Asaas. A assinatura é liberada por 12 meses apenas após confirmação do pagamento pelo Asaas. Se houver pedido PayPal pendente, o site consulta seu estado antes de permitir a troca e mantém qualquer cobrança posterior desse pedido em revisão para evitar ativação duplicada. O Asaas processa cobranças internacionais em BRL; a conversão para a moeda do cartão depende da instituição do comprador.

Referências: [pagamentos internacionais](https://central.ajuda.asaas.com/hc/pt-br/articles/31972902909851-Como-receber-pagamentos-internacionais), [pagador estrangeiro pela API](https://central.ajuda.asaas.com/hc/pt-br/articles/58811811045147-Como-cadastrar-pagadores-estrangeiros-via-API), [criar cliente](https://docs.asaas.com/reference/criar-novo-cliente).

O parceiro entra em `/pt/clube#compras`, adiciona peças ou a coleção e conclui o pagamento dentro do site pela API Asaas. O Pix exibe QR Code e Copia e Cola; o boleto exibe a linha digitável; o cartão é preenchido no checkout hospedado do Asaas. Pix, boleto e cartão usam cobranças avulsas; não existe recorrência nem armazenamento de números de cartão no site. Os preços são calculados pelo servidor, em centavos. Quando a coleção está no carrinho, suas peças avulsas são removidas do total. Os preços de cada peça e coleção podem ser alterados pelo administrador; pedidos já criados conservam seus valores.

## Preparar o Folclore Brasileiro Parte 1

Os arquivos definitivos serão enviados pelo criador depois desta implementação. Não foi escolhido nenhum pacote local nem alterado o catálogo online.

1. Em **Admin → Obras**, cadastre ou edite Saci, Curupira, Boitatá, Cuca e Mula sem Cabeça na coleção correta.
2. Selecione **Venda avulsa / carrinho**. O campo inicia com **R$ 14,90**. Envie o arquivo privado de cada personagem com o upload existente. Não use links públicos para os arquivos pagos.
3. Em **Admin → Coleções**, mantenha a coleção como não gratuita, configure **R$ 49,90** (há um botão com esse valor) e desmarque **Em preparação** quando os cinco arquivos estiverem prontos.
4. Publique as cinco peças. A coleção só pode ser comprada se todas as suas peças publicadas tiverem arquivo privado e preço válido.

O pedido da coleção guarda os IDs e nomes das peças incluídas naquele momento; adicionar novas peças ao catálogo não modifica compras anteriores. Mantenha a Parte 1 em uma coleção própria. Quem já possui uma peça pode comprar a coleção pelo valor integral, com confirmação explícita de que não existe abatimento. Não é permitido comprar novamente uma peça já adquirida.

## Configuração privada na hospedagem

Comece no ambiente Sandbox, com chave e webhook da conta de testes. Sandbox e produção têm configurações independentes.

| Variável | Valor |
| --- | --- |
| `ASAAS_ENVIRONMENT` | `sandbox` nos testes; `production` apenas após validar |
| `ASAAS_API_KEY` | Chave privada da conta correspondente |
| `ASAAS_WEBHOOK_TOKEN` | Token exclusivo gerado para o webhook, com 32–255 caracteres, diferente da chave de API |

Mantenha essas variáveis privadas na Vercel. Nunca use prefixo `NEXT_PUBLIC_`, cole a chave no chat ou salve-a no Git. Banco de dados e Vercel Blob privados continuam sendo os já utilizados pelo site. Faça novo deploy para carregar as variáveis.

No Asaas, em **Integrações → Webhooks**, configure a URL final HTTPS do ambiente:

`https://www.tiolira.com.br/api/webhooks/asaas`

Em Preview/Sandbox, substitua o domínio pelo endereço público do ambiente de teste. Não aponte o Sandbox para a produção. Defina o mesmo token de `ASAAS_WEBHOOK_TOKEN` e envio sequencial. Habilite eventos de cobrança: `PAYMENT_UPDATED`, `PAYMENT_AWAITING_RISK_ANALYSIS`, `PAYMENT_REPROVED_BY_RISK_ANALYSIS`, `PAYMENT_CREDIT_CARD_CAPTURE_REFUSED`, `PAYMENT_CONFIRMED`, `PAYMENT_RECEIVED`, `PAYMENT_OVERDUE`, `PAYMENT_DELETED`, `PAYMENT_RESTORED`, `PAYMENT_REFUNDED`, `PAYMENT_PARTIALLY_REFUNDED`, `PAYMENT_REFUND_IN_PROGRESS`, `PAYMENT_CHARGEBACK_REQUESTED`, `PAYMENT_CHARGEBACK_DISPUTE` e `PAYMENT_AWAITING_CHARGEBACK_REVERSAL`.

A conta Asaas também precisa estar habilitada para receber pelas três formas. O site cria o cliente com CPF/CNPJ informado no carrinho e notificações automáticas desativadas; nenhuma mensagem de cobrança é enviada por esta implementação.

## Confirmar antes de ativar vendas

- Fazer uma compra de uma peça no Sandbox por cada modalidade e uma compra da coleção.
- Conferir nos logs do Asaas o recebimento do webhook com HTTP 200.
- Confirmar acesso antes/depois do pagamento e ausência de acesso em outra conta.
- Repetir o envio do mesmo evento: não deve gerar outra venda.
- Simular estorno e confirmar suspensão dos downloads correspondentes.
- Verificar o relatório **Vendas e downloads** no admin.

Sem chave e webhook, a loja informa que pagamentos estão em preparação e bloqueia a compra. A URL de retorno ou o clique em “Consultar pagamento” não são prova de pagamento: a aplicação consulta o Asaas e confere cliente, referência, ID e valor. Pedidos pagos no Sandbox não autorizam downloads em produção.

## Checkout hospedado e licença automática

Ao escolher cartão, a loja cria a cobrança sem dados do cartão e abre a `invoiceUrl` do Asaas. Número, CVV e dados do titular são preenchidos diretamente no provedor. Esta versão usa crédito à vista, sem cartão salvo ou recorrência.

Com `SITE_URL` HTTPS configurada, novas cobranças de cartão incluem `callback.successUrl` e `autoRedirect: true`. O domínio precisa estar salvo em **Configurações da conta → Informações** no Asaas. `ASAAS_PAYMENT_REDIRECT_ENABLED=false` permite desligar esse recurso. O destino é `/{idioma}/clube?pedido={id}&retorno=asaas#compras`, preservado mesmo quando o cliente precisa entrar novamente na conta. A URL identifica o pedido, mas nunca comprova pagamento.

Ao retornar, a interface consulta a cobrança e atualiza os arquivos disponíveis. Repete a consulta até seis vezes com intervalo de três segundos para acomodar a confirmação atrasada. Depois mantém o acompanhamento do webhook e oferece consulta manual. Se o pagamento ainda estiver em análise, orienta aguardar sem pagar novamente.

A confirmação verificada (`CONFIRMED` ou `RECEIVED`) gera, na mesma transação do pedido, uma licença de venda de impressos por peça. A coleção de cinco gera cinco licenças. Elas aparecem em **Minhas licenças**, sem ação manual de emissão; os códigos permanecem estáveis nos reenvios de webhook. Estorno ou cancelamento suspendem as licenças do pedido. Licenças gratuitas existentes seguem seu fluxo original.

A interface acompanha o webhook consultando o estado local do pedido a cada 12 segundos enquanto a aba está visível. **Atualizar pagamento** faz conciliação pela API. O cartão retorna do Asaas para a tela de downloads; o boleto é pago com a linha digitável no banco do comprador.

## Operação e relatório

`commerce.json` é um registro privado do armazenamento existente (Neon em produção), atualizado com comparação de revisão para concorrência. Guarda pedidos e itens imutáveis, eventos já processados, contadores e as 500 entregas de download mais recentes. Não guarda CPF/CNPJ nem cartão. A liberação é derivada dos pedidos confirmados, sem URLs públicas dos modelos.

O admin mostra pedidos, compradores, situação e vendas por peça. O valor de uma coleção é distribuído igualmente entre suas peças, com os centavos restantes atribuídos na ordem do pedido; a soma é sempre igual ao total cobrado. Os valores são brutos, sem descontar taxas Asaas. Estornos e chargebacks retiram o pedido dos totais ativos e suspendem seu acesso. A suspensão é conservadora, inclusive em estorno parcial, e não é revertida automaticamente por notificações atrasadas.

Downloads contam entregas iniciadas pelo servidor após conferir a autorização e localizar o arquivo no Blob. Não significam que o usuário concluiu a transferência, nem incluem o MakerWorld. Os contadores começam com esta versão; não há importação de downloads antigos.

## Resposta inconclusiva / conciliação

O site grava a intenção antes de enviar a cobrança e não repete automaticamente um POST de pagamento após timeout. O parceiro usa **Consultar pagamento**; a cobrança é localizada pela referência externa do pedido. Pedidos em conferência sem cobrança encontrada exigem conferência no Asaas antes de qualquer reemissão. Não exclua manualmente a intenção só para tentar novamente. O cliente Asaas é reutilizado por referência de parceiro e documento do pagador.

O armazenamento único atende o volume inicial da loja. Para alto volume, migrar pedidos, eventos e downloads para tabelas próprias indexadas, mantendo os mesmos controles de concorrência e autorização.

## Referências verificadas

- [Retorno após pagamento](https://docs.asaas.com/docs/redirecionamento-apos-o-pagamento)
- [Cartão pela API](https://docs.asaas.com/reference/criar-cobranca-com-cartao-de-credito)
- [QR Code Pix](https://docs.asaas.com/reference/obter-qr-code-para-pagamentos-via-pix)
- [Linha digitável do boleto](https://docs.asaas.com/reference/obter-linha-digitavel-do-boleto)
- [Criar cobrança](https://docs.asaas.com/reference/criar-nova-cobranca)
- [Criar cliente](https://docs.asaas.com/reference/criar-novo-cliente)
- [Eventos de cobrança](https://docs.asaas.com/docs/webhook-para-cobrancas)
- [Idempotência de webhooks](https://docs.asaas.com/docs/como-implementar-idempotencia-em-webhooks)
- [Configurar webhook](https://docs.asaas.com/docs/criar-novo-webhook-pela-aplicacao-web)

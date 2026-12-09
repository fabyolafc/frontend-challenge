# Spec — Envio idempotente do pedido

- **Bounded context:** Pagamento e pedidos (`src/modules/checkout/`), depende de Carrinho e Cotação.
- **Fonte:** `RESEARCH.md` (situações A e B; exigências E1, E7, E8, E10). README = `docs/CHALLENGE.md`.
- **Decisão de arquitetura:** `docs/adr/0008-envio-idempotente-do-pedido.md`.
- **Tamanho:** M (a pesquisa estimou G; o recorte foi reduzido por decisão do responsável).
- **Núcleo:** clique repetido ou timeout depois da criação do pedido não pode gerar dois pedidos.

## Critérios de aceite (EARS)

**CA1 — Clique repetido durante o envio**
Enquanto uma tentativa de compra estiver em envio, o sistema deve ignorar novos cliques em "enviar pedido", manter um único envio e anunciar de forma acessível que o envio está em andamento.

- RESEARCH.md: "Ela clica em "enviar pedido" e, como o botão não muda em meio segundo, clica mais 2 vezes. São 3 cliques em menos de 1 segundo. Sem proteção, os 3 cliques viram 3 tentativas de compra e 3 pedidos" (situação A); E1.
- README: seção 3, Pagamento e confirmação ("Impedir pedidos duplicados em cliques repetidos ou reenvios após timeout").
- RESEARCH.md: E14, "Feedback acessível para as ações do colecionador (como o envio do pedido)"; README: seção 8. _(Origem acrescentada na revisão: o agente tinha posto o anúncio acessível no critério sem citar de onde vinha.)_

**CA2 — Reenvio após timeout reaproveita a tentativa**
Quando o colecionador clicar em "tentar de novo" depois de um timeout ou falha de conexão no envio do pedido, o sistema deve reenviar a mesma tentativa de compra, com a mesma chave e o mesmo conteúdo, sem repetir o envio automaticamente.

- RESEARCH.md: "Depois de 10 segundos olhando para a tela parada, Bruno vê uma mensagem de "demorou demais" e clica em "tentar de novo". Se essa nova tentativa for tratada como compra nova, existem dois cenários ruins" (situação B); E1.
- README: seção 3, Pagamento e confirmação; seção 5, Contratos.

**CA3 — Mesma tentativa devolve o mesmo pedido**
Quando a simulação receber um envio do pedido com uma chave já usada e o mesmo conteúdo, o sistema deve devolver o mesmo pedido, sem criar outro pedido e sem reduzir de novo a disponibilidade da edição.

- RESEARCH.md: E8, "Na simulação, a mesma tentativa deve recuperar o mesmo pedido"; E7, "Criação idempotente e consulta do estado e recibo".
- README: seção 5, Contratos.

**CA4 — Conflito de tentativa**
Se a simulação receber um envio do pedido com uma chave já usada e conteúdo diferente, o sistema deve responder conflito de tentativa e não criar pedido nem consumir disponibilidade.

_(Reescrito na revisão: a versão do agente também exigia uma mensagem na tela, mas no recorte M o colecionador não tem como alterar o conteúdo pela interface, porque carrinho e cotação são outras fatias. A mensagem fica para quando essas fatias existirem.)_

- RESEARCH.md: E8, "reutilizar a chave com conteúdo diferente deve gerar conflito"; seção 5, "já está previsto um tipo de erro para "mesma tentativa de compra reaproveitada com conteúdo diferente". Ainda não há nada que o produza."
- README: seção 5, Contratos.

**CA5 — Cenário determinístico de timeout após criação**
Onde o cenário "timeout após criação do pedido" estiver ativo na simulação, o sistema deve criar o pedido no primeiro envio sem responder a ele e, no reenvio com a mesma chave, responder com esse mesmo pedido.

- RESEARCH.md: E10, Cenários determinísticos de "timeout após criação do pedido, com recuperação por idempotência" e de "pagamento confirmado e pagamento recusado"; seção 5, "**Não existe** ainda simulação de criação de pedido, de pagamento confirmado/recusado nem de "timeout depois de criar o pedido"."
- README: seção 6, Simulação.

> Os cenários "pagamento confirmado" e "pagamento recusado" de E10 também entram (ADR-0008, item 6) e são exercitados nos cenários BDD abaixo; não ganharam critério próprio para manter o limite de 5.

## Cenários BDD

```gherkin
# language: pt
Funcionalidade: Envio idempotente do pedido

  Contexto:
    Dado que o colecionador está autenticado
    E escolheu carteira e rede e está na revisão do checkout

  Cenário: Três cliques em menos de 1 segundo geram um único pedido
    Dado o cenário de simulação "pagamento confirmado"
    E o carrinho tem 1 item com 2 unidades de uma edição Limited a 3,000 ETH cada
    E a cotação mostra subtotal de 6,000 ETH mais a taxa de rede
    Quando o colecionador clica em "enviar pedido" 3 vezes em menos de 1 segundo
    Então a simulação recebe exatamente 1 envio do pedido
    E existe exatamente 1 pedido para essa tentativa de compra
    E o pedido mostrado é confirmado com subtotal de 6,000 ETH
    E nenhum valor de 12,000 ETH ou 18,000 ETH é comprometido

  Cenário: Timeout depois da criação recupera o mesmo pedido
    Dado o cenário de simulação "timeout após criação do pedido"
    E a edição Unique tem disponibilidade 1
    E o carrinho tem 1 item com 1 unidade dessa edição a 49,500 ETH
    Quando o colecionador clica em "enviar pedido"
    E nenhuma resposta chega em 10 segundos
    Então o colecionador vê uma mensagem de que o envio demorou demais e o botão "tentar de novo"
    E nenhuma confirmação é exibida
    Quando o colecionador clica em "tentar de novo"
    Então o reenvio usa a mesma chave da tentativa de compra
    E a simulação devolve o mesmo pedido criado no primeiro envio
    E o pedido mostrado é confirmado com subtotal de 49,500 ETH
    E a disponibilidade da edição Unique é 0
    E não existe um segundo pedido nem uma recusa por esgotamento

  Cenário: Mesma chave com conteúdo diferente gera conflito de tentativa
    Dado o cenário de simulação "pagamento confirmado"
    E a simulação já criou o pedido da tentativa de compra com a chave "tentativa-001", para 2 unidades de uma edição Limited a 3,000 ETH cada
    Quando chega à simulação um envio do pedido com a mesma chave "tentativa-001" e 1 unidade dessa edição
    Então a simulação responde conflito de tentativa
    E continua existindo apenas 1 pedido, de 2 unidades e subtotal de 6,000 ETH
    E a disponibilidade da edição diminuiu só 2 unidades, não 3
```

## Pré-condição dos cenários (acrescentada na revisão)

Carrinho, cotação, carteiras e login ainda não existem no projeto. Para o recorte M ser implementável sem puxar essas fatias, cada cenário da simulação deste recorte já começa com: um colecionador com sessão ativa, um carrinho com o item do cenário, uma cotação e uma carteira com rede escolhida. A tela de revisão do checkout lê esses dados da simulação (não da interface), e o envio do pedido segue o contrato `POST /orders` de `docs/contracts/rest.md`, com a chave da tentativa no cabeçalho de idempotência.

## Fora do escopo

Do recorte (decisão do responsável, para caber em M):

- **Revalidação da cotação** (preço, disponibilidade, cupom, taxas) e **reconfirmar a cotação** quando ela muda (E5). Aqui a cotação entra só como parte do conteúdo da tentativa.
- **Remoção do carrinho após confirmação** e preservação dos itens em falhas (E4).
- **Aviso em tempo real** de mudança de estado do pedido (E12) e tolerância a avisos duplicados ou antigos.
- **Reconexão** com pedido pendente (E11) e o teste ponta a ponta de "desconexão e retomada de pedido pendente" (E13, segunda parte).
- **Situação C, recuperar o mesmo pedido após refresh (decisão do plano: fica fora).** Justificativa: para o colecionador "ver o mesmo pedido, ainda pendente" depois do refresh é preciso guardar a tentativa além da aba, consultar o estado do pedido (resto de E7), restaurar a tela do pedido e decidir por quanto tempo lembrar a tentativa (pergunta em aberto 6). Isso é a fatia de reconexão (E2, E11) que já foi deixada fora; fazer só "guardar a chave" daria meia solução e faria o escopo crescer. O risco que fica: refresh durante o envio pode gerar outro pedido.
- **Consulta do estado e recibo** (segunda metade de E7), tela do recibo e snapshot do recibo (E6).
- **Pendente de longa duração:** nos cenários deste recorte o pagamento é resolvido antes da resposta ao envio (decisão do plano, ADR-0008 item 7).
- **Resto do checkout:** dados do colecionador e escolha de carteira e rede; aqui só o passo de envio do pedido na revisão.

Da pesquisa (RESEARCH.md, seção 7): cobrança, carteira, blockchain ou meio de pagamento reais; estorno, reembolso ou cancelamento de pedido confirmado; histórico ou lista de pedidos; expiração de sessão no meio do pagamento.

## Perguntas em aberto do RESEARCH.md

### Respondidas neste plano (decisão do plano)

| #   | Pergunta                                                                      | Decisão                                                                                                                                                                                                                                                                                          |
| --- | ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | Quanto tempo esperar antes de considerar timeout?                             | Manter os **10 s** que o projeto já usa para tudo. Não há base no README para outro valor; mudar exigiria decisão própria.                                                                                                                                                                       |
| 2   | O reenvio após timeout é automático ou depende de clicar em "tentar de novo"? | **Manual**, pelo botão "tentar de novo". Segue a regra atual do projeto de não repetir envios automaticamente e não esconde do colecionador o que acontece.                                                                                                                                      |
| 3   | Quando nasce uma nova tentativa de compra?                                    | No primeiro envio. A tentativa só termina quando chega resposta com o pedido **confirmado ou recusado**. Alterar o conteúdo sem ter recebido resposta **não** abre tentativa nova: o envio seguinte usa a mesma chave e recebe conflito. Reconfirmar a cotação fica para a fatia de revalidação. |
| 4   | O que o colecionador vê quando há conflito de tentativa?                      | Parcial: uma mensagem acessível de que o envio não foi aceito e nenhum pedido novo. O caminho para chegar ao pedido daquela tentativa continua aberto (depende da consulta de estado, fora do escopo).                                                                                           |
| 5   | Depois de um pedido recusado, tentar de novo é a mesma tentativa ou uma nova? | **Nova tentativa, chave nova.** Recusado é terminal; reaproveitar a chave devolveria sempre o mesmo pedido recusado.                                                                                                                                                                             |
| 6   | Por quanto tempo a tentativa de compra deve ser lembrada?                     | Neste recorte, **só enquanto a aba estiver aberta**, sem sobreviver a refresh. A resposta definitiva fica para a fatia da situação C.                                                                                                                                                            |

### Ainda abertas

- **4 (parte):** depois de um conflito, como o colecionador chega ao pedido que a tentativa original criou?
- **6 (definitiva):** lembrar a tentativa após refresh, ao fechar e reabrir o navegador, em outro aparelho?
- **7:** o que acontece se o colecionador abrir o pagamento em duas abas e enviar nas duas? Com a chave só na memória da aba, hoje seriam duas tentativas e possivelmente dois pedidos.
- **8:** quanto tempo um pedido pode ficar pendente e o que mostrar se durar minutos?
- **9:** a recusa do pagamento devolve um motivo? Neste recorte a tela mostra só "recusado".
- **10:** se a sessão expirar com um pedido pendente, o colecionador cai direto nele ao entrar de novo?
- **11:** qual é a taxa de rede por rede? Os cenários BDD usam o subtotal para não inventar valor de taxa.
- **12:** após confirmação, o que significa "remover apenas os itens e quantidades comprados" se a quantidade mudou em outra aba? (Fora do escopo deste recorte.)
- **Nova, levantada pelo plano:** onde a chave da tentativa vai no envio do pedido (contrato em `docs/contracts/rest.md`) e o que conta como "mesmo conteúdo" na comparação da simulação (itens e quantidades; também cotação, carteira e rede?).

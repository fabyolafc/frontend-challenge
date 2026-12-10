# REVIEW: sessão de Plan (envio idempotente do pedido)

## O que eu pedi

Numa sessão nova, colei só o `RESEARCH.md`, o bounded context **Pagamento e pedidos** e os termos dele no `GLOSSARIO.md`. Pedi uma ADR e uma spec com **5 EARS** (cada um com a frase de origem no RESEARCH.md) e **3 cenários BDD**, com pelo menos 1 de erro ou limite. A pesquisa estimou a dor como **G**. Restringi o plano a **M**: só clique repetido e timeout depois da criação do pedido (situações A e B). Revalidação da cotação, tempo real e reconexão ficaram fora.

## O que o agente devolveu

- `docs/adr/0008-envio-idempotente-do-pedido.md`: uma tentativa de compra tem uma chave; o reenvio é manual e reaproveita a chave; mesma chave com conteúdo diferente dá conflito; a chave fica só na aba. Usei 0008, e não 0001 como diz o enunciado, porque 0001–0007 já existiam no repositório.
- `docs/envio-idempotente-do-pedido-spec.md`: 5 EARS com origem, 3 cenários (2 de erro ou limite), fora do escopo e as perguntas em aberto respondidas como "decisão do plano".
- 8 perguntas para mim. A melhor foi a 6: "existe uma cotação disponível na revisão, ou o recorte precisa montar uma revisão mínima?".

## O que rejeitei ou reescrevi, e por quê

| Onde              | O que o agente escreveu                                                                            | O que fiz                                                                                                                                                                                                     | Por quê                                                                                                                                                                         |
| ----------------- | -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| EARS CA1          | "anunciar de forma acessível que o envio está em andamento", citando só a situação A e a E1        | Mantive o texto e **acrescentei a origem**: E14 do RESEARCH.md, README seção 8                                                                                                                                | Critério sem origem não entra. O anúncio vinha da E14, que não estava citada                                                                                                    |
| EARS CA4          | Conflito **e** "mostrar ao colecionador uma mensagem acessível dizendo que o envio não foi aceito" | **Reescrevi**: a simulação responde conflito e não cria pedido nem consome disponibilidade                                                                                                                    | No recorte M o colecionador não consegue alterar o conteúdo pela tela, porque carrinho e cotação são outras fatias. A mensagem seria uma exigência sem cenário real para testar |
| BDD 3             | "o colecionador altera a quantidade do item para 1 unidade e clica em enviar"                      | **Reescrevi** como cenário da simulação: o pedido da chave "tentativa-001" com 2 unidades já existe, chega um envio com a mesma chave e 1 unidade, e a resposta é conflito, com a disponibilidade caindo só 2 | Alterar a quantidade exige a tela do carrinho, que não existe. O cenário continua sendo de erro e testa a regra do README seção 5                                               |
| Spec (nova seção) | (não existia)                                                                                      | **Acrescentei** "Pré-condição dos cenários": cada cenário da simulação já começa com sessão ativa, carrinho, cotação e carteira                                                                               | Sem isso a implementação teria de construir login, carrinho e cotação, e o M viraria G (resposta às perguntas 6 e 4 do agente)                                                  |
| ADR               | "se o contrato ainda não define onde a chave vai, isso deve ser acertado antes"                    | **Respondi**: `POST /orders` com o cabeçalho `Idempotency-Key`, já documentado em `docs/contracts/rest.md`                                                                                                    | O agente do Plan não leu o contrato. A resposta já existia no repositório                                                                                                       |
| Decisões P1–P6    | Timeout de 10 s, reenvio manual, chave só na aba, nova chave depois de recusado                    | **Aceitei**                                                                                                                                                                                                   | Todas estão justificadas no RESEARCH.md ou nas regras do projeto                                                                                                                |

Conferi também que **2 dos 3 cenários BDD são de erro ou limite**: o timeout com a edição Unique de 49,5 ETH e o conflito de tentativa.

## Resultado da Sessão 3 (Implement)

A implementação recebeu só a ADR e a spec revisadas. `pnpm typecheck`, `pnpm lint`, `pnpm test:unit` (47) e `playwright test --project=e2e-desktop --project=e2e-mobile` (**18 passed**, os 3 cenários BDD em desktop e mobile) passam. Rodei tudo de novo, de forma independente, antes do push.

Desvios que o agente declarou e eu aceitei:

- `lines` no corpo de `POST /orders`, documentado em `rest.md`, para que "conteúdo diferente" seja verificável.
- `GET /checkout/draft` provisório.
- `Order` ainda sem recibo, que está fora do escopo.

Os testes visuais (`visual-*`) não rodam no Windows, porque as baselines versionadas são `-darwin.png`. Isso já era assim antes desta mudança.

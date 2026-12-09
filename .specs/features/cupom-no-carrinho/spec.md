# Cupom no carrinho Specification

**Approved**: pendente - aguardando as respostas às perguntas abertas (Q1 a Q7) e a aprovação do usuário.

## Problem Statement

O colecionador precisa aplicar um cupom ao carrinho e ver o desconto refletido no resumo de valores antes de ir ao pagamento. Hoje o contexto Carrinho (`src/modules/cart/`) só tem o scaffold: os contratos `PUT /cart/coupon`, `DELETE /cart/coupon` e `POST /quotes` estão definidos em `docs/contracts/rest.md`, mas não implementados. O enunciado exige aplicar e remover cupom, tratar código inválido ou expirado e manter o carrinho após refresh.

## Goals

- [ ] O colecionador aplica um cupom válido e o resumo de valores mostra o desconto e o total da cotação devolvida pela API.
- [ ] Um cupom recusado (expirado ou inválido) não altera o resumo de valores e gera uma mensagem junto ao campo do cupom.
- [ ] O cupom aplicado sobrevive ao refresh da página do carrinho e pode ser removido, voltando o resumo ao valor sem desconto.

## Out of Scope

| Feature                                                                      | Reason                                                                                                                          |
| ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Cadastro, edição ou listagem de cupons                                       | Os cupons existem só nos dados do backend simulado; o enunciado não pede gestão de cupons.                                      |
| Mais de um cupom no mesmo carrinho                                           | O contrato tem um único `couponCode: string \| null` por carrinho e por cotação.                                                |
| Revalidar o cupom antes de confirmar a compra e exigir reconfirmar a cotação | Pertence ao Pagamento (`src/modules/checkout/`) e à cotação desatualizada; é outra feature.                                     |
| Layout do resumo de valores e seus skeletons                                 | O resumo de valores é do contexto Cotação (`src/modules/pricing/`); esta feature só define o que muda nele quando o cupom muda. |
| Merge do cupom do visitante no login                                         | Depende da Q1; se o visitante puder aplicar cupom, o merge entra na feature do carrinho do visitante.                           |
| Taxa de rede por rede escolhida                                              | A rede é escolhida no Pagamento; no carrinho a taxa de rede é a que a cotação devolve.                                          |

---

## Assumptions & Open Questions

Defaults de baixo risco, para o usuário corrigir. As decisões de produto estão em "Open questions" abaixo e não foram assumidas.

| Assumption / decision                                                                                                                                            | Chosen default                                                                                                                    | Rationale                                                                                                                                                                                     | Confirmed? |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| Dados do Contexto dos cenários (edição "Standard" do NFT "nft-001" a 0.25 ETH, taxa de rede 0.002 ETH, cupons "PDA10" válido com 10% e "BLACKFRIDAY24" expirado) | Um cenário determinístico do backend simulado, só desta feature, define esses valores. O cenário `default` não muda.              | No cenário `default` (seed 20261014) a edição Standard do nft-001 custa 1.009 ETH e não há cupons nem taxa de rede definidos. O enunciado já pede um cenário de "cupom inválido ou expirado". | n          |
| Base do desconto                                                                                                                                                 | O desconto incide sobre o subtotal, não sobre a taxa de rede. Total = subtotal − desconto + taxa de rede.                         | É a conta dos cenários (0.5 − 0.05 + 0.002 = 0.452) e a fórmula do glossário.                                                                                                                 | n          |
| Quem calcula desconto e total                                                                                                                                    | O servidor, na cotação. O navegador só formata.                                                                                   | `ARCHITECTURE.md` ("O cliente não recalcula total; só formata") e o glossário (Cotação é a referência).                                                                                       | n          |
| Taxa de rede no carrinho                                                                                                                                         | A que a cotação (`POST /quotes`) devolve, sem rede escolhida.                                                                     | A rede só é escolhida no Pagamento; o Contexto dos cenários fixa 0.002 ETH.                                                                                                                   | n          |
| Campo vazio ou só com espaços                                                                                                                                    | O controle de aplicar não envia requisição e nada muda no resumo de valores.                                                      | Evita uma ida ao servidor que só pode falhar.                                                                                                                                                 | n          |
| Clique repetido enquanto aplica ou remove                                                                                                                        | Os controles de aplicar e remover ficam desabilitados até a resposta.                                                             | O enunciado pede para não duplicar operações.                                                                                                                                                 | n          |
| Feedback acessível                                                                                                                                               | Sucesso ao aplicar e ao remover é anunciado por `useAnnounce()` (aria-live); a mensagem de erro fica associada ao campo do cupom. | `docs/GUIDELINES.md` e seção 8 do enunciado.                                                                                                                                                  | n          |
| Tecla Enter no campo do cupom                                                                                                                                    | Aplica o cupom, como o controle de aplicar.                                                                                       | Navegação por teclado é obrigatória (seção 8).                                                                                                                                                | n          |

**Open questions:** 7 pendentes, todas decisões de produto do usuário. A spec não vai para aprovação sem elas.

- **Q1. O visitante pode aplicar cupom?** O glossário diz que o visitante monta carrinho, e o cupom é do carrinho. Recomendo: sim, com as mesmas regras; o que acontece com o cupom no login fica para a feature do carrinho do visitante. Alternativa: só o colecionador aplica cupom, e o campo some para o visitante.
- **Q2. Aplicar um cupom com outro já aplicado.** Recomendo: o novo substitui o anterior se for aceito; se for recusado, o anterior continua aplicado e o resumo de valores não muda. Alternativa: exigir remover o anterior antes.
- **Q3. Mensagem para cupom inválido (`COUPON_INVALID`).** Os cenários só dão a do expirado ("Este cupom expirou"). Recomendo: "Este cupom não existe" (ou o equivalente no idioma decidido na Q4).
- **Q4. Idioma das mensagens.** Toda a interface atual está em inglês ("Try again", "No NFTs found", "Price from"), e o cenário pede "Este cupom expirou". Recomendo manter o texto do cenário só se a interface for para pt-BR; se a interface continuar em inglês, usar "This coupon has expired" e registrar como diferença aprovada. Hoje a spec segue o cenário, sem mudança.
- **Q5. Formato dos valores em ETH.** O formatador do projeto (`EthAmount.format`) mostra no mínimo 2 casas: "0.50 ETH", "0.00 ETH", "0.502 ETH". Os cenários escrevem "0.5 ETH" e "0 ETH". Recomendo: ler os valores dos cenários como quantias e exibir com o formatador ("0.50 ETH"), registrando como diferença aprovada. Hoje a spec segue o cenário, sem mudança.
- **Q6. Cupom que expira depois de aplicado** (a cotação devolve o problema `coupon-expired`). Recomendo: o resumo de valores mostra a cotação sem desconto, o código continua visível com a mensagem "Este cupom expirou" e o colecionador remove o cupom. Alternativa: o sistema remove o cupom sozinho e avisa.
- **Q7. Maiúsculas, minúsculas e espaços no código.** Recomendo: ignorar espaços nas pontas e aceitar "pda10" como "PDA10".

### Implicit-requirement dimensions

| Dimensão                                 | Cobertura                                                                                                                                                                                             |
| ---------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Input validation & bounds                | CUPOM-10 (campo vazio); Q7 (maiúsculas e espaços).                                                                                                                                                    |
| Failure / partial-failure states         | CUPOM-05, CUPOM-06, CUPOM-07 (recusa), CUPOM-12, CUPOM-13 (falha de rede ou `TRANSIENT`).                                                                                                             |
| Idempotency / retry / duplicate handling | CUPOM-11 (controles desabilitados durante a requisição). `PUT` e `DELETE` do cupom são idempotentes pelo contrato.                                                                                    |
| Auth boundaries & rate limits            | Q1 (visitante). Rate limit: N/A porque o backend é simulado e o enunciado não pede.                                                                                                                   |
| Concurrency / ordering                   | CUPOM-11 evita duas mutações do cupom ao mesmo tempo. Mudança de preço via `nft.updated` com cupom aplicado: N/A aqui, porque a nova cotação já traz o desconto recalculado pelo servidor (CUPOM-03). |
| Data lifecycle / expiry                  | CUPOM-08 (persistência no servidor); Q6 (expira depois de aplicado).                                                                                                                                  |
| Observability                            | N/A porque o projeto não tem logging nem métricas no front; o feedback ao colecionador está em CUPOM-14.                                                                                              |
| External-dependency failure              | CUPOM-12 e CUPOM-13.                                                                                                                                                                                  |
| State-transition integrity               | Sem cupom → aplicado (CUPOM-01, CUPOM-02) → sem cupom (CUPOM-09); recusa não muda o estado (CUPOM-06); Q2 e Q6 abertas.                                                                               |

---

## User Stories

### P1: Aplicar um cupom válido ⭐ MVP

**User Story**: Como colecionador, quero aplicar um cupom ao meu carrinho para ver o total com desconto antes de pagar.

**Why P1**: É o caminho feliz da feature e o primeiro cenário do usuário.

**Acceptance Criteria**:

1. CUPOM-01: WHEN o colecionador aplica um cupom que o servidor aceita THEN o sistema SHALL mostrar no resumo de valores o subtotal, o desconto, a taxa de rede e o total da cotação devolvida pela API depois da aplicação (no Contexto, com "PDA10": subtotal 0.5 ETH, desconto 0.05 ETH, taxa de rede 0.002 ETH e total 0.452 ETH).
2. CUPOM-02: WHEN o servidor aceita o cupom THEN o sistema SHALL mostrar o código do cupom (no Contexto, "PDA10") como aplicado, com um controle para remover o cupom.
3. CUPOM-03: The system SHALL exibir o desconto e o total exatamente como a cotação da API os devolve, sem calcular desconto nem total no navegador.
4. CUPOM-04: The system SHALL manter no máximo um cupom aplicado por carrinho.
5. CUPOM-14: WHEN o cupom é aplicado ou removido com sucesso THEN o sistema SHALL anunciar a mudança por aria-live, com o código do cupom e o novo total.
6. CUPOM-15: WHEN o colecionador pressiona Enter no campo do cupom THEN o sistema SHALL aplicar o cupom como o controle de aplicar.

**Independent Test**: No cenário do Contexto, aplicar "PDA10" e ver subtotal 0.5, desconto 0.05, taxa de rede 0.002 e total 0.452 ETH, com "PDA10" marcado como aplicado.

---

### P1: Cupom recusado não altera o total ⭐ MVP

**User Story**: Como colecionador, quero saber por que um cupom não foi aceito, sem perder o total que eu já tinha.

**Why P1**: O enunciado exige o tratamento de código inválido ou expirado; é o segundo cenário do usuário.

**Acceptance Criteria**:

1. CUPOM-05: IF o servidor recusa o cupom com `COUPON_EXPIRED` THEN o sistema SHALL mostrar a mensagem "Este cupom expirou" junto ao campo do cupom, associada a ele para leitores de tela.
2. CUPOM-06: IF o servidor recusa o cupom (`COUPON_EXPIRED` ou `COUPON_INVALID`) com o carrinho sem cupom aplicado THEN o sistema SHALL manter o resumo de valores sem desconto e não mostrar cupom como aplicado (no Contexto: desconto 0 ETH e total 0.502 ETH).
3. CUPOM-07: IF o servidor recusa o cupom com `COUPON_INVALID` THEN o sistema SHALL mostrar junto ao campo do cupom a mensagem decidida na Q3, associada a ele para leitores de tela.
4. CUPOM-10: IF o colecionador aciona o aplicar com o campo do cupom vazio ou só com espaços THEN o sistema SHALL não enviar requisição e manter o resumo de valores.

**Independent Test**: No cenário do Contexto, aplicar "BLACKFRIDAY24" e ver "Este cupom expirou" junto ao campo, desconto 0 ETH e total 0.502 ETH.

---

### P1: Cupom persiste após refresh e pode ser removido ⭐ MVP

**User Story**: Como colecionador, quero que o cupom continue aplicado quando recarrego a página e poder tirá-lo quando quiser.

**Why P1**: O enunciado exige manter o carrinho após refresh e remover o cupom; é o terceiro cenário do usuário.

**Acceptance Criteria**:

1. CUPOM-08: WHILE o carrinho tem um cupom aplicado, WHEN o colecionador recarrega a página do carrinho THEN o sistema SHALL mostrar o mesmo cupom como aplicado e o mesmo resumo de valores, lidos da API e não do armazenamento do navegador (no Contexto: "PDA10" e total 0.452 ETH).
2. CUPOM-09: WHEN o colecionador remove o cupom THEN o sistema SHALL mostrar o resumo de valores da cotação sem desconto e não mostrar cupom como aplicado (no Contexto: desconto 0 ETH e total 0.502 ETH).

**Independent Test**: Com "PDA10" aplicado, recarregar e ver total 0.452 ETH; remover e ver desconto 0 ETH e total 0.502 ETH.

---

### P2: Falhas e cliques repetidos

**User Story**: Como colecionador, quero que uma falha de conexão ao aplicar ou remover o cupom não bagunce meu carrinho.

**Why P2**: O enunciado pede recuperação de falhas sem duplicar operações; não está nos cenários do usuário.

**Acceptance Criteria**:

1. CUPOM-11: WHILE a aplicação ou a remoção do cupom aguarda resposta do servidor, the system SHALL manter desabilitados os controles de aplicar e de remover o cupom.
2. CUPOM-12: IF a aplicação do cupom falha por `NETWORK`, `TIMEOUT` ou `TRANSIENT` THEN o sistema SHALL manter o cupom e o resumo de valores anteriores, mostrar junto ao campo uma mensagem de falha com opção de tentar de novo e manter o código digitado.
3. CUPOM-13: IF a remoção do cupom falha por `NETWORK`, `TIMEOUT` ou `TRANSIENT` THEN o sistema SHALL manter o cupom aplicado e o resumo de valores anteriores e mostrar uma mensagem de falha com opção de tentar de novo.

**Independent Test**: Com o backend simulado em falha `TRANSIENT`, aplicar "PDA10" e ver o resumo de valores sem mudança, a mensagem de falha e o botão desabilitado durante a requisição.

---

## Edge Cases

- Cupom com outro já aplicado: Q2.
- Cupom que expira depois de aplicado (problema `coupon-expired` na cotação): Q6.
- Visitante: Q1.
- "pda10" ou " PDA10 ": Q7.
- Carrinho vazio: N/A nesta feature; o carrinho vazio e seu estado são da feature do carrinho.

---

## Scenarios

### Do usuário (fonte, sem alteração)

```gherkin
Funcionalidade: Cupom no carrinho
  Contexto:
    Dado que o colecionador tem no carrinho 2 unidades da edição "Standard" do NFT "nft-001", com preço de 0.25 ETH
    E a taxa de rede da cotação é 0.002 ETH

  Cenário: Cupom válido reduz o total da cotação
    Quando o colecionador aplica o cupom "PDA10", que dá 10% de desconto
    Então o resumo de valores mostra subtotal 0.5 ETH, desconto 0.05 ETH, taxa de rede 0.002 ETH e total 0.452 ETH
    E o cupom "PDA10" aparece como aplicado

  Cenário: Cupom expirado não altera o total
    Quando o colecionador aplica o cupom "BLACKFRIDAY24", que expirou
    Então a mensagem "Este cupom expirou" aparece junto ao campo do cupom
    E o resumo de valores continua com desconto 0 ETH e total 0.502 ETH

  Cenário: Cupom continua aplicado depois do refresh e pode ser removido
    Dado que o cupom "PDA10" está aplicado e o total é 0.452 ETH
    Quando o colecionador recarrega a página do carrinho
    Então o cupom "PDA10" continua aplicado e o total continua 0.452 ETH
    Quando o colecionador remove o cupom
    Então o resumo de valores volta a desconto 0 ETH e total 0.502 ETH
```

### Acrescentados (mesmo Contexto)

```gherkin
  Cenário: Cupom inexistente não altera o total
    Quando o colecionador aplica o cupom "NAOEXISTE"
    Então a mensagem decidida na Q3 aparece junto ao campo do cupom
    E o resumo de valores continua com desconto 0 ETH e total 0.502 ETH

  Cenário: Falha de conexão ao aplicar o cupom
    Dado que o backend simulado responde com falha transitória
    Quando o colecionador aplica o cupom "PDA10"
    Então uma mensagem de falha com opção de tentar de novo aparece junto ao campo do cupom
    E o resumo de valores continua com desconto 0 ETH e total 0.502 ETH

  Cenário: Falha de conexão ao remover o cupom
    Dado que o cupom "PDA10" está aplicado e o total é 0.452 ETH
    E o backend simulado responde com falha transitória
    Quando o colecionador remove o cupom
    Então uma mensagem de falha com opção de tentar de novo aparece
    E o cupom "PDA10" continua aplicado e o total continua 0.452 ETH
```

---

## Requirement Traceability

| Requirement ID | Story                                               | Phase | Status  |
| -------------- | --------------------------------------------------- | ----- | ------- |
| CUPOM-01       | P1: Aplicar um cupom válido                         | -     | Pending |
| CUPOM-02       | P1: Aplicar um cupom válido                         | -     | Pending |
| CUPOM-03       | P1: Aplicar um cupom válido                         | -     | Pending |
| CUPOM-04       | P1: Aplicar um cupom válido                         | -     | Pending |
| CUPOM-05       | P1: Cupom recusado não altera o total               | -     | Pending |
| CUPOM-06       | P1: Cupom recusado não altera o total               | -     | Pending |
| CUPOM-07       | P1: Cupom recusado não altera o total               | -     | Pending |
| CUPOM-08       | P1: Cupom persiste após refresh e pode ser removido | -     | Pending |
| CUPOM-09       | P1: Cupom persiste após refresh e pode ser removido | -     | Pending |
| CUPOM-10       | P1: Cupom recusado não altera o total               | -     | Pending |
| CUPOM-11       | P2: Falhas e cliques repetidos                      | -     | Pending |
| CUPOM-12       | P2: Falhas e cliques repetidos                      | -     | Pending |
| CUPOM-13       | P2: Falhas e cliques repetidos                      | -     | Pending |
| CUPOM-14       | P1: Aplicar um cupom válido                         | -     | Pending |
| CUPOM-15       | P1: Aplicar um cupom válido                         | -     | Pending |

**Coverage:** 15 total, 0 mapped to tasks, 15 unmapped (a fase Tasks ainda não começou).

---

## Differences from the source

None - the product matches the source. Os três cenários do usuário entram sem alteração de texto. Duas mudanças possíveis dependem do usuário e não foram aplicadas: o idioma da mensagem "Este cupom expirou" (Q4) e o formato "0.5 ETH" / "0 ETH" contra "0.50 ETH" / "0.00 ETH" (Q5). Se forem aprovadas, entram aqui com um `AD-NNN` em `.specs/STATE.md`.

Como os cenários viraram critérios, sem mudar o comportamento:

- "aparece como aplicado" virou: o código aparece como aplicado, com um controle para remover (CUPOM-02).
- O terceiro cenário tem dois "Quando"; virou dois critérios, CUPOM-08 (refresh) e CUPOM-09 (remoção), porque cada critério EARS cobre um comportamento.
- "junto ao campo do cupom" ganhou a associação para leitores de tela (CUPOM-05), exigida pela seção 8 do enunciado.

## Sources

- Cenários Gherkin do usuário (3 cenários, colados no pedido) - binding - os valores, as mensagens e os comportamentos dos critérios CUPOM-01, 02, 05, 06, 08 e 09.
- `docs/CHALLENGE.md`, seção 3 "Carrinho" e seção 6 - aplicar e remover cupom, código inválido ou expirado, persistência após refresh, cenário de cupom no backend simulado.
- Glossário no fim de `CLAUDE.md` e `docs/DOMINIOS.md` - termos: colecionador, visitante, carrinho, cupom, cotação, resumo de valores, desconto, taxa de rede, edição.
- `docs/contracts/rest.md` - `PUT/DELETE /cart/coupon`, `422 COUPON_INVALID | COUPON_EXPIRED`, `POST /quotes`, `Quote.couponCode`, problema `coupon-expired`.
- `ARCHITECTURE.md`, "Estado do carrinho" - cupom validado pelo servidor; o cliente não recalcula total.
- `docs/GUIDELINES.md` - feedback de mutation por `useAnnounce()`; ETH só com `EthAmount`.
- `src/mock-server/fixtures/catalog.ts` com seed 20261014 - a edição Standard do nft-001 custa 1.009 ETH no cenário `default`.
- Figma do enunciado - não exportado para `captures/`; a composição da tela segue o Figma e não é descrita nesta spec.

---

## Success Criteria

- [ ] Os três cenários do usuário e os três acrescentados passam em Playwright, no cenário determinístico do backend simulado, em Chromium desktop e mobile.
- [ ] Nenhum valor de desconto ou total é calculado no navegador (CUPOM-03).

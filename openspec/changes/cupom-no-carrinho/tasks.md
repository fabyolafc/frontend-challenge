# Tasks

> Antes de começar: as suposições de `design.md` (Perguntas registradas e suposições) não foram confirmadas. Revisar com o responsável, principalmente 1 (pré-requisitos), 3 (texto de cupom inválido) e 4 (idioma da UI).

## 1. Pré-requisitos e contratos

- [ ] 1.1 Verificar se a fatia base do Carrinho, a cotação ou o login já existem no código; se existirem, reaproveitar e riscar as partes correspondentes das tarefas 1.x a 3.x. Verificação: nota no PR dizendo o que foi reaproveitado
- [ ] 1.2 Criar `src/contracts/cart.ts` (`cartSchema` com linhas, `couponCode: string | null`, `version`; `applyCouponRequestSchema`) e `src/contracts/pricing.ts` (`quoteSchema` conforme `docs/contracts/rest.md`), e adicionar `/cart`, `/cart/coupon` e `/quotes` a `apiPaths`. Verificação: teste unitário de parse dos schemas com um exemplo válido e um inválido; `pnpm typecheck`
- [ ] 1.3 Atualizar `docs/contracts/rest.md` (Carrinho e Cotação: schema do `Cart` com `couponCode`, status ✅ das rotas entregues) e a linha "Carrinho + cotação + cupom" de `ARCHITECTURE.md`. Verificação: revisão do diff dos docs

## 2. Backend simulado (cupons, carrinho, cotação)

- [ ] 2.1 Estender `MockState` com `carts` e `coupons`, subir `MOCK_SCHEMA_VERSION` e adicionar os cupons `PDA10` (10%, sem expiração) e `BLACKFRIDAY24` (expirado) às fixtures base. Verificação: teste do `mock-db` que reconstrói o estado e encontra os dois cupons
- [ ] 2.2 Escrever primeiro os testes e depois o `service.ts` do carrinho no mock: aplicar cupom (normaliza `trim` + maiúsculas; válido grava `couponCode` e incrementa `version`; expirado → `COUPON_EXPIRED`; inexistente → `COUPON_INVALID`; recusa não altera o carrinho nem o cupom anterior; vazio → `VALIDATION_FAILED`) e remover cupom. Verificação: `pnpm test:unit` cobrindo cada caso
- [ ] 2.3 Escrever primeiro os testes e depois o `service.ts` da cotação no mock: subtotal pelas linhas, desconto = `EthAmount.percent(subtotal, bp)` do cupom aplicado, taxa de rede 0.002 ETH, total = subtotal − desconto + taxa. Verificação: teste com o carrinho do Contexto: com `PDA10` dá 0.5 / 0.05 / 0.002 / 0.452; sem cupom dá 0.5 / 0 / 0.002 / 0.502
- [ ] 2.4 Criar os handlers `GET /cart`, `PUT /cart/coupon`, `DELETE /cart/coupon` e `POST /quotes` (com `contractJson`, exigindo sessão como o handler de identidade). Verificação: teste do handler devolvendo `422 COUPON_EXPIRED` com o envelope de erro e `401` sem token
- [ ] 2.5 Criar o cenário `cart-coupon` (preço de `nft-001-standard` = 0.25 ETH com disponibilidade ≥ 2, sessão de um usuário das fixtures, carrinho com 2 unidades) e adicionar `mock.signInAs` ao fixture E2E. Verificação: `?scenario=cart-coupon` com o token mostra a sessão em `GET /auth/session`

## 3. Módulos Carrinho e Cotação e tela do carrinho

- [ ] 3.1 Em `src/modules/cart/`: `api.ts` e `queries.ts` (query do carrinho em `['private', userId, 'cart']`, mutations aplicar/remover cupom que gravam o `Cart` devolvido no cache e não alteram nada em erro). Exportar pelo `index.ts`. Verificação: teste unitário das mutations com erro `COUPON_EXPIRED` mantendo o cache; `pnpm lint` sem violação de `CONTEXT_MAP`
- [ ] 3.2 Em `src/modules/pricing/`: `api.ts`, query da cotação com key `['private', userId, 'quote', cart.version]` e a feature `price-summary/` (subtotal, desconto, taxa de rede, total formatados com `EthAmount.format`, skeleton com shimmer). Verificação: teste de componente que renderiza a cotação sem recalcular valores
- [ ] 3.3 Em `src/modules/cart/`: feature `coupon-field/` (input com label, botão aplicar desabilitado com campo vazio e durante o envio, cupom aplicado com botão remover, erro ligado por `aria-describedby` + `aria-invalid`, anúncios via `useAnnounce`; "Este cupom expirou" para `COUPON_EXPIRED`, texto de `COUPON_INVALID` conforme a resposta à pergunta 3). Verificação: teste de componente para os estados vazio, enviando, aplicado e erro
- [ ] 3.4 Trocar o placeholder de `src/routes/cart.tsx` pela composição: linhas do carrinho (somente leitura), `coupon-field` e `price-summary`. Verificação: `pnpm dev` com `?scenario=cart-coupon` mostra total 0.502 ETH

## 4. E2E dos cenários da spec

- [ ] 4.1 Criar `e2e/specs/05-cart-coupon.spec.ts` com um teste por cenário de `specs/cart/coupon/spec.md` (válido, expirado, inválido, expirado com cupom aplicado, refresh com cupom, remover, refresh após remover, acessibilidade), partindo do cenário `cart-coupon` e com relógio controlado. Verificação: `pnpm test:e2e` passa em Chromium desktop e mobile
- [ ] 4.2 Rodar a verificação completa do projeto. Verificação: `pnpm typecheck && pnpm lint && pnpm test:unit && pnpm test:e2e` sem falhas

## Workflow follow-up

- Arquivar a change (`openspec archive cupom-no-carrinho`) depois da revisão, para criar `openspec/specs/cart/coupon/spec.md`.

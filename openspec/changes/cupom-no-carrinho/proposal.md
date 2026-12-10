# Proposal

## Why

O enunciado (`docs/CHALLENGE.md`, seção 3, "Carrinho") exige "aplicar e remover cupom, com tratamento de código inválido ou expirado", e a seção 6 exige um cenário determinístico de "cupom inválido ou expirado". Hoje o contexto Carrinho (`src/modules/cart/`) é só um scaffold: o contrato já reserva `PUT/DELETE /cart/coupon` e os erros `COUPON_INVALID`/`COUPON_EXPIRED`, mas nada os implementa, e a rota `/cart` é um placeholder.

## What Changes

- O colecionador passa a poder aplicar um cupom ao carrinho. Com cupom válido, o resumo de valores mostra o desconto e o total que a cotação devolve, e o cupom aparece como aplicado.
- Cupom expirado ou inválido é recusado pelo servidor: a mensagem aparece junto ao campo do cupom e o resumo de valores não muda.
- O cupom aplicado faz parte do carrinho no servidor (simulado), então continua aplicado depois de recarregar a página.
- O colecionador pode remover o cupom; o resumo de valores volta a desconto 0.
- O backend simulado ganha cupons determinísticos (`PDA10`, válido, 10%; `BLACKFRIDAY24`, expirado) e um cenário reprodutível com o carrinho do Contexto dos cenários (2 unidades da edição Standard de `nft-001` a 0.25 ETH, taxa de rede 0.002 ETH).
- Testes E2E (Playwright) cobrindo os cenários da spec.

Fora do escopo desta change:

- Adicionar, alterar quantidade e remover itens do carrinho, e o merge do carrinho do visitante no login (fatia base do Carrinho).
- Cupom que expira depois de aplicado e a revalidação da cotação no checkout (cotação desatualizada / reconfirmar a cotação), que é da fatia de Pagamento e pedidos.
- Cupom no carrinho do visitante (ver suposições no `design.md`).

## Capabilities

### New Capabilities

- `cart/coupon`: aplicar, manter e remover o cupom do carrinho, e o efeito do cupom no resumo de valores, incluindo a recusa de cupom expirado ou inválido. O caminho segue a pasta do bounded context (`src/modules/cart/`) e o nome de código do termo Cupom (`couponCode` em `docs/DOMINIOS.md`).

### Modified Capabilities

Nenhuma. Não existe nenhuma spec em `openspec/specs/` ainda.

## Impact

- **Contratos** (`src/contracts/`, `docs/contracts/rest.md`): schema zod do `Cart` com `couponCode`, de `PUT /cart/coupon` e `DELETE /cart/coupon`, e do `Quote` (`POST /quotes`), que hoje só estão documentados (⏳).
- **Carrinho** (`src/modules/cart/`): API, queries/mutations do cupom e o campo do cupom na tela do carrinho (`src/routes/cart.tsx`).
- **Cotação** (`src/modules/pricing/`): leitura da cotação e o resumo de valores, consumidos pela tela do carrinho (o contexto Carrinho não calcula desconto nem total).
- **Backend simulado** (`src/mock-server/`): estado de carrinho e cupons, handlers de carrinho/cupom/cotação, cenário determinístico.
- **Testes**: E2E em `e2e/specs/` (seção 9, item 5 do enunciado) e unitários do serviço do mock.
- **Dependências entre fatias**: precisa de um colecionador autenticado e de um carrinho com itens. Login e a fatia base do Carrinho ainda não existem; o `design.md` registra como esta change contorna isso sem invadir essas fatias.
- Nenhuma dependência nova de pacote.

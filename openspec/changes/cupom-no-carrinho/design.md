# Design

## Context

Motivação em `proposal.md` (Why). Estado atual observado no código:

- `src/modules/cart/index.ts` e `src/modules/pricing/index.ts` são scaffolds vazios; `src/routes/cart.tsx` é um `PagePlaceholder`.
- O contrato do cupom existe só em documentação (`docs/contracts/rest.md`, marcado ⏳): `PUT /cart/coupon { code }` → `200 Cart` · `422 COUPON_INVALID | COUPON_EXPIRED`; `DELETE /cart/coupon` → `200 Cart`; `POST /quotes {}` → `200 Quote` com `subtotal, discount, networkFee, total, couponCode`.
- `src/contracts/errors.ts` já tem `COUPON_INVALID` e `COUPON_EXPIRED`. Não há schemas zod de `Cart` nem de `Quote`.
- `ARCHITECTURE.md` (Estado do carrinho, [planejado]): o cupom é parte do carrinho no servidor; subtotal, desconto, taxa e total vêm sempre da cotação; o cliente só formata.
- O backend simulado (`MockState`) não tem carrinho, cupons nem taxa de rede. O preço da edição Standard de `nft-001` vem de um PRNG, não é 0.25 ETH.
- Login (`POST /auth/login`) e a fatia base do Carrinho (adicionar/alterar/remover itens) ainda não existem. O E2E não tem helper para autenticar.
- Regras rígidas (`AGENTS.md`): import entre contextos só por `@/modules/<ctx>`, `CONTEXT_MAP` (`cart → identity`, `pricing → cart, identity`), mocks só em `src/mock-server`, ETH sempre via `EthAmount`.

## Goals / Non-Goals

**Goals:**

- Implementar os requisitos de `specs/cart/coupon/spec.md` ponta a ponta: contrato → mock → módulo → tela → E2E.
- Manter o servidor (simulado) como única fonte de verdade do cupom e dos valores.

**Non-Goals:**

- Fluxo de itens do carrinho (adicionar/alterar/remover), merge do carrinho do visitante, login real.
- Cotação desatualizada, `issues.coupon-expired` e reconfirmar a cotação no checkout.
- Seleção de rede (a taxa de rede no carrinho é a padrão da simulação, ver Decisão 5).

## Decisions

### 1. O cupom é estado do carrinho no servidor; a cotação calcula o desconto

`PUT /cart/coupon` valida o código e grava `couponCode` no carrinho; `DELETE /cart/coupon` limpa. O desconto, o total e a taxa de rede só existem na cotação (`POST /quotes`), que lê o carrinho atual.

- Por quê: é o que o glossário diz (Cupom é o código, Desconto é o valor que a cotação calcula) e o que `ARCHITECTURE.md` já decidiu. A persistência após refresh vem de graça, porque o carrinho é recurso do servidor.
- Alternativa descartada: guardar o cupom em `localStorage` e mandá-lo em cada `POST /quotes`. Duplicaria a fonte de verdade e quebraria o checkout, que cria o pedido a partir da cotação do servidor.

### 2. Cupom recusado não altera o carrinho

Em `422 COUPON_INVALID | COUPON_EXPIRED` o mock não toca o carrinho; o `couponCode` anterior (se houver) continua. O cliente não invalida carrinho nem cotação nesse caso, só mostra o erro no campo.

- Alternativa descartada: limpar o cupom anterior ao tentar outro. Faria o colecionador perder um desconto válido por um erro de digitação.

### 3. Mutations sem atualização otimista; invalidação após sucesso

Aplicar/remover usam `useMutation`; no sucesso, o `Cart` devolvido é gravado no cache do carrinho e a query da cotação é invalidada para buscar a nova. Sem otimismo: o resultado depende de validação no servidor (válido/expirado/inválido) e o total depende da cotação. Durante o envio, o botão fica desabilitado e com `aria-busy`, o que evita aplicar duas vezes.

- A atualização otimista exigida pelo enunciado já está planejada no favorito (`ARCHITECTURE.md`).

### 4. Onde fica cada peça (contextos)

- `src/contracts/cart.ts`: `cartSchema` (linhas + `couponCode: string | null` + `version`) e `applyCouponRequestSchema`. `src/contracts/pricing.ts`: `quoteSchema`. Os paths entram em `apiPaths` (`src/contracts/http.ts`).
- `src/modules/cart/`: `api.ts` (`getCart`, `applyCoupon`, `removeCoupon`), `queries.ts` (query do carrinho e mutations do cupom) e a feature `coupon-field/` (campo, botão aplicar, cupom aplicado com botão remover, erro). Exporta pelo `index.ts`.
- `src/modules/pricing/`: `api.ts` (`createQuote`), `queries.ts` (query da cotação) e a feature `price-summary/` (resumo de valores + skeleton). Pode depender de `cart` pelo `CONTEXT_MAP`.
- `src/routes/cart.tsx` compõe as duas features. A rota é quem liga `cart` e `pricing` na UI, o que respeita o mapa (o `cart` não importa `pricing`). Para invalidar a cotação após a mutation do cupom sem `cart → pricing`, a mutation do cupom recebe um `onSettled` da rota, ou a key da cotação inclui a `version` do carrinho. Escolha: **a key da cotação inclui `cart.version`** (o mock incrementa `version` a cada mudança do carrinho), então qualquer mudança no carrinho gera nova cotação sem acoplar os contextos.
- Query keys: `['private', userId, 'cart']` e `['private', userId, 'quote', cartVersion]`, no padrão planejado em `ARCHITECTURE.md`.
- Mensagens: `COUPON_EXPIRED` → "Este cupom expirou" (texto do cenário). `COUPON_INVALID` → texto a confirmar (ver Perguntas); placeholder proposto "Cupom inválido".
- Acessibilidade: erro em elemento com `id` ligado ao input por `aria-describedby` + `aria-invalid="true"`; anúncio pelo `useAnnounce` existente (`src/shared/a11y`), `assertive` para recusa e `polite` para aplicação/remoção.

### 5. Backend simulado

- `MockState` ganha `carts: Record<userId, CartRecord>` (com `couponCode`, `version`) e `coupons: Record<code, { code, percentBasisPoints, expiresAt }>`. Sobe `MOCK_SCHEMA_VERSION` para descartar snapshots antigos do `localStorage`.
- Fixtures base (todo cenário): `PDA10` (1000 bp, sem expiração) e `BLACKFRIDAY24` (expirado em 2024-11-30T23:59:59Z). Expiração comparada com o relógio do mock, que o Playwright controla.
- Normalização do código: `trim` + maiúsculas antes de comparar; vazio → `422 VALIDATION_FAILED` (o botão já fica desabilitado com campo vazio).
- `service.ts` de `cart` e `pricing` com as regras (testadas com Vitest); handlers só traduzem HTTP. Desconto = `EthAmount.percent(subtotal, bp)`; total = subtotal − desconto + taxa de rede, tudo com `EthAmount`.
- Taxa de rede no carrinho: valor fixo da simulação, 0.002 ETH, enquanto a rede não é escolhida (a rede só é escolhida no pagamento).
- Novo cenário determinístico `cart-coupon`: fixa o preço da edição `nft-001-standard` em 0.25 ETH (disponibilidade ≥ 2), cria uma sessão para um usuário das fixtures e põe no carrinho dele 2 unidades dessa edição. O nome do cenário é técnico e pode mudar.

### 6. Pré-requisitos ausentes (login e fatia base do carrinho)

Esta change não implementa login nem adicionar itens. Para os cenários serem executáveis agora:

- **Sessão**: o cenário `cart-coupon` já cria a sessão; o fixture E2E ganha `mock.signInAs(userId)`, que grava o token do cenário em `localStorage` antes de abrir a página (mesmo mecanismo do ADR-0004). Quando o login existir, o helper pode passar a usar a tela.
- **Carrinho**: só a leitura (`GET /cart`) e as linhas exibidas na tela entram aqui. Itens vêm do cenário. As mutations de itens ficam para a fatia base.
- Se a fatia base do Carrinho já tiver sido entregue quando esta change for aplicada, reaproveitar o que existir em vez de duplicar (tarefa 1.1).

## Risks / Trade-offs

- [O cenário cria sessão sem passar pelo login] → é só fixture de teste no mock; nenhum atalho entra em componentes, hooks ou no cliente HTTP (regra do `AGENTS.md`). Trocar por login real quando a fatia de identidade chegar.
- [`cart.version` na key da cotação cria uma entrada de cache por versão] → `gcTime` de 5 min limpa as antigas; o volume é pequeno.
- [Formatação "0.5" vs "0.50" ETH] → o resumo usa `EthAmount.format`, que corta zeros à direita; os cenários foram escritos com "0.5 ETH", "0 ETH", então batem. Confirmar com o Figma.
- [Texto da UI em pt-BR num app cujo texto atual está em inglês ("Sold out", "Your cart")] → mantido o texto dos cenários; ver Perguntas.
- [Taxa de rede fixa no carrinho pode divergir da taxa no pagamento] → é esperado: mudar de rede muda a cotação, e isso é tratado pela cotação desatualizada no checkout (fora do escopo).

## Migration Plan

Sem migração de dados reais. O aumento de `MOCK_SCHEMA_VERSION` faz o mock descartar o snapshot antigo e reconstruir pelo cenário. Rollback = reverter os commits da change.

## Perguntas registradas e suposições

O fluxo pede perguntar antes de criar a change quando há ambiguidade material. As perguntas abaixo foram feitas e não houve resposta nesta sessão; a change seguiu com a suposição indicada. Se a resposta for diferente, a spec ou as tarefas precisam mudar.

1. **Pré-requisitos**: o cupom deve esperar a fatia base do Carrinho e o login, ou esta change entrega o mínimo para rodar (leitura do carrinho, cotação, sessão por cenário)? _Suposição_: entrega o mínimo (Decisão 6).
2. **Visitante**: o visitante pode aplicar cupom? E o cupom sobrevive ao merge no login? _Suposição_: fora do escopo; a spec cobre só o colecionador, como os cenários.
3. **Texto da mensagem de cupom inválido**: qual é? _Suposição_: "Cupom inválido", a confirmar. A spec exige só que seja distinta da de expirado.
4. **Idioma da UI**: o texto atual da UI está em inglês; "Este cupom expirou" fica em pt-BR? _Suposição_: usar o texto dos cenários como está.
5. **Base do desconto**: 10% sobre o subtotal, sem a taxa de rede? _Suposição_: sim; é o que os números dos cenários mostram (0.05 = 10% de 0.5).
6. **Taxa de rede no carrinho**: de qual rede, se a rede só é escolhida no pagamento? _Suposição_: taxa padrão da simulação, 0.002 ETH.
7. **Trocar de cupom**: aplicar um cupom válido com outro já aplicado substitui o anterior? _Suposição_: sim, um cupom por carrinho (`PUT` substitui).
8. **Maiúsculas/espaços no código**: "pda10 " vale? _Suposição_: sim, normaliza com `trim` + maiúsculas (detalhe menor, não entrou na spec).

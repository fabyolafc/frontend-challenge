# Contratos REST

Prefixo: `/api/v1` (mesma origem). Fonte de verdade: schemas zod em `src/contracts/*.ts`. O cliente valida cada resposta e o mock gera cada resposta com o mesmo schema.

Legenda: ✅ implementado (cliente + mock) · ⏳ definido aqui, implementado com a fatia.

## Convenções

- JSON em UTF-8. Datas em ISO-8601 (UTC).
- **Valores em ETH são strings decimais** (`"1.25"`), com até 18 casas e sem notação exponencial. Quantidades são inteiros.
- Arrays em query string usam chaves repetidas: `?category=art&category=music`.
- Autenticação: `Authorization: Bearer <accessToken>`.
- Listas paginadas: `{ items, page, pageSize, totalItems, totalPages }`.
- Recursos com tempo real carregam `version` (inteiro crescente).

## Erros

Todas as respostas de erro usam o envelope:

```json
{
  "error": {
    "code": "VALIDATION_FAILED",
    "message": "…",
    "retryable": false,
    "fieldErrors": { "email": ["Invalid email"] }
  }
}
```

| HTTP | `code`                              | Quando                                              | `retryable` |
| ---- | ----------------------------------- | --------------------------------------------------- | ----------- |
| 422  | `VALIDATION_FAILED`                 | Corpo/query inválidos; `fieldErrors` por campo      | não         |
| 401  | `UNAUTHENTICATED`                   | Sem token ou token desconhecido                     | não         |
| 401  | `SESSION_EXPIRED`                   | Token válido, porém expirado                        | não         |
| 403  | `FORBIDDEN`                         | Recurso de outro usuário                            | não         |
| 404  | `NOT_FOUND`                         | Recurso inexistente                                 | não         |
| 409  | `EMAIL_TAKEN`                       | Cadastro com e-mail já usado                        | não         |
| 409  | `AVAILABILITY_CONFLICT`             | Quantidade acima da disponibilidade/limite          | não         |
| 409  | `QUOTE_STALE`                       | Preço, taxa, cupom ou estoque mudou desde a cotação | não         |
| 409  | `IDEMPOTENCY_CONFLICT`              | Mesma `Idempotency-Key` com conteúdo diferente      | não         |
| 422  | `COUPON_INVALID` / `COUPON_EXPIRED` | Cupom inexistente / vencido                         | não         |
| 5xx  | `TRANSIENT`                         | Falha temporária                                    | **sim**     |

Falhas sem resposta viram, no cliente, `NETWORK` ou `TIMEOUT` (`retryable`), `CANCELLED` ou `CONTRACT_VIOLATION`.

## Sessão e conta

| Método | Path            | Requisição                                              | Resposta                                                                          | Status |
| ------ | --------------- | ------------------------------------------------------- | --------------------------------------------------------------------------------- | ------ |
| GET    | `/auth/session` | —                                                       | `200 { session: { user, expiresAt } }` · `401 UNAUTHENTICATED \| SESSION_EXPIRED` | ✅     |
| POST   | `/auth/signup`  | `{ name, email, password }`                             | `201 { session, accessToken }` · `409 EMAIL_TAKEN` · `422`                        | ⏳     |
| POST   | `/auth/login`   | `{ email, password }` + header do carrinho de visitante | `200 { session, accessToken }` (carrinho de visitante mesclado) · `401` · `422`   | ⏳     |
| POST   | `/auth/logout`  | —                                                       | `204`                                                                             | ⏳     |

`user = { id, name, email, avatar: ImageRef | null }`

## NFTs

| Método | Path               | Requisição                                                                         | Resposta                                                  | Status |
| ------ | ------------------ | ---------------------------------------------------------------------------------- | --------------------------------------------------------- | ------ |
| GET    | `/nfts`            | `q?, category*?, onlyAvailable?, priceMin?, priceMax?, sort, page, pageSize (≤48)` | `200 Page<NftSummary>` · `422`                            | ✅     |
| GET    | `/nfts/highlights` | —                                                                                  | `200 { items: NftSummary[] }` (até 6, por `featuredRank`) | ✅     |
| GET    | `/nfts/:nftId`     | —                                                                                  | `200 { nft: NftDetail }` · `404 NOT_FOUND`                | ✅     |

- `sort`: `featured | newest | price-asc | price-desc | name-asc` (desempate estável por id).
- `q` busca no nome do NFT e no nome do criador (case-insensitive). Filtros são combinados com E; categorias entre si com OU.
- Faixa de preço aplicada sobre `priceFrom`.

```ts
NftSummary = { id, name, image: ImageRef, creator: { id, name, avatar }, category,
               priceFrom: EthDecimal, available: int, version: int }
NftDetail  = NftSummary & { description, gallery: ImageRef[], tags: string[], mintedAt,
               editions: { id, name, price: EthDecimal, supply, available, maxPerOrder }[] }
ImageRef   = { src, alt, width, height }
```

## Favoritos ⏳

| Método | Path                   | Resposta                      |
| ------ | ---------------------- | ----------------------------- |
| GET    | `/me/favorites`        | `200 { items: NftSummary[] }` |
| PUT    | `/me/favorites/:nftId` | `204` (idempotente)           |
| DELETE | `/me/favorites/:nftId` | `204` (idempotente)           |

## Carrinho ⏳

| Método | Path                  | Requisição                       | Resposta                                            |
| ------ | --------------------- | -------------------------------- | --------------------------------------------------- |
| GET    | `/cart`               | —                                | `200 Cart`                                          |
| POST   | `/cart/items`         | `{ nftId, editionId, quantity }` | `200 Cart` · `409 AVAILABILITY_CONFLICT`            |
| PATCH  | `/cart/items/:lineId` | `{ quantity }`                   | `200 Cart` · `409`                                  |
| DELETE | `/cart/items/:lineId` | —                                | `200 Cart`                                          |
| PUT    | `/cart/coupon`        | `{ code }`                       | `200 Cart` · `422 COUPON_INVALID \| COUPON_EXPIRED` |
| DELETE | `/cart/coupon`        | —                                | `200 Cart`                                          |

Visitante: header `X-Guest-Cart` com o token devolvido na primeira mutação.

## Cotação ⏳

`POST /quotes` com `{}` (usa o carrinho atual) responde `200 Quote`:

```ts
Quote = { id, version, lines: { lineId, nftId, editionId, quantity, unitPrice, lineTotal, available }[],
          subtotal, discount, networkFee, total, couponCode: string | null,
          issues: { lineId, kind: 'price-changed' | 'insufficient-stock' | 'sold-out' | 'coupon-expired' }[],
          expiresAt }
```

## Rascunho do checkout ✅ (mínimo, ADR-0008)

| Método | Path              | Requisição | Resposta                                                                                |
| ------ | ----------------- | ---------- | --------------------------------------------------------------------------------------- |
| GET    | `/checkout/draft` | —          | `200 { draft: CheckoutDraft }` · `401` · `404 NOT_FOUND` (nenhum checkout em andamento) |

```ts
CheckoutDraft = { quote: Quote, wallet: Wallet, network, collector: { name, email } }
```

Endpoint **mínimo de leitura** do recorte "envio idempotente do pedido" ([ADR-0008](../adr/0008-envio-idempotente-do-pedido.md)): carrinho, cotação, carteiras e dados do colecionador ainda não existem como fatias, então os cenários da simulação já trazem esse rascunho pronto e a revisão do checkout só o lê. Deve ser substituído (ou passar a ser montado a partir de `/cart`, `/quotes` e `/me/wallets`) quando essas fatias chegarem. Nas linhas da `Quote`, `nftName` e `editionName` são rótulos de exibição (acréscimo ao `Quote` abaixo).

## Pedidos

| Método | Path               | Requisição                                                                                 | Resposta                                                                                                                | Status |
| ------ | ------------------ | ------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------- | ------ |
| POST   | `/orders`          | header `Idempotency-Key`; `{ quoteId, quoteVersion, walletId, network, collector, lines }` | `201 Order` (novo) · `200 Order` (mesma tentativa) · `409 QUOTE_STALE \| IDEMPOTENCY_CONFLICT \| AVAILABILITY_CONFLICT` | ✅     |
| GET    | `/orders/:orderId` | —                                                                                          | `200 Order` · `403` · `404`                                                                                             | ⏳     |

- `lines = { nftId, editionId, quantity }[]`: itens e quantidades da cotação revisada (o "conteúdo" da tentativa inclui os itens, ADR-0008 item 1). Se não baterem com a cotação, `409 QUOTE_STALE`.
- `collector = { name, email }`.
- **Idempotência** (por colecionador + chave): mesma chave e mesmo conteúdo (`quoteId`, `quoteVersion`, `walletId`, `network`, `collector`, `lines`) devolvem o mesmo pedido com `200`, sem criar outro e sem consumir disponibilidade; mesma chave e conteúdo diferente responde `409 IDEMPOTENCY_CONFLICT` e não cria pedido. Sem o header, `422 VALIDATION_FAILED`.
- Nos cenários atuais a simulação resolve o pagamento antes de responder: a resposta já traz `confirmed` (disponibilidade consumida, `nft.updated` emitido) ou `rejected` (disponibilidade intacta).

`Order = { id, status: 'pending' | 'confirmed' | 'rejected', version, quoteId, lines: { nftId, editionId, quantity, unitPrice, lineTotal }[], subtotal, discount, networkFee, total, walletId, network, rejectionReason, createdAt }`.

⏳ `receipt: Receipt | null` entra com a fatia do recibo (E6). O `Receipt` é um snapshot (itens, preços, desconto, taxa, total, `txHash`, `explorerUrl`) e nunca é recalculado.

## Perfil ⏳

| Método | Path           | Requisição                         | Resposta              |
| ------ | -------------- | ---------------------------------- | --------------------- |
| GET    | `/me/profile`  | —                                  | `200 Profile`         |
| PATCH  | `/me/profile`  | `{ name?, bio?, … }`               | `200 Profile` · `422` |
| PUT    | `/me/avatar`   | `{ dataUrl }` (imagem ≤ 1 MB)      | `200 Profile` · `422` |
| PUT    | `/me/password` | `{ currentPassword, newPassword }` | `204` · `422`         |

## Carteiras ⏳

| Método | Path                            | Requisição                                                    | Resposta                                                                     |
| ------ | ------------------------------- | ------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| GET    | `/me/wallets`                   | —                                                             | `200 { items: Wallet[] }`                                                    |
| POST   | `/me/wallets`                   | `{ label, address, network, role: 'primary' \| 'secondary' }` | `201 Wallet` · `422` · `409`                                                 |
| PATCH  | `/me/wallets/:walletId`         | campos parciais                                               | `200 Wallet`                                                                 |
| POST   | `/me/wallets/:walletId/connect` | `{ network }`                                                 | `200 { connection: 'connected' }` · `409` (recusada pela carteira, simulado) |

## Controle do mock (fora do produto)

`/__mock/state`, `/__mock/reset`, `/__mock/nfts/:nftId`, `/__mock/orders`, `/__mock/realtime/drop`, `/__mock/realtime/replay`. Ver o [README](../../README.md#mocks-e-cenários).

import type { ImageRef } from '@/contracts/http'
import type { NftCategory } from '@/contracts/catalog'

/**
 * The simulated backend's own model. Plain strings/numbers (JSON-safe for
 * persistence); responses are shaped and validated through the contracts.
 */
export type CreatorRecord = { id: string; name: string; avatar: ImageRef }

export type EditionRecord = {
  id: string
  name: string
  price: string
  supply: number
  available: number
  maxPerOrder: number
}

export type NftRecord = {
  id: string
  name: string
  description: string
  category: NftCategory
  creatorId: string
  image: ImageRef
  gallery: Array<ImageRef>
  tags: Array<string>
  mintedAt: string
  featuredRank: number | null
  editions: Array<EditionRecord>
  /** Bumped on every price/availability change; carried by nft.updated. */
  version: number
}

export type UserRecord = {
  id: string
  name: string
  email: string
  avatar: ImageRef | null
}

export type SessionRecord = { token: string; userId: string; expiresAt: string }

export type WalletRecord = {
  id: string
  userId: string
  label: string
  address: string
  network: string
  role: 'primary' | 'secondary'
}

export type QuoteLineRecord = {
  lineId: string
  nftId: string
  editionId: string
  quantity: number
  unitPrice: string
  lineTotal: string
}

export type QuoteRecord = {
  id: string
  version: number
  userId: string
  lines: Array<QuoteLineRecord>
  subtotal: string
  discount: string
  networkFee: string
  total: string
  couponCode: string | null
  expiresAt: string
}

export type CollectorDataRecord = { name: string; email: string }

/** The checkout review prepared by a scenario (cart + quote + wallet + network + collector data). */
export type CheckoutDraftRecord = {
  userId: string
  quoteId: string
  walletId: string
  network: string
  collector: CollectorDataRecord
}

export type OrderLineRecord = {
  nftId: string
  editionId: string
  quantity: number
  unitPrice: string
  lineTotal: string
}

export type OrderRecord = {
  id: string
  userId: string
  idempotencyKey: string
  status: 'pending' | 'confirmed' | 'rejected'
  version: number
  quoteId: string
  lines: Array<OrderLineRecord>
  subtotal: string
  discount: string
  networkFee: string
  total: string
  walletId: string
  network: string
  rejectionReason: string | null
  createdAt: string
}

/** What one Idempotency-Key already produced, and the content it was sent with. */
export type IdempotencyRecord = { orderId: string; fingerprint: string }

export const MOCK_SCHEMA_VERSION = 2

export type MockState = {
  schemaVersion: typeof MOCK_SCHEMA_VERSION
  scenarioId: string
  creators: Record<string, CreatorRecord>
  nfts: Record<string, NftRecord>
  users: Record<string, UserRecord>
  sessions: Record<string, SessionRecord>
  wallets: Record<string, WalletRecord>
  quotes: Record<string, QuoteRecord>
  /** Keyed by user id. */
  checkoutDrafts: Record<string, CheckoutDraftRecord>
  orders: Record<string, OrderRecord>
  /** Keyed by `${userId}:${idempotencyKey}`. */
  idempotency: Record<string, IdempotencyRecord>
  /** Idempotency-Key of every POST /orders that reached the handler (null = header missing). */
  orderRequestKeys: Array<string | null>
  orderSeq: number
  /** How many times each scenario fault fired (persisted so refresh keeps determinism). */
  faultUses: Record<string, number>
  eventSeq: number
}

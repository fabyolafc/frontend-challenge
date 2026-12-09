import type { z } from 'zod'
import type { checkoutDraftSchema } from '@/contracts/checkout'
import type { CreateOrderRequest, orderSchema } from '@/contracts/orders'
import type { MockState, OrderRecord } from '../../db/state'
import { updateEditions } from '../catalog/service'

type DraftBody = z.input<typeof checkoutDraftSchema>
type OrderBody = z.input<typeof orderSchema>
type NftUpdate = NonNullable<ReturnType<typeof updateEditions>>

/** How the simulated payment resolves (decided by the scenario). */
export type PaymentOutcome = 'confirmed' | 'rejected'

const REJECTION_REASON = 'Payment declined by the simulated network'

/** The checkout review prepared for this collector, shaped for the contract. */
export function readCheckoutDraft(state: MockState, userId: string): DraftBody | null {
  const draft = state.checkoutDrafts[userId]
  if (!draft) return null
  const quote = state.quotes[draft.quoteId]
  const wallet = state.wallets[draft.walletId]
  if (!quote || !wallet) return null
  return {
    quote: {
      id: quote.id,
      version: quote.version,
      lines: quote.lines.map((line) => {
        const nft = state.nfts[line.nftId]
        const edition = nft?.editions.find((candidate) => candidate.id === line.editionId)
        return {
          ...line,
          nftName: nft?.name ?? line.nftId,
          editionName: edition?.name ?? line.editionId,
          available: edition?.available ?? 0,
        }
      }),
      subtotal: quote.subtotal,
      discount: quote.discount,
      networkFee: quote.networkFee,
      total: quote.total,
      couponCode: quote.couponCode,
      issues: [],
      expiresAt: quote.expiresAt,
    },
    wallet: {
      id: wallet.id,
      label: wallet.label,
      address: wallet.address,
      network: wallet.network,
      role: wallet.role,
    },
    network: draft.network,
    collector: draft.collector,
  }
}

/**
 * "Same content" of a purchase attempt (ADR-0008, item 1): items, quote,
 * wallet, network and collector data. Line order does not matter.
 */
export function orderFingerprint(request: CreateOrderRequest): string {
  const lines = [...request.lines]
    .sort((a, b) => a.nftId.localeCompare(b.nftId) || a.editionId.localeCompare(b.editionId))
    .map(({ nftId, editionId, quantity }) => [nftId, editionId, quantity])
  return JSON.stringify([
    request.quoteId,
    request.quoteVersion,
    request.walletId,
    request.network,
    request.collector.name,
    request.collector.email,
    lines,
  ])
}

export type SubmitOrderResult =
  | { kind: 'created'; order: OrderRecord; nftUpdates: Array<NftUpdate> }
  | { kind: 'replayed'; order: OrderRecord }
  | { kind: 'idempotency-conflict' }
  | { kind: 'quote-stale' }
  | { kind: 'invalid-wallet' }
  | { kind: 'unavailable' }

function sameLines(quoteLines: OrderRecord['lines'], request: CreateOrderRequest): boolean {
  if (quoteLines.length !== request.lines.length) return false
  return quoteLines.every((line) =>
    request.lines.some(
      (candidate) =>
        candidate.nftId === line.nftId &&
        candidate.editionId === line.editionId &&
        candidate.quantity === line.quantity,
    ),
  )
}

/**
 * POST /orders. The Idempotency-Key is the source of idempotency: a key
 * already used answers the same order (same content) or a conflict
 * (different content) and never creates or consumes anything. A new key
 * creates the order and resolves the simulated payment before answering.
 */
export function submitOrder(
  draft: MockState,
  input: {
    userId: string
    idempotencyKey: string
    request: CreateOrderRequest
    outcome: PaymentOutcome
    now: string
  },
): SubmitOrderResult {
  const { userId, idempotencyKey, request, outcome, now } = input
  const scopedKey = `${userId}:${idempotencyKey}`
  const fingerprint = orderFingerprint(request)

  const previous = draft.idempotency[scopedKey]
  if (previous) {
    const order = draft.orders[previous.orderId]
    if (previous.fingerprint !== fingerprint || !order) return { kind: 'idempotency-conflict' }
    return { kind: 'replayed', order }
  }

  const quote = draft.quotes[request.quoteId]
  if (
    !quote ||
    quote.userId !== userId ||
    quote.version !== request.quoteVersion ||
    !sameLines(quote.lines, request)
  ) {
    return { kind: 'quote-stale' }
  }
  const wallet = draft.wallets[request.walletId]
  if (!wallet || wallet.userId !== userId || wallet.network !== request.network) {
    return { kind: 'invalid-wallet' }
  }
  for (const line of quote.lines) {
    const edition = draft.nfts[line.nftId]?.editions.find(
      (candidate) => candidate.id === line.editionId,
    )
    if (!edition || edition.available < line.quantity) return { kind: 'unavailable' }
  }

  draft.orderSeq += 1
  const order: OrderRecord = {
    id: `order-${String(draft.orderSeq).padStart(4, '0')}`,
    userId,
    idempotencyKey,
    status: 'pending',
    version: 1,
    quoteId: quote.id,
    lines: quote.lines.map(({ nftId, editionId, quantity, unitPrice, lineTotal }) => ({
      nftId,
      editionId,
      quantity,
      unitPrice,
      lineTotal,
    })),
    subtotal: quote.subtotal,
    discount: quote.discount,
    networkFee: quote.networkFee,
    total: quote.total,
    walletId: wallet.id,
    network: request.network,
    rejectionReason: null,
    createdAt: now,
  }

  // The scenarios resolve the payment before answering (ADR-0008, item 7).
  const nftUpdates: Array<NftUpdate> = []
  if (outcome === 'confirmed') {
    for (const line of order.lines) {
      const edition = draft.nfts[line.nftId]!.editions.find(
        (candidate) => candidate.id === line.editionId,
      )!
      const update = updateEditions(draft, line.nftId, [
        { id: line.editionId, available: edition.available - line.quantity },
      ])
      if (update) nftUpdates.push(update)
    }
    order.status = 'confirmed'
  } else {
    order.status = 'rejected'
    order.rejectionReason = REJECTION_REASON
  }
  order.version += 1

  draft.orders[order.id] = order
  draft.idempotency[scopedKey] = { orderId: order.id, fingerprint }
  return { kind: 'created', order, nftUpdates }
}

export function toOrderBody(order: OrderRecord): OrderBody {
  return {
    id: order.id,
    status: order.status,
    version: order.version,
    quoteId: order.quoteId,
    lines: order.lines,
    subtotal: order.subtotal,
    discount: order.discount,
    networkFee: order.networkFee,
    total: order.total,
    walletId: order.walletId,
    network: order.network,
    rejectionReason: order.rejectionReason,
    createdAt: order.createdAt,
  }
}

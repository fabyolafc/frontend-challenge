import type { CheckoutDraft } from '@/contracts/checkout'
import { TERMINAL_ORDER_STATUSES, type CreateOrderRequest, type Order } from '@/contracts/orders'
import type { ApiError } from '@/shared/http'

/**
 * One purchase attempt = one Idempotency-Key (ADR-0008). The key and the
 * content sent with it live together while the attempt is open.
 */
export type PurchaseAttempt = { readonly key: string; readonly request: CreateOrderRequest }

/** The content of the attempt: items, quote, wallet, network and collector data. */
export function toOrderRequest(draft: CheckoutDraft): CreateOrderRequest {
  return {
    quoteId: draft.quote.id,
    quoteVersion: draft.quote.version,
    walletId: draft.wallet.id,
    network: draft.network,
    collector: { name: draft.collector.name, email: draft.collector.email },
    lines: draft.quote.lines.map(({ nftId, editionId, quantity }) => ({
      nftId,
      editionId,
      quantity,
    })),
  }
}

/**
 * The key is created on the first submission. While the attempt is open,
 * every submission keeps that key: if the content changed, the server answers
 * IDEMPOTENCY_CONFLICT instead of creating a second order.
 */
export function nextSubmission(
  open: PurchaseAttempt | null,
  request: CreateOrderRequest,
  createKey: () => string,
): PurchaseAttempt {
  return { key: open ? open.key : createKey(), request }
}

/** The attempt ends (and its key is dropped) only when the order is confirmed or rejected. */
export function afterOrder(
  open: PurchaseAttempt,
  order: Pick<Order, 'status'>,
): PurchaseAttempt | null {
  return TERMINAL_ORDER_STATUSES.has(order.status) ? null : open
}

/**
 * Timeout, connection failure or a transient server error: the outcome is
 * unknown, so the collector may resend the same attempt (manually; never
 * automatically).
 */
export function canRetrySubmission(error: ApiError): boolean {
  return error.retryable
}

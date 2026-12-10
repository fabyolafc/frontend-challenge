/**
 * Bounded context: Checkout & Orders (Pagamento e pedidos).
 *
 * Owns the CheckoutDraft, the checkout state machine, idempotent order
 * submission, pending/confirmed/rejected recovery and the Receipt snapshot.
 * Reacts to `order.updated`.
 *
 * Status: checkout review (read-only draft from the API) and idempotent
 * order submission (ADR-0008). The rest lands with the checkout slice.
 */
export { ORDER_SUBMISSION_TIMEOUT_MS } from './api'
export { submissionErrorMessage, useOrderSubmission } from './order-submission/use-order-submission'
export { checkoutKeys, checkoutQueries } from './queries'
export type { CheckoutDraft } from '@/contracts/checkout'
export type { Order, OrderStatus } from '@/contracts/orders'

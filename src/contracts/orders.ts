import { z } from 'zod'
import { EditionId, NftId, OrderId, QuoteId, WalletId, ethDecimalSchema } from '@/shared/kernel'
import { networkSchema } from './wallets'

/** `confirmed` and `rejected` are terminal: an order never leaves them. */
export const ORDER_STATUSES = ['pending', 'confirmed', 'rejected'] as const
export const orderStatusSchema = z.enum(ORDER_STATUSES)
export type OrderStatus = z.infer<typeof orderStatusSchema>

export const TERMINAL_ORDER_STATUSES: ReadonlySet<OrderStatus> = new Set(['confirmed', 'rejected'])

/**
 * Identifies one purchase attempt. Every submission of the same attempt
 * carries the same key: same key + same content answers the same order,
 * same key + different content answers 409 IDEMPOTENCY_CONFLICT.
 */
export const IDEMPOTENCY_KEY_HEADER = 'Idempotency-Key'

export const orderCollectorSchema = z.object({
  name: z.string().min(1),
  email: z.email(),
})
export type OrderCollector = z.infer<typeof orderCollectorSchema>

/** Items and quantities the collector is buying, as shown in the reviewed quote. */
export const orderRequestLineSchema = z.object({
  nftId: NftId,
  editionId: EditionId,
  quantity: z.number().int().min(1),
})

/** POST /orders body (with the Idempotency-Key header). */
export const createOrderRequestSchema = z.object({
  quoteId: QuoteId,
  quoteVersion: z.number().int().min(1),
  walletId: WalletId,
  network: networkSchema,
  collector: orderCollectorSchema,
  lines: z.array(orderRequestLineSchema).min(1),
})
export type CreateOrderRequest = z.infer<typeof createOrderRequestSchema>

export const orderLineSchema = z.object({
  nftId: NftId,
  editionId: EditionId,
  quantity: z.number().int().min(1),
  unitPrice: ethDecimalSchema,
  lineTotal: ethDecimalSchema,
})

/**
 * POST /orders → 201 Order (new) | 200 Order (same attempt). The receipt
 * snapshot lands with the receipt slice; amounts here are the order's own.
 */
export const orderSchema = z.object({
  id: OrderId,
  status: orderStatusSchema,
  version: z.number().int().min(1),
  quoteId: QuoteId,
  lines: z.array(orderLineSchema).min(1),
  subtotal: ethDecimalSchema,
  discount: ethDecimalSchema,
  networkFee: ethDecimalSchema,
  total: ethDecimalSchema,
  walletId: WalletId,
  network: networkSchema,
  rejectionReason: z.string().nullable(),
  createdAt: z.iso.datetime(),
})
export type Order = z.infer<typeof orderSchema>

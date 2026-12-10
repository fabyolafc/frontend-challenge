import { z } from 'zod'
import { orderCollectorSchema } from './orders'
import { quoteSchema } from './pricing'
import { networkSchema, walletSchema } from './wallets'

/**
 * What the checkout review shows before the order is submitted: the quote of
 * the current cart, the chosen wallet and network, and the collector data.
 */
export const checkoutDraftSchema = z.object({
  quote: quoteSchema,
  wallet: walletSchema,
  network: networkSchema,
  collector: orderCollectorSchema,
})
export type CheckoutDraft = z.infer<typeof checkoutDraftSchema>

/** GET /checkout/draft → 200 { draft } | 401 | 404 NOT_FOUND (no checkout in progress) */
export const checkoutDraftResponseSchema = z.object({ draft: checkoutDraftSchema })

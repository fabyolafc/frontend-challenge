import { z } from 'zod'
import { CartLineId, EditionId, NftId, QuoteId, ethDecimalSchema } from '@/shared/kernel'

export const QUOTE_ISSUE_KINDS = [
  'price-changed',
  'insufficient-stock',
  'sold-out',
  'coupon-expired',
] as const

/**
 * One cart line as the API priced it. `nftName` / `editionName` are display
 * labels so the checkout review does not need a catalog lookup per line.
 */
export const quoteLineSchema = z.object({
  lineId: CartLineId,
  nftId: NftId,
  nftName: z.string(),
  editionId: EditionId,
  editionName: z.string(),
  quantity: z.number().int().min(1),
  unitPrice: ethDecimalSchema,
  lineTotal: ethDecimalSchema,
  available: z.number().int().min(0),
})
export type QuoteLine = z.infer<typeof quoteLineSchema>

/** The API's answer for the current cart: the reference used to close the order. */
export const quoteSchema = z.object({
  id: QuoteId,
  version: z.number().int().min(1),
  lines: z.array(quoteLineSchema).min(1),
  subtotal: ethDecimalSchema,
  discount: ethDecimalSchema,
  networkFee: ethDecimalSchema,
  total: ethDecimalSchema,
  couponCode: z.string().nullable(),
  issues: z.array(z.object({ lineId: CartLineId, kind: z.enum(QUOTE_ISSUE_KINDS) })),
  expiresAt: z.iso.datetime(),
})
export type Quote = z.infer<typeof quoteSchema>

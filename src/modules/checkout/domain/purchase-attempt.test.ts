import { describe, expect, it } from 'vitest'
import { checkoutDraftSchema, type CheckoutDraft } from '@/contracts/checkout'
import { ApiError } from '@/shared/http'
import {
  afterOrder,
  canRetrySubmission,
  nextSubmission,
  toOrderRequest,
  type PurchaseAttempt,
} from './purchase-attempt'

const draft: CheckoutDraft = checkoutDraftSchema.parse({
  quote: {
    id: 'quote-001',
    version: 1,
    lines: [
      {
        lineId: 'line-001',
        nftId: 'nft-006',
        nftName: 'Liquid Horizon',
        editionId: 'nft-006-limited',
        editionName: 'Limited',
        quantity: 2,
        unitPrice: '3',
        lineTotal: '6',
        available: 4,
      },
    ],
    subtotal: '6',
    discount: '0',
    networkFee: '0.0042',
    total: '6.0042',
    couponCode: null,
    issues: [],
    expiresAt: '2099-12-31T23:59:59.000Z',
  },
  wallet: {
    id: 'wallet-001',
    label: 'Main wallet',
    address: '0xabc',
    network: 'ethereum',
    role: 'primary',
  },
  network: 'ethereum',
  collector: { name: 'Ana Lima', email: 'ana.lima@example.com' },
})

let keys = 0
const createKey = () => `key-${++keys}`

describe('purchase attempt', () => {
  it('builds the order request from the reviewed draft (items, quote, wallet, network)', () => {
    expect(toOrderRequest(draft)).toEqual({
      quoteId: 'quote-001',
      quoteVersion: 1,
      walletId: 'wallet-001',
      network: 'ethereum',
      collector: { name: 'Ana Lima', email: 'ana.lima@example.com' },
      lines: [{ nftId: 'nft-006', editionId: 'nft-006-limited', quantity: 2 }],
    })
  })

  it('the first submission opens an attempt with a new key', () => {
    const attempt = nextSubmission(null, toOrderRequest(draft), createKey)
    expect(attempt.key).toMatch(/^key-/)
    expect(attempt.request).toEqual(toOrderRequest(draft))
  })

  it('while an attempt is open, the next submission keeps its key (even if content changed)', () => {
    const open = nextSubmission(null, toOrderRequest(draft), createKey)
    const changed = { ...toOrderRequest(draft), network: 'polygon' }
    const next = nextSubmission(open, changed, createKey)
    expect(next.key).toBe(open.key)
    expect(next.request).toBe(changed)
  })

  it('ends the attempt only on a terminal order', () => {
    const open: PurchaseAttempt = nextSubmission(null, toOrderRequest(draft), createKey)
    expect(afterOrder(open, { status: 'pending' })).toBe(open)
    expect(afterOrder(open, { status: 'confirmed' })).toBeNull()
    expect(afterOrder(open, { status: 'rejected' })).toBeNull()
  })

  it('offers "try again" only for failures where the outcome is unknown or transient', () => {
    expect(canRetrySubmission(new ApiError('TIMEOUT', 'x', { retryable: true }))).toBe(true)
    expect(canRetrySubmission(new ApiError('NETWORK', 'x', { retryable: true }))).toBe(true)
    expect(canRetrySubmission(new ApiError('TRANSIENT', 'x', { retryable: true }))).toBe(true)
    expect(canRetrySubmission(new ApiError('IDEMPOTENCY_CONFLICT', 'x'))).toBe(false)
    expect(canRetrySubmission(new ApiError('QUOTE_STALE', 'x'))).toBe(false)
  })
})

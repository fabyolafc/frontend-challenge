import { describe, expect, it } from 'vitest'
import { createOrderRequestSchema, type CreateOrderRequest } from '@/contracts/orders'
import type { MockState } from '../../db/state'
import { buildInitialState } from '../../fixtures'
import { CHECKOUT_COLLECTOR } from '../../fixtures/checkout'
import { getScenario } from '../../scenarios/scenarios'
import { readCheckoutDraft, submitOrder, type PaymentOutcome } from './service'

const NOW = '2026-12-09T12:00:00.000Z'
const { userId } = CHECKOUT_COLLECTOR

function stateFor(scenarioId: string): MockState {
  return buildInitialState(getScenario(scenarioId))
}

/** The request the checkout review would send for the prepared draft. */
function requestFromDraft(state: MockState, quantity?: number): CreateOrderRequest {
  const draft = readCheckoutDraft(state, userId)
  if (!draft) throw new Error('no draft')
  return createOrderRequestSchema.parse({
    quoteId: draft.quote.id,
    quoteVersion: draft.quote.version,
    walletId: draft.wallet.id,
    network: draft.network,
    collector: draft.collector,
    lines: draft.quote.lines.map(({ nftId, editionId, quantity: q }) => ({
      nftId,
      editionId,
      quantity: quantity ?? q,
    })),
  })
}

function submit(
  state: MockState,
  idempotencyKey: string,
  request: CreateOrderRequest,
  outcome: PaymentOutcome = 'confirmed',
) {
  return submitOrder(state, { userId, idempotencyKey, request, outcome, now: NOW })
}

const limited = (state: MockState) =>
  state.nfts['nft-006']!.editions.find((edition) => edition.id === 'nft-006-limited')!

describe('checkout service: idempotent order submission', () => {
  it('prepares a draft of 2 Limited units at 3 ETH (subtotal 6 ETH)', () => {
    const draft = readCheckoutDraft(stateFor('payment-confirmed'), userId)
    expect(draft?.quote.subtotal).toBe('6')
    expect(draft?.quote.lines).toMatchObject([{ quantity: 2, unitPrice: '3', lineTotal: '6' }])
    expect(readCheckoutDraft(stateFor('default'), userId)).toBeNull()
  })

  it('creates a confirmed order and consumes availability once', () => {
    const state = stateFor('payment-confirmed')
    const before = limited(state).available
    const result = submit(state, 'attempt-1', requestFromDraft(state))

    expect(result.kind).toBe('created')
    if (result.kind !== 'created') return
    expect(result.order).toMatchObject({ status: 'confirmed', subtotal: '6', version: 2 })
    expect(limited(state).available).toBe(before - 2)
    expect(result.nftUpdates).toHaveLength(1)
  })

  it('same key + same content returns the same order without consuming availability again', () => {
    const state = stateFor('payment-confirmed')
    const request = requestFromDraft(state)
    const first = submit(state, 'attempt-1', request)
    const availableAfterFirst = limited(state).available
    const second = submit(state, 'attempt-1', structuredClone(request))

    expect(second.kind).toBe('replayed')
    if (first.kind !== 'created' || second.kind !== 'replayed') return
    expect(second.order.id).toBe(first.order.id)
    expect(Object.keys(state.orders)).toHaveLength(1)
    expect(limited(state).available).toBe(availableAfterFirst)
  })

  it('same key + different content is an idempotency conflict and creates nothing', () => {
    const state = stateFor('payment-confirmed')
    const before = limited(state).available
    submit(state, 'tentativa-001', requestFromDraft(state))
    const conflict = submit(state, 'tentativa-001', requestFromDraft(state, 1))

    expect(conflict.kind).toBe('idempotency-conflict')
    expect(Object.values(state.orders)).toMatchObject([{ subtotal: '6' }])
    expect(limited(state).available).toBe(before - 2)
  })

  it('keys are scoped per collector and a new key is a new attempt', () => {
    const state = stateFor('payment-confirmed')
    submit(state, 'attempt-1', requestFromDraft(state))
    expect(submit(state, 'attempt-2', requestFromDraft(state)).kind).toBe('created')
    expect(Object.keys(state.orders)).toHaveLength(2)
  })

  it('a rejected payment keeps availability untouched', () => {
    const state = stateFor('payment-rejected')
    const before = limited(state).available
    const result = submit(state, 'attempt-1', requestFromDraft(state), 'rejected')

    expect(result.kind).toBe('created')
    if (result.kind !== 'created') return
    expect(result.order.status).toBe('rejected')
    expect(result.order.rejectionReason).not.toBeNull()
    expect(result.nftUpdates).toHaveLength(0)
    expect(limited(state).available).toBe(before)
  })

  it('lines that do not match the quote are a stale quote (new key)', () => {
    const state = stateFor('payment-confirmed')
    expect(submit(state, 'attempt-1', requestFromDraft(state, 1)).kind).toBe('quote-stale')
    expect(state.orders).toEqual({})
  })

  it('refuses when the edition no longer has enough availability', () => {
    const state = stateFor('payment-confirmed')
    limited(state).available = 1
    expect(submit(state, 'attempt-1', requestFromDraft(state)).kind).toBe('unavailable')
    expect(state.orders).toEqual({})
  })

  it('timeout scenario: the Unique edition (49.5 ETH, availability 1) ends at 0 after one order', () => {
    const state = stateFor('order-timeout-after-create')
    const unique = () =>
      state.nfts['nft-006']!.editions.find((edition) => edition.id === 'nft-006-unique')!
    expect(unique().available).toBe(1)
    const request = requestFromDraft(state)
    const first = submit(state, 'attempt-1', request)
    const retry = submit(state, 'attempt-1', request)

    expect(first.kind).toBe('created')
    expect(retry.kind).toBe('replayed')
    if (retry.kind !== 'replayed') return
    expect(retry.order).toMatchObject({ status: 'confirmed', subtotal: '49.5' })
    expect(unique().available).toBe(0)
  })
})

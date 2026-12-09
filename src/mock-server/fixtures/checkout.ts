import { EthAmount, type EthDecimal } from '@/shared/kernel'
import type { MockState } from '../db/state'

/**
 * Pre-condition of the order-submission scenarios (ADR-0008): login, cart,
 * quote and wallets are other slices, so these scenarios start with a
 * collector already signed in and a checkout ready to be reviewed.
 */
export const CHECKOUT_COLLECTOR = {
  userId: 'user-checkout-001',
  /** Bearer token of the prepared session (E2E stores it as the app would after login). */
  token: 'session-checkout-001',
  name: 'Ana Lima',
  email: 'ana.lima@example.com',
} as const

const SESSION_EXPIRES_AT = '2099-12-31T23:59:59.000Z'
const QUOTE_EXPIRES_AT = '2099-12-31T23:59:59.000Z'
const WALLET_ID = 'wallet-001'
const NETWORK = 'ethereum'
/** Simulated network fee for the prepared quote (open question 11: real fee per network is undefined). */
const NETWORK_FEE = EthAmount.parse('0.0042')

export type CheckoutFixture = {
  nftId: string
  editionId: string
  unitPrice: string
  available: number
  quantity: number
}

/** Session + wallet + one-line quote + checkout draft for `CHECKOUT_COLLECTOR`. */
export function prepareCheckout(state: MockState, fixture: CheckoutFixture) {
  const nft = state.nfts[fixture.nftId]
  const edition = nft?.editions.find((candidate) => candidate.id === fixture.editionId)
  if (!nft || !edition) throw new Error(`Fixture error: ${fixture.editionId} not found`)

  const unitPrice = EthAmount.parse(fixture.unitPrice)
  edition.price = unitPrice
  edition.available = fixture.available
  edition.supply = Math.max(edition.supply, fixture.available)

  const { userId, token, name, email } = CHECKOUT_COLLECTOR
  state.users[userId] = { id: userId, name, email, avatar: null }
  state.sessions[token] = { token, userId, expiresAt: SESSION_EXPIRES_AT }
  state.wallets[WALLET_ID] = {
    id: WALLET_ID,
    userId,
    label: 'Main wallet',
    address: '0x5E1f0c3A9b2D4e6F8a0B1c2D3e4F5a6B7c8D9e0F',
    network: NETWORK,
    role: 'primary',
  }

  const lineTotal = EthAmount.mul(unitPrice, fixture.quantity)
  const subtotal: EthDecimal = lineTotal
  const quoteId = 'quote-001'
  state.quotes[quoteId] = {
    id: quoteId,
    version: 1,
    userId,
    lines: [
      {
        lineId: 'line-001',
        nftId: nft.id,
        editionId: edition.id,
        quantity: fixture.quantity,
        unitPrice,
        lineTotal,
      },
    ],
    subtotal,
    discount: EthAmount.zero,
    networkFee: NETWORK_FEE,
    total: EthAmount.add(subtotal, NETWORK_FEE),
    couponCode: null,
    expiresAt: QUOTE_EXPIRES_AT,
  }
  state.checkoutDrafts[userId] = {
    userId,
    quoteId,
    walletId: WALLET_ID,
    network: NETWORK,
    collector: { name, email },
  }
}

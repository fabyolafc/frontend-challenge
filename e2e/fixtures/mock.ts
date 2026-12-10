import { test as base, expect, type Page } from '@playwright/test'

type EditionPatch = { id: string; price?: string; available?: number }
type PublishedEvent = { id: string; type: string; version: number }
type SimulatedOrders = {
  received: number
  receivedKeys: Array<string | null>
  orders: Array<{
    id: string
    idempotencyKey: string
    status: 'pending' | 'confirmed' | 'rejected'
    lines: Array<{ nftId: string; editionId: string; quantity: number }>
    subtotal: string
    total: string
  }>
}
export type CheckoutDraftJson = {
  quote: {
    id: string
    version: number
    lines: Array<{ nftId: string; editionId: string; quantity: number }>
  }
  wallet: { id: string }
  network: string
  collector: { name: string; email: string }
}

/** Where the app keeps the bearer token (src/modules/identity/session-token.ts). */
const SESSION_TOKEN_STORAGE_KEY = 'nft.session-token'
/** Session prepared by the checkout scenarios (src/mock-server/fixtures/checkout.ts). */
const CHECKOUT_COLLECTOR_TOKEN = 'session-checkout-001'

/**
 * Drives the simulated backend the same way the demo devtools panel does:
 * HTTP calls to /__mock/* from inside the page, handled by MSW. Events
 * therefore reach the UI through socket.io-client, never by touching the
 * app directly.
 */
export class MockControl {
  constructor(private readonly page: Page) {}

  private async call<T>(method: string, path: string, body?: unknown): Promise<T> {
    return this.page.evaluate(
      async ({ method, path, body }) => {
        const response = await fetch(`/__mock${path}`, {
          method,
          headers: body ? { 'Content-Type': 'application/json' } : undefined,
          body: body ? JSON.stringify(body) : undefined,
        })
        if (!response.ok) throw new Error(`/__mock${path} → ${response.status}`)
        return response.json()
      },
      { method, path, body },
    ) as Promise<T>
  }

  /** Opens `path` with the simulated backend reset to `scenario`. */
  async open(path = '/', scenario = 'default') {
    const separator = path.includes('?') ? '&' : '?'
    await this.page.goto(`${path}${separator}scenario=${scenario}`)
  }

  async updateNft(nftId: string, editions: Array<EditionPatch>) {
    const { event } = await this.call<{ event: PublishedEvent }>('PATCH', `/nfts/${nftId}`, {
      editions,
    })
    return event
  }

  async replayEvent(eventId: string) {
    await this.call('POST', '/realtime/replay', { eventId })
  }

  async dropRealtime() {
    await this.call('POST', '/realtime/drop')
  }

  /**
   * Pre-condition of the checkout scenarios (ADR-0008): they already hold an
   * active session for this token. Login is another slice, so the test
   * stores the token where the app keeps it after login, before any page loads.
   */
  async useCheckoutCollectorSession() {
    await this.page.addInitScript(({ key, token }) => window.localStorage.setItem(key, token), {
      key: SESSION_TOKEN_STORAGE_KEY,
      token: CHECKOUT_COLLECTOR_TOKEN,
    })
  }

  /** Orders the simulation holds and the Idempotency-Key of every POST /orders it received. */
  async orders() {
    return this.call<SimulatedOrders>('GET', '/orders')
  }

  /** Current availability of an edition, read through the public catalog API. */
  async editionAvailability(nftId: string, editionId: string): Promise<number> {
    return this.page.evaluate(
      async ({ nftId, editionId }) => {
        const response = await fetch(`/api/v1/nfts/${nftId}`)
        const { nft } = (await response.json()) as {
          nft: { editions: Array<{ id: string; available: number }> }
        }
        const edition = nft.editions.find((candidate) => candidate.id === editionId)
        if (!edition) throw new Error(`edition ${editionId} not found`)
        return edition.available
      },
      { nftId, editionId },
    )
  }

  /** Sends GET /checkout/draft as the signed-in collector (raw JSON). */
  async checkoutDraft() {
    return this.page.evaluate(async (key) => {
      const response = await fetch('/api/v1/checkout/draft', {
        headers: { Authorization: `Bearer ${window.localStorage.getItem(key)}` },
      })
      return ((await response.json()) as { draft: CheckoutDraftJson }).draft
    }, SESSION_TOKEN_STORAGE_KEY)
  }

  /** Sends POST /orders from the page (through MSW) as the signed-in collector. */
  async postOrder(idempotencyKey: string, body: unknown) {
    return this.page.evaluate(
      async ({ key, idempotencyKey, body }) => {
        const response = await fetch('/api/v1/orders', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${window.localStorage.getItem(key)}`,
            'Idempotency-Key': idempotencyKey,
          },
          body: JSON.stringify(body),
        })
        return { status: response.status, body: (await response.json()) as unknown }
      },
      { key: SESSION_TOKEN_STORAGE_KEY, idempotencyKey, body },
    )
  }

  /** Waits until socket.io-client reports a live connection. */
  async waitForRealtime() {
    await expect(this.page.getByTestId('realtime-status')).toHaveAttribute(
      'data-status',
      'connected',
    )
  }
}

export const test = base.extend<{ mock: MockControl }>({
  mock: async ({ page }, use) => {
    await use(new MockControl(page))
  },
})

export { expect }

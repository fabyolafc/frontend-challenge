import { expect, test, type CheckoutDraftJson } from '../fixtures/mock'

/**
 * Envio idempotente do pedido (docs/envio-idempotente-do-pedido-spec.md,
 * ADR-0008). Pre-condition: the scenario already holds a signed-in collector
 * with a cart, a quote and a wallet with a network, so the test starts on the
 * checkout review.
 */

const NFT = 'nft-006'
const LIMITED = 'nft-006-limited'
const UNIQUE = 'nft-006-unique'

function orderBody(draft: CheckoutDraftJson, quantity?: number) {
  return {
    quoteId: draft.quote.id,
    quoteVersion: draft.quote.version,
    walletId: draft.wallet.id,
    network: draft.network,
    collector: draft.collector,
    lines: draft.quote.lines.map(({ nftId, editionId, quantity: quoted }) => ({
      nftId,
      editionId,
      quantity: quantity ?? quoted,
    })),
  }
}

test.describe('idempotent order submission', () => {
  test.beforeEach(async ({ mock }) => {
    await mock.useCheckoutCollectorSession()
  })

  test('three clicks in less than 1 second create a single order', async ({ page, mock }) => {
    await mock.open('/checkout', 'payment-confirmed')
    await expect(page.getByRole('heading', { name: 'Review your order' })).toBeVisible()
    await expect(page.getByTestId('checkout-line')).toHaveCount(1)
    await expect(page.getByTestId('checkout-line')).toContainText('Limited')
    await expect(page.getByTestId('checkout-line')).toContainText('2 × 3.00 ETH')
    await expect(page.getByTestId('quote-subtotal')).toHaveText('6.00 ETH')
    const availableBefore = await mock.editionAvailability(NFT, LIMITED)

    // 3 clicks in the same tick: before React can even re-render the button.
    const submit = page.getByRole('button', { name: 'Submit order' })
    const elapsedMs = await submit.evaluate((button: HTMLButtonElement) => {
      const start = performance.now()
      button.click()
      button.click()
      button.click()
      return performance.now() - start
    })
    expect(elapsedMs).toBeLessThan(1_000)

    const result = page.getByTestId('order-result')
    await expect(result).toHaveAttribute('data-status', 'confirmed')
    await expect(result.getByRole('heading', { name: 'Order confirmed' })).toBeVisible()
    await expect(page.getByTestId('order-subtotal')).toHaveText('6.00 ETH')

    const simulation = await mock.orders()
    expect(simulation.received).toBe(1)
    expect(simulation.orders).toHaveLength(1)
    expect(simulation.orders[0]).toMatchObject({
      status: 'confirmed',
      subtotal: '6',
      idempotencyKey: simulation.receivedKeys[0],
      lines: [{ nftId: NFT, editionId: LIMITED, quantity: 2 }],
    })
    await expect(page.getByTestId('order-id')).toHaveText(simulation.orders[0]!.id)
    // Nothing beyond the single 6 ETH order was committed (no 12 or 18 ETH).
    expect(await mock.editionAvailability(NFT, LIMITED)).toBe(availableBefore - 2)
    await expect(page.getByText(/12\.00 ETH|18\.00 ETH/)).toHaveCount(0)
  })

  test('timeout after the order is created recovers the same order', async ({ page, mock }) => {
    // The page clock drives the 10 s submission deadline, so the test does not wait for real.
    await page.clock.install()
    await mock.open('/checkout', 'order-timeout-after-create')
    await expect(page.getByTestId('quote-subtotal')).toHaveText('49.50 ETH')
    expect(await mock.editionAvailability(NFT, UNIQUE)).toBe(1)

    await page.getByRole('button', { name: 'Submit order' }).click()
    await expect(page.getByTestId('order-status')).toHaveAttribute('data-status', 'pending')
    // The simulation creates the order but never answers this first submission.
    await expect.poll(async () => (await mock.orders()).orders.length).toBe(1)

    await page.clock.fastForward(10_000)
    const failure = page.getByTestId('order-error')
    await expect(failure).toHaveAttribute('data-code', 'TIMEOUT')
    await expect(failure).toContainText('took too long')
    await expect(page.getByTestId('order-result')).toHaveCount(0)
    await expect(page.getByText('Order confirmed')).toHaveCount(0)

    await page.getByRole('button', { name: 'Try again' }).click()

    const result = page.getByTestId('order-result')
    await expect(result).toHaveAttribute('data-status', 'confirmed')
    await expect(page.getByTestId('order-subtotal')).toHaveText('49.50 ETH')

    const simulation = await mock.orders()
    expect(simulation.received).toBe(2)
    const [firstKey, retryKey] = simulation.receivedKeys
    expect(firstKey).toBeTruthy()
    expect(retryKey).toBe(firstKey)
    expect(simulation.orders).toHaveLength(1)
    expect(simulation.orders[0]).toMatchObject({
      idempotencyKey: firstKey,
      status: 'confirmed',
      subtotal: '49.5',
    })
    await expect(page.getByTestId('order-id')).toHaveText(simulation.orders[0]!.id)
    expect(await mock.editionAvailability(NFT, UNIQUE)).toBe(0)
    await expect(page.getByTestId('order-error')).toHaveCount(0)
  })

  test('same key with different content is an attempt conflict', async ({ page, mock }) => {
    await mock.open('/checkout', 'payment-confirmed')
    await expect(page.getByRole('heading', { name: 'Review your order' })).toBeVisible()
    const availableBefore = await mock.editionAvailability(NFT, LIMITED)
    const draft = await mock.checkoutDraft()

    const created = await mock.postOrder('tentativa-001', orderBody(draft))
    expect(created.status).toBe(201)
    expect(created.body).toMatchObject({ status: 'confirmed', subtotal: '6' })

    const conflict = await mock.postOrder('tentativa-001', orderBody(draft, 1))
    expect(conflict.status).toBe(409)
    expect(conflict.body).toMatchObject({ error: { code: 'IDEMPOTENCY_CONFLICT' } })

    const simulation = await mock.orders()
    expect(simulation.orders).toHaveLength(1)
    expect(simulation.orders[0]).toMatchObject({
      idempotencyKey: 'tentativa-001',
      subtotal: '6',
      lines: [{ nftId: NFT, editionId: LIMITED, quantity: 2 }],
    })
    expect(await mock.editionAvailability(NFT, LIMITED)).toBe(availableBefore - 2)
  })
})

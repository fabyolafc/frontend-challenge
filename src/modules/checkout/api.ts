import { checkoutDraftResponseSchema, type CheckoutDraft } from '@/contracts/checkout'
import { apiPaths } from '@/contracts/http'
import { IDEMPOTENCY_KEY_HEADER, orderSchema, type Order } from '@/contracts/orders'
import { ApiError, apiRequest, isApiError } from '@/shared/http'
import type { PurchaseAttempt } from './domain/purchase-attempt'

/** No checkout in progress is a normal state (404), not an error. */
export async function fetchCheckoutDraft(signal?: AbortSignal): Promise<CheckoutDraft | null> {
  try {
    const { draft } = await apiRequest(checkoutDraftResponseSchema, {
      method: 'GET',
      url: apiPaths.checkoutDraft,
      signal,
    })
    return draft
  } catch (error) {
    if (isApiError(error) && error.is('NOT_FOUND')) return null
    throw error
  }
}

/** Same maximum wait as every other request (10 s). */
export const ORDER_SUBMISSION_TIMEOUT_MS = 10_000

/**
 * Sends one submission of a purchase attempt. The deadline runs on a page
 * timer (not only on the XHR's own timeout), so the page clock owns it and
 * E2E can drive it with Playwright's `page.clock`.
 */
export async function submitOrder(attempt: PurchaseAttempt): Promise<Order> {
  const deadline = new AbortController()
  const timer = window.setTimeout(() => deadline.abort(), ORDER_SUBMISSION_TIMEOUT_MS)
  try {
    return await apiRequest(orderSchema, {
      method: 'POST',
      url: apiPaths.orders,
      headers: { [IDEMPOTENCY_KEY_HEADER]: attempt.key },
      data: attempt.request,
      signal: deadline.signal,
    })
  } catch (error) {
    if (deadline.signal.aborted && isApiError(error) && error.is('CANCELLED')) {
      throw new ApiError('TIMEOUT', 'The server took too long to answer', {
        retryable: true,
        cause: error,
      })
    }
    throw error
  } finally {
    window.clearTimeout(timer)
  }
}

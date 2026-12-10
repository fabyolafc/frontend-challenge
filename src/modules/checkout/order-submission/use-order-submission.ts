import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { CheckoutDraft } from '@/contracts/checkout'
import type { Order } from '@/contracts/orders'
import { useAnnounce } from '@/shared/a11y'
import { toApiError, type ApiError } from '@/shared/http'
import { submitOrder } from '../api'
import {
  afterOrder,
  canRetrySubmission,
  nextSubmission,
  toOrderRequest,
  type PurchaseAttempt,
} from '../domain/purchase-attempt'
import { checkoutKeys } from '../queries'
import { attemptMemory } from './attempt-memory'

export function submissionErrorMessage(error: ApiError): string {
  switch (error.code) {
    case 'TIMEOUT':
      return 'Submitting the order took too long. We could not confirm whether it went through. Trying again will not create a second order.'
    case 'NETWORK':
      return 'The connection failed while submitting the order. Trying again will not create a second order.'
    case 'TRANSIENT':
      return 'The marketplace is temporarily unavailable. Trying again will not create a second order.'
    case 'IDEMPOTENCY_CONFLICT':
      return 'This purchase attempt was already sent with different content, so it was not accepted. No new order was created.'
    default:
      return `The order was not accepted: ${error.message}`
  }
}

/**
 * Idempotent order submission (ADR-0008): one Idempotency-Key per purchase
 * attempt, one submission at a time, manual "try again" with the same key
 * and content, and no automatic retry.
 */
export function useOrderSubmission({ userId, draft }: { userId: string; draft: CheckoutDraft }) {
  const queryClient = useQueryClient()
  const announce = useAnnounce()

  const mutation = useMutation<Order, ApiError, PurchaseAttempt>({
    mutationFn: async (attempt) => {
      try {
        return await submitOrder(attempt)
      } catch (error) {
        throw toApiError(error)
      }
    },
    retry: false,
    onSuccess: (order, attempt) => {
      if (!afterOrder(attempt, order)) attemptMemory.end(userId)
      announce(
        order.status === 'confirmed'
          ? 'Order confirmed.'
          : order.status === 'rejected'
            ? 'Payment rejected. No ETH was committed.'
            : 'Order pending.',
      )
    },
    onError: (error) => announce(submissionErrorMessage(error), 'assertive'),
    onSettled: () => {
      attemptMemory.stopSending(userId)
      void queryClient.invalidateQueries({ queryKey: checkoutKeys.draft(userId) })
    },
  })

  function send(attempt: PurchaseAttempt) {
    // A ref-like guard outside React state: extra clicks in the same tick are ignored too.
    if (!attemptMemory.startSending(userId)) return
    attemptMemory.keep(userId, attempt)
    announce('Submitting your order…')
    mutation.mutate(attempt)
  }

  return {
    /** "Submit order": opens a new attempt, or keeps the open one's key. */
    submit() {
      send(nextSubmission(attemptMemory.open(userId), toOrderRequest(draft), createAttemptKey))
    },
    /** "Try again": resends the open attempt as is (same key, same content). */
    retry() {
      const open = attemptMemory.open(userId)
      if (open) send(open)
    },
    isSubmitting: mutation.isPending,
    order: mutation.data ?? null,
    error: mutation.error ?? null,
    canRetry: mutation.error ? canRetrySubmission(mutation.error) : false,
  }
}

function createAttemptKey(): string {
  return crypto.randomUUID()
}

import { submissionErrorMessage, useOrderSubmission, type CheckoutDraft } from '@/modules/checkout'
import { EthAmount } from '@/shared/kernel'
import { Button } from '@/shared/ui/button'

const eth = (value: string) => `${EthAmount.format(EthAmount.parse(value))} ETH`

const STATUS_LABEL = { pending: 'Pending', confirmed: 'Confirmed', rejected: 'Rejected' } as const

/**
 * Submit / pending / confirmed / rejected / failed. "Confirmed" is shown only
 * when the API says so; while the submission is in flight the order is pending.
 */
export function OrderSubmission({ userId, draft }: { userId: string; draft: CheckoutDraft }) {
  const { submit, retry, isSubmitting, order, error, canRetry } = useOrderSubmission({
    userId,
    draft,
  })

  if (isSubmitting) {
    return (
      <div className="flex flex-col gap-3">
        <p data-testid="order-status" data-status="pending">
          Order status: Pending
        </p>
        <Button size="lg" disabled aria-busy="true" className="self-start">
          Submitting order…
        </Button>
      </div>
    )
  }

  if (order) {
    return (
      <section
        aria-labelledby="order-result-title"
        data-testid="order-result"
        data-status={order.status}
        className="flex flex-col gap-3 rounded-lg border border-border p-4"
      >
        <h2 id="order-result-title" className="text-xl font-semibold">
          {order.status === 'confirmed'
            ? 'Order confirmed'
            : order.status === 'rejected'
              ? 'Payment rejected'
              : 'Order pending'}
        </h2>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2">
          <dt>Order</dt>
          <dd data-testid="order-id">{order.id}</dd>
          <dt>Status</dt>
          <dd data-testid="order-status" data-status={order.status}>
            {STATUS_LABEL[order.status]}
          </dd>
          <dt>Subtotal</dt>
          <dd data-testid="order-subtotal">{eth(order.subtotal)}</dd>
          <dt>Total</dt>
          <dd data-testid="order-total">{eth(order.total)}</dd>
          {order.rejectionReason && (
            <>
              <dt>Reason</dt>
              <dd>{order.rejectionReason}</dd>
            </>
          )}
        </dl>
        {order.status === 'rejected' && (
          <Button size="lg" className="self-start" onClick={submit}>
            Submit order
          </Button>
        )}
      </section>
    )
  }

  if (error) {
    return (
      <div className="flex flex-col gap-3">
        <p data-testid="order-error" data-code={error.code}>
          {submissionErrorMessage(error)}
        </p>
        {canRetry && (
          <Button size="lg" className="self-start" onClick={retry}>
            Try again
          </Button>
        )}
      </div>
    )
  }

  return (
    <Button size="lg" className="self-start" onClick={submit}>
      Submit order
    </Button>
  )
}

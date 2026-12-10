import type { CheckoutDraft } from '@/modules/checkout'
import { EthAmount } from '@/shared/kernel'
import { OrderSubmission } from './order-submission'

const eth = (value: string) => `${EthAmount.format(EthAmount.parse(value))} ETH`

/** Review step: what the API quoted, with which wallet and network, then the order submission. */
export function CheckoutReview({ userId, draft }: { userId: string; draft: CheckoutDraft }) {
  const { quote, wallet, network, collector } = draft
  return (
    <section
      aria-labelledby="checkout-title"
      className="mx-auto flex max-w-3xl flex-col gap-8 px-4 py-10 sm:px-8"
    >
      <h1 id="checkout-title" className="text-3xl font-semibold">
        Review your order
      </h1>

      <section aria-labelledby="checkout-items" className="flex flex-col gap-3">
        <h2 id="checkout-items" className="text-xl font-semibold">
          Items
        </h2>
        <ul className="flex flex-col gap-3">
          {quote.lines.map((line) => (
            <li
              key={line.lineId}
              data-testid="checkout-line"
              className="flex flex-wrap items-baseline justify-between gap-2 rounded-lg border border-border p-4"
            >
              <span>
                <span className="font-medium">{line.nftName}</span> · {line.editionName}
              </span>
              <span className="text-muted-foreground">
                {line.quantity} × {eth(line.unitPrice)}
              </span>
              <span className="font-medium">{eth(line.lineTotal)}</span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="checkout-summary" className="flex flex-col gap-3">
        <h2 id="checkout-summary" className="text-xl font-semibold">
          Summary
        </h2>
        <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-2">
          <dt>Subtotal</dt>
          <dd data-testid="quote-subtotal">{eth(quote.subtotal)}</dd>
          <dt>Discount</dt>
          <dd>{eth(quote.discount)}</dd>
          <dt>Network fee</dt>
          <dd>{eth(quote.networkFee)}</dd>
          <dt className="font-semibold">Total</dt>
          <dd className="font-semibold" data-testid="quote-total">
            {eth(quote.total)}
          </dd>
        </dl>
      </section>

      <section aria-labelledby="checkout-payment" className="flex flex-col gap-3">
        <h2 id="checkout-payment" className="text-xl font-semibold">
          Payment
        </h2>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2">
          <dt>Wallet</dt>
          <dd className="break-all">
            {wallet.label} ({wallet.address})
          </dd>
          <dt>Network</dt>
          <dd className="capitalize">{network}</dd>
          <dt>Collector</dt>
          <dd className="break-all">
            {collector.name} ({collector.email})
          </dd>
        </dl>
      </section>

      <OrderSubmission userId={userId} draft={draft} />
    </section>
  )
}

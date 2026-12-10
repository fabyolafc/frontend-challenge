import { useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { checkoutQueries } from '@/modules/checkout'
import { CheckoutReview } from './-checkout/checkout-review'
import { CheckoutReviewSkeleton } from './-checkout/checkout-review.skeleton'

export const Route = createFileRoute('/_authenticated/checkout')({
  head: () => ({ meta: [{ title: 'Checkout · NFT Marketplace' }] }),
  loader: ({ context: { queryClient, session } }) =>
    queryClient.ensureQueryData(checkoutQueries.draft(session.user.id)),
  pendingComponent: CheckoutReviewSkeleton,
  component: CheckoutPage,
})

function CheckoutPage() {
  const { session } = Route.useRouteContext()
  const userId = session.user.id
  const { data: draft } = useSuspenseQuery(checkoutQueries.draft(userId))

  if (!draft) {
    return (
      <section className="mx-auto flex max-w-3xl flex-col gap-4 px-4 py-16 sm:px-8">
        <h1 className="text-3xl font-semibold">Checkout</h1>
        <p className="text-muted-foreground">There is no checkout in progress.</p>
      </section>
    )
  }
  return <CheckoutReview userId={userId} draft={draft} />
}

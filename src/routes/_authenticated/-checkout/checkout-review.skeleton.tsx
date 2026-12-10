import { Skeleton } from '@/shared/ui/skeleton'

export function CheckoutReviewSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading checkout"
      className="mx-auto flex max-w-3xl flex-col gap-8 px-4 py-10 sm:px-8"
    >
      <Skeleton className="h-10 w-2/3" />
      <Skeleton className="h-24 w-full" />
      <Skeleton className="h-32 w-full" />
      <Skeleton className="h-20 w-full" />
      <Skeleton className="h-10 w-40" />
    </div>
  )
}

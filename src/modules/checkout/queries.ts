import { queryOptions } from '@tanstack/react-query'
import { fetchCheckoutDraft } from './api'

/** Checkout data is private: every key starts with ['private', userId]. */
export const checkoutKeys = {
  all: (userId: string) => ['private', userId, 'checkout'] as const,
  draft: (userId: string) => [...checkoutKeys.all(userId), 'draft'] as const,
}

export const checkoutQueries = {
  draft: (userId: string) =>
    queryOptions({
      queryKey: checkoutKeys.draft(userId),
      queryFn: ({ signal }) => fetchCheckoutDraft(signal),
    }),
}

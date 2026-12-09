import { checkoutDraftResponseSchema } from '@/contracts/checkout'
import { apiPaths } from '@/contracts/http'
import { IDEMPOTENCY_KEY_HEADER, createOrderRequestSchema, orderSchema } from '@/contracts/orders'
import { nftUpdatedEvent } from '../../realtime/events'
import type { MockRuntime } from '../../runtime'
import { apiError, contractJson, toFieldErrors } from '../../network/responses'
import { bearerToken, findSession } from '../identity/handlers'
import { readCheckoutDraft, submitOrder, toOrderBody } from './service'

async function readJson(request: Request): Promise<unknown> {
  try {
    const text = await request.text()
    return text ? (JSON.parse(text) as unknown) : {}
  } catch {
    return undefined
  }
}

/** Checkout review (minimal read) and idempotent order submission (ADR-0008). */
export function checkoutHandlers({ db, hub, route }: MockRuntime) {
  function authenticate(request: Request) {
    const result = db.read((state) => findSession(state, bearerToken(request)))
    if (result.status === 'expired') {
      return { error: apiError(401, 'SESSION_EXPIRED', 'Your session has expired') }
    }
    if (result.status === 'missing') {
      return { error: apiError(401, 'UNAUTHENTICATED', 'Not signed in') }
    }
    return { userId: result.user.id }
  }

  return [
    route('GET', apiPaths.checkoutDraft, ({ request }) => {
      const auth = authenticate(request)
      if (auth.error) return auth.error
      const draft = db.read((state) => readCheckoutDraft(state, auth.userId))
      if (!draft) return apiError(404, 'NOT_FOUND', 'There is no checkout in progress')
      return contractJson(checkoutDraftResponseSchema, { draft })
    }),

    route('POST', apiPaths.orders, async ({ request }) => {
      const idempotencyKey = request.headers.get(IDEMPOTENCY_KEY_HEADER)?.trim() || null
      db.write((draft) => {
        draft.orderRequestKeys.push(idempotencyKey)
      })
      const auth = authenticate(request)
      if (auth.error) return auth.error

      if (!idempotencyKey) {
        return apiError(422, 'VALIDATION_FAILED', 'Idempotency-Key header is required', {
          [IDEMPOTENCY_KEY_HEADER]: ['Required'],
        })
      }
      const body = createOrderRequestSchema.safeParse(await readJson(request))
      if (!body.success) {
        return apiError(422, 'VALIDATION_FAILED', 'Invalid order', toFieldErrors(body.error))
      }

      const outcome = db.scenario.paymentOutcome ?? 'confirmed'
      const result = db.write((draft) =>
        submitOrder(draft, {
          userId: auth.userId,
          idempotencyKey,
          request: body.data,
          outcome,
          now: new Date().toISOString(),
        }),
      )

      switch (result.kind) {
        case 'idempotency-conflict':
          return apiError(
            409,
            'IDEMPOTENCY_CONFLICT',
            'This purchase attempt was already sent with different content',
          )
        case 'quote-stale':
          return apiError(409, 'QUOTE_STALE', 'The quote changed since it was reviewed')
        case 'unavailable':
          return apiError(409, 'AVAILABILITY_CONFLICT', 'Not enough availability for this order')
        case 'invalid-wallet':
          return apiError(422, 'VALIDATION_FAILED', 'Unknown wallet or network', {
            walletId: ['Unknown wallet or network'],
          })
        case 'replayed':
          return contractJson(orderSchema, toOrderBody(result.order), { status: 200 })
        case 'created':
          for (const update of result.nftUpdates) hub.publish(nftUpdatedEvent(db, update))
          return contractJson(orderSchema, toOrderBody(result.order), { status: 201 })
      }
    }),
  ]
}

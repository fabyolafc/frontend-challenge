import { http, HttpResponse } from 'msw'
import { z } from 'zod'
import { EthAmount, ethDecimalSchema } from '@/shared/kernel'
import { nftUpdatedEvent } from '../realtime/events'
import { updateEditions } from '../resources/catalog/service'
import type { MockRuntime } from '../runtime'
import { SCENARIOS, findScenario } from '../scenarios/scenarios'
import { apiError, toFieldErrors } from '../network/responses'

/** Control plane of the simulated backend. Not part of the product API. */
export const CONTROL_PREFIX = '/__mock'

const resetBody = z.object({ scenario: z.string().default('default') })
const nftPatchBody = z.object({
  editions: z
    .array(
      z.object({
        id: z.string().min(1),
        price: ethDecimalSchema.optional(),
        available: z.number().int().min(0).optional(),
      }),
    )
    .min(1),
})
const replayBody = z.object({ eventId: z.string().min(1) })

async function readJson(request: Request): Promise<unknown> {
  const text = await request.text()
  return text ? (JSON.parse(text) as unknown) : {}
}

/**
 * Used by the demo devtools panel and by Playwright. Every action goes
 * through the same db + hub as the product API, so REST and Socket.IO always
 * reflect the same state. Control routes skip the scenario's network faults.
 */
export function controlHandlers(runtime: MockRuntime) {
  const { db, hub } = runtime
  const url = (path: string) => `*${CONTROL_PREFIX}${path}`

  return [
    http.get(url('/state'), () =>
      HttpResponse.json({
        scenario: db.scenario.id,
        scenarios: SCENARIOS.map(({ id, label, description }) => ({ id, label, description })),
        connections: hub.connectionCount,
        recentEvents: hub
          .recentEvents()
          .map(({ id, type, resource, version }) => ({ id, type, resource, version })),
      }),
    ),

    http.post(url('/reset'), async ({ request }) => {
      const body = resetBody.safeParse(await readJson(request))
      if (!body.success || !findScenario(body.data.scenario)) {
        return apiError(422, 'VALIDATION_FAILED', 'Unknown scenario')
      }
      runtime.reset(body.data.scenario)
      return HttpResponse.json({ scenario: body.data.scenario })
    }),

    /** Simulates a back-office price/stock change → REST state + nft.updated event. */
    http.patch<{ nftId: string }>(url('/nfts/:nftId'), async ({ params, request }) => {
      const body = nftPatchBody.safeParse(await readJson(request))
      if (!body.success) {
        return apiError(422, 'VALIDATION_FAILED', 'Invalid NFT patch', toFieldErrors(body.error))
      }
      const update = db.write((draft) =>
        updateEditions(
          draft,
          params.nftId,
          body.data.editions.map((edition) => ({
            ...edition,
            price: edition.price === undefined ? undefined : EthAmount.parse(edition.price),
          })),
        ),
      )
      if (!update) return apiError(404, 'NOT_FOUND', `NFT ${params.nftId} not found`)
      const event = nftUpdatedEvent(db, update)
      hub.publish(event)
      return HttpResponse.json({ event })
    }),

    /** Orders the simulation holds and which POST /orders reached it (E2E assertions). */
    http.get(url('/orders'), () =>
      HttpResponse.json(
        db.read((state) => ({
          received: state.orderRequestKeys.length,
          receivedKeys: state.orderRequestKeys,
          orders: Object.values(state.orders).map((order) => ({
            id: order.id,
            idempotencyKey: order.idempotencyKey,
            status: order.status,
            lines: order.lines.map(({ nftId, editionId, quantity }) => ({
              nftId,
              editionId,
              quantity,
            })),
            subtotal: order.subtotal,
            total: order.total,
          })),
        })),
      ),
    ),

    http.post(url('/realtime/drop'), () => HttpResponse.json({ dropped: hub.dropAll() })),

    http.post(url('/realtime/replay'), async ({ request }) => {
      const body = replayBody.safeParse(await readJson(request))
      if (!body.success) return apiError(422, 'VALIDATION_FAILED', 'eventId is required')
      const event = hub.replay(body.data.eventId)
      return event
        ? HttpResponse.json({ event })
        : apiError(404, 'NOT_FOUND', 'Event not in the recent log')
    }),
  ]
}

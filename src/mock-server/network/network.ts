import { delay, http, HttpResponse, type HttpResponseResolver, type PathParams } from 'msw'
import { API_PREFIX } from '@/contracts/http'
import type { MockDb } from '../db/mock-db'
import { createPrng } from '../lib/prng'
import type { FaultRule, LatencyProfile, Scenario } from '../scenarios/scenarios'
import { apiError } from './responses'

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'

/** The handler runs (and commits its changes), but the response never reaches the client. */
const HOLD_RESPONSE = Symbol('hold-response')

/**
 * Network conditions of the active scenario: latency (seeded) and faults.
 * Fault counters are persisted in the db so a refresh does not replay them.
 */
export function createNetworkConditions(db: MockDb) {
  let scenario: Scenario = db.scenario
  let prng = createPrng(scenario.seed)
  let sequence = 0

  function latencyFor(profile: LatencyProfile): number {
    sequence += 1
    if (profile.kind === 'alternating') return sequence % 2 === 1 ? profile.slowMs : profile.fastMs
    return prng.int(profile.minMs, profile.maxMs)
  }

  function takeFault(method: Method, path: string): FaultRule | undefined {
    const rule = scenario.faults.find(
      (fault) =>
        (fault.path === '*' || fault.path === path) && (!fault.method || fault.method === method),
    )
    if (!rule) return undefined
    const uses = db.read((state) => state.faultUses[rule.id] ?? 0)
    if (rule.times !== undefined && uses >= rule.times) return undefined
    db.write((draft) => {
      draft.faultUses[rule.id] = uses + 1
    })
    return rule
  }

  return {
    /** Re-reads the scenario after a reset. */
    sync() {
      scenario = db.scenario
      prng = createPrng(scenario.seed)
      sequence = 0
    },

    /**
     * Applies latency, then returns a fault response if one matches, or
     * HOLD_RESPONSE when the request must be handled but never answered.
     */
    async intercept(
      method: Method,
      path: string,
    ): Promise<Response | typeof HOLD_RESPONSE | undefined> {
      const isList = method === 'GET' && path === '/nfts'
      await delay(
        latencyFor(isList && scenario.listLatency ? scenario.listLatency : scenario.latency),
      )

      const fault = takeFault(method, path)
      if (!fault) return undefined
      switch (fault.effect.kind) {
        case 'network-error':
          return HttpResponse.error()
        case 'timeout':
          await delay('infinite')
          return undefined
        case 'timeout-after-handling':
          return HOLD_RESPONSE
        case 'http-error':
          return apiError(
            fault.effect.status,
            fault.effect.code,
            fault.effect.message ?? 'Simulated failure',
          )
      }
    },
  }
}

export type NetworkConditions = ReturnType<typeof createNetworkConditions>

/**
 * Declares a REST handler on a contract path (e.g. '/nfts/:nftId'), wrapped
 * by the scenario's network conditions. Matches any origin.
 */
export function createRoute(network: NetworkConditions) {
  return <Params extends PathParams>(
    method: Method,
    path: string,
    resolver: HttpResponseResolver<Params>,
  ) =>
    http[method.toLowerCase() as Lowercase<Method>]<Params>(
      `*${API_PREFIX}${path}`,
      async (info) => {
        const intercepted = await network.intercept(method, path)
        if (intercepted instanceof Response) return intercepted
        const response = await resolver(info)
        if (intercepted === HOLD_RESPONSE) await delay('infinite')
        return response
      },
    )
}

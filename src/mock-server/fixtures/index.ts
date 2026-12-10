import { MOCK_SCHEMA_VERSION, type MockState } from '../db/state'
import type { Scenario } from '../scenarios/scenarios'
import { generateCreators, generateNfts } from './catalog'

/** Builds the full, known state of a scenario. Pure: same scenario → same state. */
export function buildInitialState(scenario: Scenario): MockState {
  const state: MockState = {
    schemaVersion: MOCK_SCHEMA_VERSION,
    scenarioId: scenario.id,
    creators: generateCreators(),
    nfts: generateNfts(scenario.seed),
    users: {},
    sessions: {},
    wallets: {},
    quotes: {},
    checkoutDrafts: {},
    orders: {},
    idempotency: {},
    orderRequestKeys: [],
    orderSeq: 0,
    faultUses: {},
    eventSeq: 0,
  }
  scenario.prepare?.(state)
  return state
}

import type { PurchaseAttempt } from '../domain/purchase-attempt'

/**
 * Where open purchase attempts live: page memory only (ADR-0008, item 8).
 * It survives navigation inside the tab, not a refresh (situation C is out
 * of scope). Keyed by user so another session never reuses an attempt.
 */
const openAttempts = new Map<string, PurchaseAttempt>()
const submitting = new Set<string>()

export const attemptMemory = {
  open: (userId: string) => openAttempts.get(userId) ?? null,
  keep: (userId: string, attempt: PurchaseAttempt) => void openAttempts.set(userId, attempt),
  end: (userId: string) => void openAttempts.delete(userId),

  /** One submission at a time: returns false if one is already in flight. */
  startSending(userId: string): boolean {
    if (submitting.has(userId)) return false
    submitting.add(userId)
    return true
  },
  stopSending: (userId: string) => void submitting.delete(userId),
}

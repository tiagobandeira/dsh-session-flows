/** User-approved requests that authorize one agent to ask another participant to act. */

import { randomUUID } from 'node:crypto'

const ACTION_TIMEOUT_MS = 10 * 60 * 1000

/**
 * @param {{ onChange?: () => void, onPending?: (record: any) => void, onSettled?: (id: string, reason: string) => void }} [options]
 * @returns {{
 *   request(record: any, signal?: AbortSignal): Promise<{ approved: boolean, reason: string }>,
 *   list(): Array<any>,
 *   decide(id: string, allowed: boolean): boolean,
 *   dispose(): void,
 * }}
 */
export function createFlowActionApprovalStore({ onChange, onPending, onSettled } = {}) {
  /** @type {Map<string, { record: any, timer: ReturnType<typeof setTimeout>, finish: (approved: boolean, reason: string) => void }>} */
  const pending = new Map()
  let disposed = false

  function notify() {
    try {
      onChange?.()
    } catch {
      // Notification delivery is best effort.
    }
  }

  function request(record, signal) {
    if (disposed) return Promise.resolve({ approved: false, reason: 'unavailable' })
    const id = `session-flows:action:${randomUUID()}`
    return new Promise((resolve) => {
      let finished = false
      const finish = (approved, reason) => {
        if (finished) return
        finished = true
        const entry = pending.get(id)
        if (entry !== undefined) {
          clearTimeout(entry.timer)
          pending.delete(id)
        }
        signal?.removeEventListener('abort', onAbort)
        try {
          onSettled?.(id, reason)
        } catch {
          // Notification delivery is best effort.
        }
        notify()
        resolve({ approved, reason })
      }
      const onAbort = () => finish(false, 'cancelled')
      const timer = setTimeout(() => finish(false, 'timeout'), ACTION_TIMEOUT_MS)
      timer.unref?.()
      const entry = {
        record: {
          id,
          createdAt: Date.now(),
          ...record,
        },
        timer,
        finish,
      }
      pending.set(id, entry)
      if (signal?.aborted) {
        finish(false, 'cancelled')
        return
      }
      signal?.addEventListener('abort', onAbort, { once: true })
      try {
        onPending?.({ ...entry.record })
      } catch {
        // Notification delivery is best effort.
      }
      notify()
    })
  }

  function list() {
    return [...pending.values()].map(entry => ({ ...entry.record }))
  }

  function decide(id, allowed) {
    const entry = pending.get(id)
    if (entry === undefined) return false
    entry.finish(allowed, allowed ? 'approved' : 'denied')
    return true
  }

  function dispose() {
    disposed = true
    for (const entry of [...pending.values()]) {
      entry.finish(false, 'disposed')
    }
    pending.clear()
  }

  return { request, list, decide, dispose }
}

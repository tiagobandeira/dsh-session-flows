/** Remember which flow a Session is currently working in when it is shared by several flows. */

/**
 * @returns {{
 *   get(sessionId: string): string | null,
 *   set(sessionId: string, flowId: string | null | undefined): boolean,
 *   clear(sessionId: string): void,
 *   clearFlow(flowId: string): void,
 *   dispose(): void,
 * }}
 */
export function createActiveFlowStore() {
  /** @type {Map<string, string>} */
  const active = new Map()

  return {
    get(sessionId) {
      if (typeof sessionId !== 'string' || sessionId === '') return null
      return active.get(sessionId) ?? null
    },
    set(sessionId, flowId) {
      if (typeof sessionId !== 'string' || sessionId === '') return false
      if (typeof flowId !== 'string' || flowId.trim() === '') {
        return active.delete(sessionId)
      }
      const next = flowId.trim()
      if (active.get(sessionId) === next) return false
      active.set(sessionId, next)
      return true
    },
    clear(sessionId) {
      active.delete(sessionId)
    },
    clearFlow(flowId) {
      for (const [sessionId, current] of active) {
        if (current === flowId) active.delete(sessionId)
      }
    },
    dispose() {
      active.clear()
    },
  }
}

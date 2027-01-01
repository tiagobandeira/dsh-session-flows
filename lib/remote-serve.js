/** Parse the result written by the elevated Tailscale Serve helper. */

/**
 * Windows PowerShell 5 writes `Set-Content -Encoding UTF8` with a UTF-8 BOM,
 * which `JSON.parse` rejects. Accept both forms while reading the helper's
 * result; the helper itself writes without a BOM.
 *
 * @param {unknown} raw
 * @returns {any}
 */
export function parseRemoteServeResult(raw) {
  if (typeof raw !== 'string') return null
  try {
    return JSON.parse(raw.replace(/^\uFEFF/, ''))
  } catch {
    return null
  }
}

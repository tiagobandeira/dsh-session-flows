/** Generate a local SVG QR code for the PWA route. No token, no network. */

import qrcode from './vendor/qrcode.mjs'

export const MAX_PWA_QR_URL_LENGTH = 800

/**
 * @param {string} value
 * @returns {string}
 */
export function createPwaQrSvg(value) {
  const text = typeof value === 'string' ? value.trim() : ''
  if (text === '' || text.length > MAX_PWA_QR_URL_LENGTH) {
    throw pwaQrError(400, 'pwa-url-invalid')
  }
  let parsed
  try {
    parsed = new URL(text)
  } catch {
    throw pwaQrError(400, 'pwa-url-invalid')
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw pwaQrError(400, 'pwa-url-invalid')
  }
  if (!parsed.pathname.endsWith('/session-flows-app/')) {
    throw pwaQrError(400, 'pwa-url-invalid')
  }

  try {
    const qr = qrcode(0, 'M')
    qr.addData(text)
    qr.make()
    return qr.createSvgTag({
      cellSize: 6,
      margin: 4,
      scalable: true,
      alt: 'Abrir Session Flows',
      title: 'Abrir Session Flows no celular',
    })
  } catch (error) {
    throw pwaQrError(500, 'pwa-qr-failed', error)
  }
}

function pwaQrError(status, code, cause) {
  const error = new Error(code)
  error.status = status
  error.code = code
  if (cause !== undefined) error.cause = cause
  return error
}

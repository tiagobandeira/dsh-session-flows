# Session flows — PWA companion

This is the **viability bootstrap** for the Session flows PWA, served by the
plugin at `/session-flows-app/`. It is not the final UI yet: the goal is to
validate, in the installed phone app, the same-origin authentication, the
plugin API, the SSE stream, the service worker, and installation.

The final screens will follow the prototypes in [`design/`](design/).

## Test on the phone

1. Open DSH Web on the phone and authenticate/pair it (Remote connection).
2. Open `https://<your-dsh-host>/session-flows-app/`.
3. The page should show:
   - **Sessão do DSH:** autenticada
   - **API dos fluxos:** conectada
   - **Streaming:** conectado
   - **Service worker:** ativo
   - the list of flows.
4. Install it:
   - Android/Chrome: menu → **Instalar app** or **Adicionar à tela inicial**.
   - iPhone/Safari: **Compartilhar → Adicionar à Tela de Início**.
5. Open it from the home-screen icon, close it, reopen it, and check that the
   DSH session still works and that the flow list still loads.

If the page does not open or the app shows no session, first confirm that DSH
Web is authenticated in the same browser/phone; the PWA uses the DSH Web session
and does not have a separate login or token.

## What this bootstrap tests

- A route `/session-flows-app/` registered by the plugin with `auth: 'required'`.
- Same-origin access to `/api/session-flows` and `/session-flows-app/events`.
- A service worker scoped to `/session-flows-app/` that caches only the app
  shell; API responses are never cached.
- Installability via HTTPS (Tailscale Serve), manifest, icons, and standalone
  display.
- Persistence of the DSH session in the installed app.

## Security notes

- The route uses the DSH Web owner authentication; there is no new token and no
  CORS.
- Tailscale Serve stays the only tunnel; do not use Funnel or expose the port.
- The PWA shell is served from the same origin and has the same trust as a DSH
  Web page. Keep dependencies minimal and avoid third-party scripts.
- No offline writes or offline approvals. Native DSH session approvals keep
  using DSH Web (the PWA can link to it).
- The service worker never caches `/api/session-flows` responses.

## Layout

- `dist/` — static shell served by the plugin; currently the bootstrap page,
  manifest, icons, and service worker.
- `design/` — the five phone prototypes and the original design board; reference
  only, not served.
- `src/` — reserved for the final application code (React/TypeScript will be
  added after the viability test).

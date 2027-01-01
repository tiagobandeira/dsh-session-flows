# Session flows — PWA companion

This is the **viability bootstrap** for the Session flows PWA, served by the
plugin at `/session-flows-app/`. It is not the final UI yet: the goal is to
validate, in the installed phone app, the same-origin authentication, the
plugin API, the SSE stream, the service worker, and installation.

The final screens will follow the prototypes in [`design/`](design/).

## Test on the phone

1. Open the PWA URL printed by `start-mobile` (it uses its own HTTPS origin):

   `https://<your-dsh-host>:8443/session-flows-app/`
2. Install it:
   - Android/Chrome: menu → **Instalar app** or **Adicionar à tela inicial**.
   - iPhone/Safari: **Compartilhar → Adicionar à Tela de Início**.
3. Open it from the home-screen icon. The installed app has its own browser
   cookie store, so it may ask to connect even if Chrome is already signed in.
4. Tap **Parear este dispositivo**. A pairing code appears.
5. On the PC, open DSH Web → **Settings → Remote connection → Pairing requests**
   and approve this phone's request.
6. The PWA polls the official DSH pairing endpoints, receives its own Remote
   cookie, and should then show:
   - **Sessão do DSH:** autenticada
   - **API dos fluxos:** conectada
   - **Streaming:** conectado
   - **Service worker:** ativo
   - the list of flows.
7. Close and reopen it to confirm that the installed app keeps its session.

The browser and installed PWA can use different cookie stores. If Chrome is
already signed in but the installed app shows **Forbidden**, use the in-app
pairing flow above; do not sign in only in the browser and assume the installed
app inherits it.

## Why the PWA uses port 8443

The DSH Web itself serves a root manifest with scope `/`. A PWA installed from
`https://<host>/session-flows-app/` on the same origin (443) is therefore the
DSH Web app, not this one: it launches `/`, hits the DSH Web authentication, and
never reaches the Session flows pairing screen.

`start-mobile` publishes the same host on a second Tailscale Serve HTTPS port,
8443, backed by a small plugin proxy. That origin exposes **only** the Session
flows shell, its API/SSE, and the official DSH pairing endpoints: `/` redirects
to `/session-flows-app/`, `/manifest.webmanifest` is this PWA's manifest, and
the DSH Web root manifest is not served there. Chrome/Android therefore installs
**Session flows** as its own app with `start_url` `/session-flows-app/`. The DSH
Web remains on 443 and its PWA is untouched. The certificate and tunnel are the
same; there is no Funnel, no new public exposure, and no new auth token.

The PWA's "Abrir o DSH Web" link points to the DSH Web at 443, not to the
dedicated 8443 origin.

The installed app still has its own cookie store, so it pairs itself via the
in-app Remote connection flow.

## What this bootstrap tests

- A public static shell at `/session-flows-app/` (it contains no user data);
  the DSH data API remains authenticated.
- In-app pairing through the official DSH Remote connection endpoints
  (`/pairing/request`, `/pairing/status`, `/pairing/cancel`), approved by a
  signed-in owner under Settings → Remote connection → Pairing requests.
- Same-origin access, from the PWA's own origin, to `/api/session-flows` and
  `/session-flows-app/events`.
- A service worker scoped to `/session-flows-app/` that caches only the app
  shell; API responses are never cached.
- Installability via HTTPS (Tailscale Serve), manifest, icons, and standalone
  display.
- Persistence of the DSH session in the installed app.

## Security notes

- The data APIs and SSE use the DSH owner authentication; there is no new token
  and no CORS. The static PWA shell is intentionally public so the login/pairing
  screen can load before authentication.
- The PWA pairing uses the official DSH Remote connection flow: a request is
  sent, a code is shown, and a signed-in owner must approve it on the PC. The
  pairing secret is kept in memory and is never written to storage.
- Tailscale Serve stays the only tunnel; do not use Funnel or expose the port.
- The 8443 proxy binds to loopback only and exposes only the public PWA shell,
  its API/SSE, and the official pairing endpoints; the DSH Web root is not
  served there.
- The PWA shell is served from the DSH host on its own HTTPS origin and has the
  same trust as a DSH Web page, but contains no data and is not an authenticated
  surface. Keep dependencies minimal and avoid third-party scripts.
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

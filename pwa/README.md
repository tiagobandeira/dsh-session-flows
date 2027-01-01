# Session flows — PWA companion

This is the **viability bootstrap** for the Session flows PWA, served by the
plugin at `/session-flows-app/`. It is not the final UI yet: the goal is to
validate, in the installed phone app, the same-origin authentication, the
plugin API, the SSE stream, the service worker, and installation.

The final screens will follow the prototypes in [`design/`](design/).

## Test on the phone

1. Open the public PWA route on the DSH host — no custom port:

   `https://<your-dsh-host>/session-flows-app/`

   While unauthenticated, `https://<your-dsh-host>/` is the DSH login page, not
   this PWA; it does not register this PWA's service worker, so Chrome does not
   offer installation there. The DSH Web keeps its own root PWA; install the
   Session flows app from `/session-flows-app/`.
2. Install it from the route page (the in-page application card is visible
   before pairing; the Chrome menu also works):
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

## Install origin

The PWA uses the DSH Web host itself, on the default HTTPS port (443). Android
Chrome installs it as a WebAPK from the `/session-flows-app/` manifest; there is
no custom port and no separate desktop origin. The DSH Web root keeps its own
manifest, PWA and session. The only extra layer is the local edge proxy at 443
described below; it exists for the Android `Sec-Fetch-Site` behavior, not to
change the origin.

## Android installed PWA: `Sec-Fetch-Site`

Chrome on Android can launch an installed PWA with
`Sec-Fetch-Site: cross-site`, even when it is opening its own origin. DSH
0.3.0-rc rejects that with 403 before routing or authentication, including the
public PWA shell and manifest. The PC browser and a normal browser tab usually
do not send that mark, which is why they work.

`start-mobile` therefore points Tailscale 443 at a small edge proxy (local port
3098). It normalizes only top-level GET/HEAD document navigations from
`cross-site` to `none`; API/pairing requests and cross-site actions keep the
DSH protection. It forwards WebSocket upgrades for the DSH Web. The PWA files
are served by the DSH plugin.

If that still fails, the next fix is to serve the static PWA shell from its own
server/origin and proxy only `/api/session-flows` and `/pairing` to DSH.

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

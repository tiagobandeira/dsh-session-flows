# Session flows — PWA companion

The mobile companion is served by the plugin at `/session-flows-app/`. It is a
React + TypeScript + Vite app built from `src/` and the prototypes in
[`design/`](design/). The old viability bootstrap was replaced by the final
screens.
The PWA is mobile-first. It also opens in a desktop browser, but its layout is
still the mobile layout; a PC-specific layout is not part of this release. The
plugin panel inside DSH remains the full desktop experience.

## Screens

- **Conversas** — contacts with status rings, latest activity, unread counts,
  the flows drawer and `+ Contato`.
- **Conversa** — contact header, session tabs, reply-in-another-session banner,
  message history, queued-message chip/panel and composer.
- **Grupo** — status circles and the flow activity timeline with date
  separators and auto-follow/new-activity behavior.
- **Aprovações** — plugin action requests (`Aprovar`/`Recusar`) and native DSH
  tool approvals that open in DSH Web.
- **Notificações** — per-device Web Push controls: master switch, priority
  cards for DSH permissions and Session flows authorizations, reply status
  toggle, per-flow mute switches, test notification, first-activation
  onboarding and the unavailable/blocked/insecure/error states. Per-flow mute
  is also available from the flow drawer, and the current flow shows
  **silenciado** in the app header.
- **Fluxos → Gerenciar** — flow list with duplicate-name and unavailable-session
  warnings, invalid-file errors, actions to open/edit/edit instructions/delete,
  and new-flow / create-with-AI entry points.
- **Gerenciamento** — new/edit flow, contacts and DSH sessions, session picker,
  new DSH session, create with AI and workspace selection, flow instructions,
  conflict resolution, delete, validation and the main loading/error states.
- **Explorar** — a new bottom tab with four curated default workflows, **Meus
  modelos** (flow templates saved without their sessions), and **Gerados**
  (on-demand flow suggestions from recent sessions). Includes model details,
  choosing conversations to apply a model, the “Meus modelos” editor, AI
  analysis progress, generated suggestion review and the corresponding error
  states.
- Flows drawer, pairing screen and settings sheet.

The PWA is a companion. It reads flows, conversations, activity and approvals;
it sends chat messages (queued), cancels its own queued messages, decides plugin
actions and marks sessions read. It also creates, edits and deletes flows,
generates flows with AI, creates real DSH sessions and edits the flow
instructions. The Explorar tab adds curated workflow models and an on-demand
analysis that suggests a flow from the user's recent DSH sessions. Native DSH
tool approvals still stay in DSH Web; the PWA links there. The five original
design screens are styled from the mock tokens
(`#161618`, `#f6f6f4`, `#232325`, `#38383c`, `#7aa7ff`, `#22c55e`, `#f5a524`).
The browser app can also run over plain HTTP on a private Tailscale IP: IDs fall
back to `crypto.getRandomValues` when `crypto.randomUUID` is not available.
Installing the PWA, the service worker, and offline use still require HTTPS (or
localhost); the Settings sheet explains that when opened without a secure
context.

## Build

From this directory:

```powershell
npm install
npm run typecheck
npm run build
```

The build writes `dist/` (committed, because the plugin serves it) with the
Vite base `/session-flows-app/`. `npm run dev` serves the source with a proxy to
`http://127.0.0.1:3080` for local UI work. The runtime dependencies are React
and React DOM, bundled locally; the app loads no third-party scripts or CDN.
Inter is self-hosted from `public/fonts/inter-latin.woff2`.

The plugin's `servePwa` serves `dist/` with the PWA CSP. Its content-type map
also includes `.woff2`. The flow-management release adds Host support for
deleting a flow and for returning session titles in the catalog; after changing
the Host code, restart the DSH Web host (in the workspace setup,
`restart-mobile.cmd` boots the Web host helper). The Explorar release adds Host
endpoints for models and for the on-demand session analysis; these also require
a Host restart.

The notifications release adds the root runtime dependency `web-push`; run
`npm install` in the plugin folder (one level above `pwa/`) before starting the
host. After changing Host code or the service worker, restart the host and
reload the PWA so the new `sw.js` (cache `session-flows-shell-v8`) is installed.

## Test on the phone

1. Use the DSH Web host that serves the plugin. If you already run DSH Web,
   install/enable the plugin in that profile and open the route below; no
   mobile helper is needed. If you normally use DSH Desktop, the optional
   `start-mobile.cmd` helper starts a separate Web host (Desktop must be closed)
   and exposes it through Tailscale. Open:

   `https://<your-dsh-host>/session-flows-app/`

   If that Web host was started only on loopback, use **Enable remote device**
   in the plugin. It validates Tailscale, and on Windows replaces the
   host with a Tailscale HTTPS instance; if Tailscale is not configured it links
   to the tutorial without restarting the current host.

   The DSH Web login page at `/` is not this PWA and does not register this
   app's service worker. Install this app from the `/session-flows-app/` route.
2. Install it:
   - Android/Chrome: menu → **Instalar app** or **Adicionar à tela inicial**.
   - iPhone/Safari: **Compartilhar → Adicionar à Tela de Início**.
   - After pairing, **Configurações → Instalar aplicativo** also uses the
     browser's install prompt when it is available.

   The app intentionally does not show a separate install card before pairing.
3. Open it from the home-screen icon. The installed app has its own browser
   cookie store, so it may ask to connect even if Chrome is already signed in.
4. Tap **Parear este dispositivo**. A pairing code appears.
5. On the PC, open DSH Web → **Settings → Remote connection → Pairing requests**
   and approve this phone's request.
6. The app polls the official DSH pairing endpoints, receives its own Remote
   cookie and loads the flows. It opens the last selected flow, or, on first
   use, the flow with the latest activity.
7. Optional: open **Configurações → Notificações**, turn on **Notificações neste
   aparelho** and allow notifications. Use **Enviar notificação de teste** and
   adjust categories or mute flows. HTTPS is required for service worker and
   push; Android Chrome is the primary target. On iPhone/iPad, add the PWA to
   the Home Screen first (iOS 16.4+) and follow the instructions in the screen.
8. Open **Fluxos → Gerenciar** to manage flows. In the flow editor you can edit
   contacts and sessions, create real DSH sessions, fill the flow with AI and
   edit the flow instructions. The list also shows invalid files and their
   reasons; those are fixed in DSH Web.
9. Open **Explorar** to see the default models, use one as a base, and choose
   the DSH conversations for each contact. From a flow editor, the **⋯** menu
   can save that flow as a model without its sessions; it appears in **Meus
   modelos** and can be edited there.
10. In **Explorar**, the **Meus modelos** section shows the models you saved.
   The **Meus modelos** editor lets you add a story, expected result, shared
   instructions, contacts, session hints and stages.
11. Use **Gerados → “Me sugira um fluxo”** to analyze recent sessions and get a
    suggested flow. The run shows its stages and can be cancelled; nothing is
    saved as a flow without your review.
12. Close and reopen it to confirm that the installed app keeps its session.

The browser and installed PWA can use different cookie stores. If Chrome is
already signed in but the installed app shows **Forbidden**, use the in-app
pairing flow above; do not sign in only in the browser and assume the installed
app inherits it. If the session expires later, the app returns to the pairing
screen.

## Installation origin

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
3098). It normalizes GET/HEAD navigations from `cross-site` to `none` when
`Sec-Fetch-Mode` is `navigate` and `Sec-Fetch-Dest` is `document` or `empty`;
API/pairing requests and cross-site actions keep the DSH protection. It
forwards WebSocket upgrades for the DSH Web. The PWA files are served by the
DSH plugin.

A navigation handled by the service worker is re-issued as `mode=navigate` with
`Sec-Fetch-Dest: empty` instead of `document`. Chrome can also send the
worker's or the navigation's `Sec-Fetch-Site: cross-site` on that pass-through
([whatwg/fetch#1984](https://github.com/whatwg/fetch/issues/1984)). That made a
refresh inside the installed PWA fail with DSH's 403 **Forbidden** while the
first launch (normalized by the proxy) worked. Two layers now handle it:

- the service worker fetches the shell as a fresh same-origin GET
  (`credentials: 'same-origin'`, `cache: 'no-cache'`) instead of passing the
  navigation `Request` through, so the cross-site marker is not replayed;
- the edge proxy also normalizes the service-worker form (`navigate` with
  `dest=empty`), so an already-installed older worker recovers as soon as the
  Host restarts, without clearing Chrome's cache.

Regression tests cover both layers (`test/edge-proxy.test.mjs` and
`test/sw-navigation.test.mjs`). Service worker cache is now
`session-flows-shell-v8`.

If that still fails, the next fix is to serve the static PWA shell from its own
server/origin and proxy only `/api/session-flows` and `/pairing` to DSH.

The installed app still has its own cookie store, so it pairs itself via the
in-app Remote connection flow.

## How it works

- The static shell at `/session-flows-app/` contains no user data; the DSH data
  API remains authenticated.
- In-app pairing uses the official DSH Remote connection endpoints
  (`/pairing/request`, `/pairing/status`, `/pairing/cancel`), approved by a
  signed-in owner under Settings → Remote connection → Pairing requests. The
  pairing secret is kept in memory and never written to storage.
- Same-origin API access from the PWA origin: `/api/session-flows` (flows,
  sessions and runtime status), `/notifications`, `/activity`,
  `/conversation`, `/prompt`, `/queue`, `/actions/decide`,
  `/notifications/read`, `/catalog`, `/flows`, `/flows/delete`,
  `/instructions`, `/sessions`, `/generate`, `/models`, `/explore`,
  `/explore/job`, `/explore/cancel`, `/explore/discard`, the push routes
  `/push/status`, `/push/subscribe`, `/push/preferences`, `/push/presence` and
  `/push/test`, and the SSE stream `/api/session-flows/events`.
- Flow management uses the same authenticated plugin endpoints as the DSH Web
  panel. Creating, editing, deleting, AI generation, session creation and
  instruction saves all happen through the Host. Native DSH approvals are never
  performed by the PWA.
- The instructions editor keeps a local draft per flow and uses the Host
  baseline check; a concurrent change shows the current file version and lets
  the user choose between using it or overwriting with their own version. A
  flow delete removes only the flow file, not DSH sessions, conversations or
  other flows.
- Default models are curated workflow definitions served by the Host. A model
  never contains sessions; “Usar como base” creates a new flow and asks the user
  to choose or create a real DSH session for each contact. A model can be saved
  from an open flow without its sessions and edited in the Explorar tab.
- The **Me sugira um fluxo** action starts an on-demand Host job. The Host reads
  recent sessions in registered workspaces (metadata, titles and recent user
  prompts), asks the configured DSH model to identify a recurring theme and
  propose a flow, and reports the job's stages to the PWA. The job can be
  cancelled and times out after three minutes. Suggestions are stored
  separately from flows; the user reviews or discards them. The analysis does
  not create, edit or resume sessions.
- The **Gerados** list is durable in the profile's `.state` directory. A
  suggestion is never auto-saved as a flow; “Revisar fluxo” opens it as an
  unsaved flow draft, and “Usar como base” lets the user choose conversations
  first.
- Status and group states follow the DSH Web plugin rules: pending tool
  approvals, pending action requests, running sessions, unanswered agent
  requests, and stale status. Settings and messaging remain read/write within
  the same security boundary as the DSH Web panel.
- Plugin action approvals are decided through the authenticated API. Native
  DSH tool approvals are surfaced as cards with an **Abrir no DSH** link; the
  PWA never approves them offline or through a shortcut.
- A service worker scoped to `/session-flows-app/` caches only the app shell
  (HTML, built JS/CSS, icons, manifest, font). API, pairing and SSE requests are
  strictly network-only. Offline use is limited to the shell; no offline
  writes or approvals.
- The service worker also handles `push` and `notificationclick`. A click on a
  DSH permission opens DSH Web; a Session flows authorization opens the
  Approvals tab; a reply opens the matching flow/conversation; a test opens
  Notificações. If the PWA is already open, the worker focuses it and posts a
  `session-flows:push-open` message instead of opening a second window.
- Push subscriptions are created in the browser with `PushManager` and the
  host's VAPID public key, then registered under a random per-device client ID
  kept in `localStorage`. The host generates and persists the VAPID key pair in
  `<flowsDir>/.state/push.json` (mode `0600`). Turning notifications off only
  flips the server-side `enabled` flag; category and flow preferences are
  retained.
- The host notifies the device only when its category is on, the flow is not
  muted, and the device is not already viewing the relevant conversation or
  Approvals screen. The PWA reports presence every 10 seconds while active and
  visible; presence expires in memory after 20 seconds. Notifications carry
  only the type, contact/agent and flow; no conversation text or tool
  arguments are sent.
- Reply notifications are registered only for messages sent from the PWA
  (`/prompt` with a flow), after the user message enters the session and the
  turn ends with `completed` and assistant text. DSH permissions and plugin
  authorizations wait 5 seconds before sending and are cancelled if resolved
  first. Expired subscriptions (HTTP 404/410 from the push service) are removed
  by the host.
- The PWA sends chat messages through the same session-flows prompt API and
  can cancel only messages it queued itself (`managed` queue entries).
- The Inter font is self-hosted; there are no third-party runtime scripts or
  CDNs.

## Security notes

- The data APIs and SSE use the DSH owner authentication; there is no new token
  and no CORS. The static PWA shell is intentionally public so the pairing
  screen can load before authentication.
- Tailscale Serve stays the only tunnel; do not use Funnel or expose the port.
- The PWA shell is served from the DSH host on its own HTTPS origin and has the
  same trust as a DSH Web page, but contains no data and is not an authenticated
  surface.
- No offline writes or offline approvals. Native DSH session approvals keep
  using DSH Web.
- The service worker never caches `/api/session-flows` responses.
- Push endpoint URLs are validated against known browser push services (FCM,
  Mozilla, Apple, WNS) before the host will send to them; the store is bounded
  to a small number of devices and muted flow IDs. Push subscriptions and
  preferences are owner-authenticated plugin API data; the VAPID public key is
  the only key the PWA receives.
- The PWA CSP is `default-src 'self'; script-src 'self'; style-src 'self'; ...`
  with no inline styles or scripts.

## Layout

- `src/` — React/TypeScript application (screens, API client, pairing, styles).
- `src/explore/` — Explorar, default/user model details, the model apply and
  editor flows, AI analysis, generated suggestion detail and their states.
- `src/management/` — flow list, editors, contacts, sessions, AI, instructions
  and management dialogs.
- `public/` — manifest, service worker, icons and Inter font copied into the
  build.
- `dist/` — built shell served by the plugin (committed).
- `design/` — the five original phone prototypes, the management, Explorar and
  Notificações prototypes, their briefs and the readable extracted screen
  markup; reference only, not served and not packaged.
- `index.html`, `vite.config.ts`, `tsconfig.json`, `package.json` — Vite setup.

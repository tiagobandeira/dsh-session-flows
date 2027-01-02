# Running DSH Web and using it from your phone

This guide is **optional**. The plugin works in any DSH Web host; this is the
Windows setup tested with **Tailscale Serve** and DSH pairing, the safest way
to open the interface on your phone without exposing your machine to the
internet.

> Português: [WEB-MOBILE.pt.md](WEB-MOBILE.pt.md)

## Access modes

| Mode | How to open it | Tailscale/HTTPS | Session flows PWA |
| --- | --- | --- | --- |
| Local on the PC | `npx @deepseek-ai/dsh web` → `http://127.0.0.1:3080` | Tailscale is not needed | Installable on the PC |
| HTTP over the tailnet | `npx @deepseek-ai/dsh web --host <Tailscale-IP>` → `http://<IP>:3080` | Tailscale connected; no Serve/HTTPS | Use in the browser; installing and offline use require HTTPS |
| HTTPS through Tailscale | **Ativar dispositivo remoto** or `start-mobile` | Serve + HTTPS Certificates | Installable |

The plugin and the agent messages run inside the DSH host; Tailscale only
publishes that host to other devices. Using it only on the PC does not need
Tailscale. The `/session-flows-app/` route can be opened in a browser in every
mode; installing it as an app (service worker/offline) requires HTTPS or
localhost. The table summarizes the paths; details follow.

## If you already use DSH Web

If you already run DSH Web and can reach it from your devices over HTTPS, you
do **not** need the Windows helper or this guide's scripts. Install the plugin
in that profile and open its panel; use **Abrir PWA** for the link, the QR for
the phone, and the status of the local Android proxy. The PWA is a route of the
existing host (`/session-flows-app/`), not another server. The QR only opens
that route; it has no login token and does not replace the official DSH pairing
flow.

The helper below is for the Desktop-first case: you normally use DSH Desktop
and want a separate Web host that the phone can reach. It starts that host,
configures Tailscale Serve, and must close Desktop first because Desktop and
Web must not operate the same sessions at the same time. Installing the plugin
itself never requires this helper.
In DSH Desktop, **Abrir PWA** is disabled and says it only works in the Web
version.
Do not run `start-mobile` while you are already using DSH Web. It is not an
enable-mobile switch for the current host: it starts a separate Web host. If a
DeepSeek Harness process is already running, the helper refuses to start. Use
**Abrir PWA** for an already-public host, or **Enable remote device** to
hand off a local-only host. Only `restart-mobile` intentionally restarts the
current Web host, and that interrupts its Web sessions.

### Enabling remote access from a local Web host

If the DSH Web host was started on loopback only, open **Enable remote device**
in the plugin. The action first checks Tailscale. If Tailscale is not
installed, not connected, or MagicDNS is unavailable, the dialog reports it and
links to this tutorial; the current host is not restarted.

If Tailscale is ready, the dialog warns that the current host will be replaced.
After confirmation, Windows runs the helper, configures Tailscale Serve (with
UAC), stops the current host, and starts a new DSH Web host with
`--public-url` and `--trusted-host`. DSH opens the new HTTPS window, and the old
tab disconnects. The helper works for a host started from DSH Desktop or from
npm/Node because it reuses the current launch command. On Linux/macOS the
dialog shows the commands to run instead of executing them automatically.
Installing the plugin itself still does not start or restart the host.
The HTTPS path requires **HTTPS Certificates** in the Tailscale admin console;
without it Serve fails and the current host keeps running (see below). The
first HTTPS window may open before its client finishes loading; if it appears
incomplete, refresh once.
The action is shown only when the panel is opened at the loopback address; it is
intentionally hidden on a remotely accessed page, so the host is not restarted
from a phone.
In the warning, **Don't ask again** remembers the choice in this browser, so
later clicks skip the warning when Tailscale is ready. **Create a Desktop
shortcut** (Windows) creates a shortcut that starts the HTTPS host directly
with the same profile; the Tailscale Serve configuration must remain in place,
and the local host must be closed before using it. Clearing site data restores
the warning.

### Disabling the remote device

When the remote HTTPS host is running, **Ativar dispositivo remoto** is hidden
and the panel offers **Desativar dispositivo remoto**. After confirmation, that
DSH Web host is stopped; the current tab and connected devices lose access.
Tailscale Serve stays configured, but with no host behind it. To use DSH locally
again, start the local host (for example, `npx @deepseek-ai/dsh web`). The button
appears on the remote HTTPS host started by this flow (including from the
Desktop shortcut).

## Push notifications on the phone (optional)

The PWA can notify the phone when the host emits one of these events:

- **DSH permission needed** — a tool asks for your permission. The notification
  opens DSH Web on click.
- **Session flows authorization pending** — an agent asks to act through
  another contact. The notification opens **Aprovações**.
- **Contact reply finished** — a reply to a message you sent from the PWA. The
  notification opens that conversation.

To enable it:

1. Update the plugin and run `npm install` in the plugin folder once (this
   installs `web-push`). Restart the DSH Web host so the new host code is
   loaded; installing or enabling the plugin does not restart it for you.
2. Open the PWA over **HTTPS** (required for service workers and Web Push) and
   pair this device if needed.
3. Open **Configurações → Notificações**, turn on **Notificações neste
   aparelho**, and allow notifications in the browser/Android prompt.
4. Use **Enviar notificação de teste**, then adjust the three categories and
   the per-flow switches. The first activation shows a one-time **Notificações
   ativadas** message with **Escolher fluxos** / **Agora não**; flows can also be
   muted from the flow drawer (bell icon), and the current flow shows
   **silenciado** in the app header.

Muting a flow suppresses all three categories for that flow, including DSH
permissions and Session flows authorizations. Per-device notification settings
stay on the host; turning notifications off keeps the browser subscription and
preferences so they can be re-enabled.

Behavior and limits:

- **Primary target: Android Google Chrome.** On iPhone/iPad, Web Push requires
  iOS 16.4 or newer and the PWA added to the Home Screen; open the PWA from the
  new icon and follow the instructions in **Notificações**. The iOS path is
  provided but has not been tested on a device in this release.
- Notifications are generated by the **host**: keep the DSH Web host running and
  the PC awake. If the host is stopped, no events happen and no alerts are sent.
- The alert shows only the **type, contact/agent and flow**. Message content,
  prompts and tool arguments are not included.
- The host suppresses the alert for a device that is already viewing the
  relevant screen (the conversation, the Approvals tab for that flow, or the
  Approvals tab when a DSH permission belongs to that flow).
- Sound, vibration and color follow the phone/OS/browser settings. Silent mode
  and Do Not Disturb can suppress them; DeepSeek and Session flows cannot force
  a system accent color or vibration in silent mode.
- Delivery is best effort: a sleeping phone, battery optimization, or missing
  OS permission can delay or drop alerts. If a push service rejects a
  subscription as expired, the host removes it; the PWA then shows the device
  as off until notifications are enabled again.
- Settings are per device and are not synced across devices. V1 does not include
  user questions, explicit agent-defined notifications, notification history,
  quiet hours or native approvals inside the PWA.

## Requirements

- DeepSeek Harness `0.3.0-rc.2` or `0.4.0-rc.2` (the Desktop installation on
  Windows is needed only by the optional helper).
- For remote access: Tailscale installed and connected on the PC and phone, with
  MagicDNS.
- For the plugin's HTTPS path and for installing the PWA on the phone:
  **HTTPS Certificates** enabled in the Tailscale admin console (DNS).
- The plugin installed in the `web` profile (the Web profile for the phone is
  not the same as the Desktop profile).
- DeepSeek account signed in to DSH, with a model from the account route
  selected for the agent sessions.
- Local use on the PC needs neither Tailscale nor HTTPS.

The DSH Web host uses the Node version required by the installed DSH. In DSH
`0.4.0-rc.2`, `engines.node` is `^24.22.3 || >=26.13.1`.

The scripts in [`scripts/windows`](../scripts/windows/) are a Windows shortcut.
On Linux/macOS, use the manual commands at the end.

## Enabling HTTPS in Tailscale

**Ativar dispositivo remoto** (and the helper's HTTPS path) uses **Tailscale
Serve**. The tailnet must have **HTTPS Certificates** enabled:

1. Open the Tailscale admin console. On Windows, right-click the Tailscale tray
   icon, open the profile/account menu, and choose the admin console; you can
   also open the Tailscale admin site in a browser.
2. Sign in and go to **DNS → HTTPS Certificates**.
3. Enable it and wait a few seconds.

Without it, `tailscale serve` fails, the button reports an error, and the
current host keeps running. `start-mobile` can fall back to HTTP over the
tailnet, but installing the PWA still requires HTTPS. See the official
[Enabling HTTPS](https://tailscale.com/docs/how-to/set-up-https-certificates)
documentation.

## Security: two different layers

Do not confuse these two things:

1. **DeepSeek account** — authenticates model and AI usage. In DSH, sign in and
   choose a model from the `deepseek-account` route. Avoid the
   `deepseek-official` route without an API key; it fails with
   `MISSING_CREDENTIAL`.
2. **DSH pairing** — authorizes your browser/phone to open the Web host. In the
   Web UI, open **Settings → Remote connection** and generate the QR code or
   approve the pairing request. The phone enters through this pairing.

Tailscale Serve only publishes the host inside your tailnet. Do not use
Tailscale Funnel, do not do port forwarding, and do not open the DSH port on
your router.

## Windows quick start

1. Install the plugin in the `web` profile (**Plugins → Add plugin** pointing to
   this repository folder).
2. Close DeepSeek Harness Desktop completely, including the tray icon. The
   Desktop and Web hosts must not operate the same sessions at the same time.
3. Connect Tailscale on the PC. For the HTTPS path, enable HTTPS Certificates in
   the admin console (see above); without it, `start-mobile` can fall back to
   HTTP over the tailnet.
4. Run [`scripts/windows/start-mobile.cmd`](../scripts/windows/start-mobile.cmd).
   It:
   - starts the Web host with `--profile web` on `127.0.0.1:3080`;
   - configures `tailscale serve --bg --yes http://127.0.0.1:3098` (edge proxy
     that normalizes Android PWA `Sec-Fetch-Site` navigation, via UAC);
   - discovers the MagicDNS name and passes `--public-url` and `--trusted-host`;
   - prints the DSH Web and Session flows PWA URLs and the command to stop.
5. On the PC, open the tokenized URL printed by the terminal. In the Web UI,
   open **Settings → Remote connection** and create the QR code for your phone.
   In the **Session flows** panel, **Abrir PWA** shows the PWA link, the PWA QR
   for the phone, and the local Android proxy status. The PWA QR is only a
   shortcut to `/session-flows-app/`; it does not replace the pairing QR.
6. On the phone, open `https://<machine>.<tailnet>.ts.net/`, complete the
   pairing, and open **Session flows** in the sidebar.
   Alternatively, scan the **Abrir PWA** QR from the plugin; it opens
   `/session-flows-app/` directly. If the phone is not paired yet, pair inside
   the PWA.
   For the **Session flows app on Android**, install from the public route on
   the default origin: `https://<machine>.<tailnet>.ts.net/session-flows-app/`.
   While signed out, `/` is the DSH login page, not this PWA; the route is the
   install page because it registers the service worker and shows the
   application card before pairing. DSH Web keeps its own root PWA. Pair inside
   the installed app (approve it under **Settings → Remote connection → Pairing
   requests** on the PC).
7. To stop, run [`scripts/windows/stop-mobile.cmd`](../scripts/windows/stop-mobile.cmd).
   To restart, run `restart-mobile.cmd`.
   The host opened by **Ativar dispositivo remoto** can also be stopped with
   **Desativar dispositivo remoto** in the HTTPS panel.

The script uses `start-mobile.ps1` and `tailscale-serve.ps1` in the same folder;
keep the files together.

### HTTP modes (no TLS)

- `start-mobile.cmd -AllowLan` listens over plain HTTP on the LAN. Use it only
  on a trusted network.
- `start-mobile.cmd -NoHttps` uses HTTP over the Tailscale IP. Tailscale still
  encrypts the traffic, but there is no TLS between the browser and DSH.
- For a host started manually with `npx`, use the tailnet IP as the listen
  address:

  ```powershell
  tailscale ip -4
  npx @deepseek-ai/dsh web --host <Tailscale-IP> --port 3080
  ```

  Open `http://<Tailscale-IP>:3080` on the PC and on a phone connected to the
  same tailnet. DSH, the panel, and the `/session-flows-app/` route work in the
  browser. Installing the PWA, using a service worker, and offline use still
  require HTTPS (or localhost).
- **Ativar dispositivo remoto** does not apply to this host; it is the handoff
  from a localhost host to HTTPS. On the remote HTTPS host, use **Desativar
  dispositivo remoto** to stop it.
- Traffic stays inside the tailnet; do not use Tailscale Funnel or expose that
  port outside it. The recommended path for installing the PWA on the phone is
  still the default: Tailscale Serve + HTTPS + pairing.

## What the script does under the hood

The Web host must listen only on loopback and be published by Tailscale:

```powershell
tailscale serve --bg --yes http://127.0.0.1:3098
tailscale status --json
```

The `Self.DNSName` value is the MagicDNS hostname. The Web host is started with
flags equivalent to:

```text
--profile web --host 127.0.0.1 --port 3080
--public-url https://<machine>.<tailnet>.ts.net/
--trusted-host <machine>.<tailnet>.ts.net
```

`start-mobile.ps1` finds the Desktop installation, runs DSH's `bin.js` with
`ELECTRON_RUN_AS_NODE=1`, and performs this sequence. On Linux/macOS, run your
DSH installation's Web host command with the same flags and run
`tailscale serve` manually.

## Account, models, and agents

- Sign in to the DeepSeek account in DSH (Models/Account) and choose the account
  model for the sessions used by the agents.
- AI flow generation uses the model configured in DSH and falls back to the
  `deepseek-account` route if the default has no credential; this does **not**
  change the model of the agent sessions.
- If you see `MISSING_CREDENTIAL: no API key for provider route
  "deepseek-official"`, switch the session to a model with an authenticated
  account route or configure `DEEPSEEK_API_KEY` in DSH. The key does not belong
  in this repository.

## Everyday security

- Use **Remote connection** pairing; do not share the tokenized URL printed in
  the terminal.
- Keep Tailscale Serve restricted to your devices; do not use Funnel.
- Do not run the Desktop and the Web host at the same time against the same
  sessions.
- Flows, `.state`, credentials, and `.tailscale-serve.json` stay in the user
  profile. Do not commit them.
- Action requests made by agents still require your confirmation in the panel;
  the target session may also require DSH approval.
- Stop the session/Web host when you are not using it, especially on shared
  machines.

## Common issues

| Symptom | What to check |
|---|---|
| “Tailscale is not connected” | Connect the Tailscale client on the PC and try again. |
| Port in use | Stop the current host first: use **Desativar dispositivo remoto** in the HTTPS panel or run `stop-mobile.cmd`; the script reports the PID. |
| “Close DeepSeek Harness completely” | Close the Desktop app and the tray icon. |
| QR does not work | Open the Web UI on the PC, go to **Settings → Remote connection**, and generate/approve the pairing. |
| “Enable remote device” says Tailscale is missing/not connected | Install and connect Tailscale on the PC and phone, confirm MagicDNS, and try again. The current host was not restarted. |
| “Ativar dispositivo remoto” does not appear | Expected outside loopback, including in the PWA and on the remote HTTPS host. On the remote host use **Desativar dispositivo remoto**; to activate from a local host, use 127.0.0.1. |
| “Não foi possível configurar o Tailscale Serve” / “Could not configure Tailscale Serve” | Confirm Tailscale is connected, MagicDNS is available, **HTTPS Certificates** is enabled in the admin console (DNS), and accept the UAC prompt. The current host keeps running. |
| The local tab disconnects after activating the remote device | Expected: the action replaces the host with a new HTTPS instance. Use the new window that opens. |
| The first HTTPS window opens incomplete | Refresh once; the client may open before its modules finish loading. |
| The remote host has no terminal | Use **Desativar dispositivo remoto** in the HTTPS panel, or `stop-mobile.cmd`/stop the process listening on port 3080. |
| PWA will not install over tailnet HTTP | Installation, service worker, and offline use require HTTPS (or localhost). DSH, the panel, and the PWA opened in a browser work in that mode. |
| PWA will not install | It needs HTTPS; use Tailscale Serve/HTTPS, not `-NoHttps`/`-AllowLan`. |
| Installed app opens the root/Forbidden | Install from `/session-flows-app/`; the DSH Web root is a different PWA. Confirm the 3098 edge proxy on 443. |
| Android app still shows 403 on 443 | DSH rejects navigation with `Sec-Fetch-Site: cross-site`. Get the updated plugin, restart the Host Web, and confirm Tailscale Serve on 443 points to the 3098 edge proxy. |
| Refresh inside the installed PWA shows Forbidden | A service-worker navigation is re-issued with `Sec-Fetch-Dest: empty` and can keep `Sec-Fetch-Site: cross-site`, which older proxies did not normalize. Update the plugin and restart the Host Web; then reload the PWA once so service worker v8 is installed. If the app is stuck on the 403 page, clear Chrome's app cache once (cookies/pairing are kept). |
| Installed app keeps losing its session | Pair inside the app; browser and installed-app cookies are separate. |
| Model fails with credentials | Select an account route or configure the API key in DSH. |
| Plugin does not appear | Confirm it is installed and enabled in the `web` profile; open **Session flows**. |

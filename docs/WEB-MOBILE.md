# Running DSH Web and using it from your phone

This guide is **optional**. The plugin works in any DSH Web host; this is the
Windows setup tested with **Tailscale Serve** and DSH pairing, the safest way
to open the interface on your phone without exposing your machine to the
internet.

> Português: [WEB-MOBILE.pt.md](WEB-MOBILE.pt.md)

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
The action is shown only when the panel is opened at the loopback address; it is
intentionally hidden on a remotely accessed page, so the host is not restarted
from a phone.
In the warning, **Don't ask again** remembers the choice in this browser, so
later clicks skip the warning when Tailscale is ready. **Create a Desktop
shortcut** (Windows) creates a shortcut that starts the HTTPS host directly
with the same profile; the Tailscale Serve configuration must remain in place,
and the local host must be closed before using it. Clearing site data restores
the warning.

## Requirements

- DeepSeek Harness `0.3.0-rc.2` or `0.4.0-rc.2` (the Desktop installation on
  Windows is needed only by the optional helper).
- Tailscale installed and connected on the PC, with MagicDNS.
- The plugin installed in the `web` profile (the Web profile for the phone is
  not the same as the Desktop profile).
- DeepSeek account signed in to DSH, with a model from the account route
  selected for the agent sessions.

The scripts in [`scripts/windows`](../scripts/windows/) are a Windows shortcut.
On Linux/macOS, use the manual commands at the end.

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
3. Connect Tailscale on the PC.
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

The script uses `start-mobile.ps1` and `tailscale-serve.ps1` in the same folder;
keep the files together.

### LAN and HTTP modes

- `start-mobile.cmd -AllowLan` listens over plain HTTP on the LAN. Use it only
  on a trusted network.
- `start-mobile.cmd -NoHttps` tries the HTTP fallback over the Tailscale IP.
  Tailscale still encrypts the traffic, but a complete PWA install needs HTTPS.
- The recommended path is the default: Tailscale Serve + HTTPS + pairing.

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
| Port in use | Run `stop-mobile.cmd` first; the script reports the PID. |
| “Close DeepSeek Harness completely” | Close the Desktop app and the tray icon. |
| QR does not work | Open the Web UI on the PC, go to **Settings → Remote connection**, and generate/approve the pairing. |
| “Enable remote device” says Tailscale is missing/not connected | Install and connect Tailscale on the PC and phone, confirm MagicDNS, and try again. The current host was not restarted. |
| The local tab disconnects after activating the remote device | Expected: the action replaces the host with a new HTTPS instance. Use the new window that opens. |
| PWA will not install | The PWA needs HTTPS; use Tailscale Serve, not `-NoHttps`/`-AllowLan`. |
| Installed app opens the root/Forbidden | Install from `/session-flows-app/`; the DSH Web root is a different PWA. Confirm the 3098 edge proxy on 443. |
| Android app still shows 403 on 443 | DSH rejects navigation with `Sec-Fetch-Site: cross-site`; `start-mobile` must use the 3098 edge proxy on 443 and the Host must reload the plugin. |
| Installed app keeps losing its session | Pair inside the app; browser and installed-app cookies are separate. |
| Model fails with credentials | Select an account route or configure the API key in DSH. |
| Plugin does not appear | Confirm it is installed and enabled in the `web` profile; open **Session flows**. |

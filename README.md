<p align="center">
  <img src="docs/images/cover.png" width="100%" alt="Session flows — multi-agent workflows for DeepSeek Harness" />
</p>

# Session flows

A plugin for **DeepSeek Harness (DSH)** that turns real agent sessions into a
team that talks, splits work, and tracks progress inside DSH itself.

Instead of copying context between chats, each agent stays in its own session,
with its own history and workspace. A flow just connects those sessions,
defines roles, and lets them ask each other for things — without an external
orchestrator.

> Português: [README.pt-BR.md](README.pt-BR.md) ·
> [Chinese documentation](docs/DETAIL.zh.md)

## The idea

- A **flow** is a team of contacts. Each contact is a real DSH session.
- The plugin injects the flow objective and the peer tools into each session.
- Agents can **ask, notify, and request actions** from each other. The target
  answers in its own session; the caller can wait for that answer.
- The **Group** is a visual room for the flow: it shows who is doing what
  without being another model. The actual messages stay in the real sessions.
- The **contact chat** is your view of a session: tabs per session, unread
  counts, reply-in-another-session notice, queue, and each message's origin.
- **AI creation** proposes a flow from a goal and the existing sessions; nothing
  is saved or created without review.

### What it can do

- Flows with contacts, roles, instructions, and per-session aliases.
- The same session in multiple flows, with an active flow per session.
- Contact chat with scrollable session tabs, status, unread counts, a
  "Reply in …" notice, the session name in the contact preview, and a
  "Queued (N)" indicator.
- Virtual Group with contact status, pending approvals, and a short feed.
- Flow tools on agents: `session_flow_ask`, `session_flow_send`,
  `session_flow_action`, and `session_flow_status`.
- Action requests with user confirmation; the target session still uses DSH's
  native approvals.
- AI flow generation from existing sessions.
- Optional **phone notifications** from the PWA for DSH permission prompts,
  Session flows authorizations, and contact replies to messages you sent from
  the PWA — with per-category and per-flow controls.

## Technologies

| Layer | What it uses |
|---|---|
| Runtime | DeepSeek Harness `0.3.0-rc.2` and `0.4.0-rc.2` |
| Plugin | Cordis (host) + DSH Web client |
| Backend | JavaScript ESM on Node.js, DSH session/agent/workspace APIs, SSE |
| UI | DSH Web client plugin, React, CSS |
| Data | Flow JSON files in the profile folder; activity/request/push state in `.state` |
| Remote access (optional) | DSH Web, Tailscale Serve/MagicDNS, Remote connection pairing |
| Phone notifications (optional) | Web Push with [`web-push`](https://github.com/web-push-libs/web-push); VAPID keys generated for the profile |
| Windows automation (optional) | PowerShell + `.cmd` wrappers |

The only third-party npm runtime dependency is `web-push`, used by the optional
phone notifications. Run `npm install` in the plugin folder after cloning or
pulling. AI flow generation uses the model configured in DSH; agents keep
using each session's own model.

## Installation

Requires DeepSeek Harness `0.3.0-rc.2` or `0.4.0-rc.2`. The plugin keeps the
workspace-directory compatibility for both lines.
The DSH Web host must run on a Node version accepted by the installed DSH. For
DSH `0.4.0-rc.2`, `engines.node` is `^24.22.3 || >=26.13.1`. An unsupported
Node can make `npx @deepseek-ai/dsh web` fail while resolving the package.

```bash
git clone https://github.com/tiagobandeira/dsh-session-flows.git
cd dsh-session-flows
npm install
```

In DSH, open **Plugins → Add plugin**, point to this repository folder, enable
the plugin, and open **Session flows** in the sidebar.

The package is not on npm yet; install it from the clone/local folder.

Installing or enabling the plugin does not start, replace, or wrap the DSH
host. Enabling it in a running DSH Web profile adds the Session flows panel and
the PWA route `/session-flows-app/` to that same host; the normal DSH Web
interface keeps working as usual. The explicit **Enable remote device** action
described below can replace a local-only host with a public one only after the
user confirms.

Open **Session flows → Abrir PWA** for the link, the QR for the phone, and the
status of the local Android proxy. The QR only opens the PWA route; it has no
login token and does not replace DSH pairing. If you already publish DSH Web
(Tailscale or a reverse proxy), no mobile script is needed: the same button
works on that host. If you normally use DSH Desktop, a separate Web host is
needed for the phone; the optional Windows helper in the
**[Web and mobile tutorial](docs/WEB-MOBILE.md)** starts it and closes Desktop,
because Desktop and Web must not operate the same sessions at once. If your
flows live in another folder, set `flowsDir` in the plugin configuration.
In the DSH Desktop app, **Abrir PWA** is disabled with a message that it only
works in the DSH Web version.
If this DSH Web host was started only on loopback, use **Enable remote device**
in the same panel. With Tailscale connected, Windows replaces the
current host with a new HTTPS instance after confirmation, opens the new HTTPS
window, and disconnects the old tab. If Tailscale is missing or not connected,
the dialog reports that and links to the tutorial without restarting anything.
The HTTPS path also requires **HTTPS Certificates** to be enabled in the
Tailscale admin console (DNS); otherwise Serve fails and the current host stays
running.
On Linux/macOS the dialog shows the commands instead. You do not need to open
the plugin folder or run `start-mobile` for this; the action is separate from
installing the plugin.
The action is offered when the panel is opened at the loopback address (for
example `http://127.0.0.1:3080`); it is intentionally hidden on a remotely
accessed page. The remote HTTPS host offers **Disable remote device** instead:
it stops that host after confirmation, while the Tailscale Serve configuration
stays in place.
In the confirmation dialog, **Don't ask again** stores the choice in this
browser: later activations skip the warning when Tailscale is ready. **Create a
Desktop shortcut** (Windows) creates a shortcut that starts the HTTPS host
directly with the same profile; the Tailscale Serve configuration must remain
in place, and the local host must be closed before using the shortcut. Clearing
the browser's site data restores the warning.
The standalone Session flows PWA can be used in a browser over plain HTTP on a
private tailnet; installing it still requires HTTPS (or localhost). Local use
does not require Tailscale.

## Quick start

1. Create a flow and add contacts. Each contact points to a real session.
2. Set the role, alias, and instructions; save.
3. Activate the flow. Each session receives the flow prompt and the tools.
4. Open a contact in the plugin chat or click a contact/message in the Group.
5. Use the chat, or ask an agent to call another contact. Action requests from
   agents appear in the panel for your confirmation.

Per-feature details: **[DETAIL.en.md](docs/DETAIL.en.md)**.

## Web and mobile

This is a DSH Web client plugin. The scripts in
**[scripts/windows](scripts/windows/)** are an optional Windows helper for the
Desktop-first case: they start the Web host (using the installed DSH Desktop),
configure Tailscale Serve, and help you open the interface on your phone.

No script is required for the standard DSH Web interface or for a DSH Web host
that is already public. The guide explains what each script does, the manual
commands for other systems, and how to use the DeepSeek account and DSH pairing
safely:
**[docs/WEB-MOBILE.md](docs/WEB-MOBILE.md)**.
If you are already using DSH Web, do not run `start-mobile`; its job is to start
a separate Web host for the Desktop-first setup. Use **Abrir PWA** in the
plugin. `restart-mobile` intentionally restarts that host and interrupts its
current Web sessions.

The installable **Session flows PWA** is a mobile-first companion served by the
plugin at `/session-flows-app/`. It can also be opened in a desktop browser, but
the layout remains the mobile layout; a dedicated PC layout is future work.

On the phone, the PWA can enable **notifications** in
**Configurações → Notificações**: DSH permission prompts, Session flows
authorizations and finished replies to messages sent from the PWA. It needs
HTTPS and a host that stays running and awake; Android Google Chrome is the
primary target, while iPhone/iPad requires iOS 16.4+ and installation to the
Home Screen. Notifications show only the type, contact and flow — no message
content or tool arguments — and sound/vibration/color follow the phone's system
settings. See the [Web and mobile tutorial](docs/WEB-MOBILE.md#push-notifications-on-the-phone-optional).

## Security

- The plugin does not approve actions on its own: a `session_flow_action`
  requires your confirmation in the panel, and the target session may still ask
  for DSH's native approval.
- Workspace-changing actions remain subject to the tools and permissions of DSH
  itself.
- AI flow generation only proposes contacts from existing sessions; it does not
  create sessions or save the flow without your review.
- The Group is a visualization; there is no hidden model reading or summarizing
  the conversations.
- Credentials, models, and flow files belong to your DSH profile. None of that
  is included in this repository.
- Push subscriptions and per-device notification preferences live in
  `<flowsDir>/.state/push.json` (owner-only permissions) on the host. The host
  accepts only browser push service endpoints and sends generic alerts; message
  text and tool arguments are never included. Notifications are suppressed for
  the device already viewing the relevant screen.

For remote access, prefer **Tailscale Serve** (within your tailnet) and DSH's
**Settings → Remote connection** pairing; do not use Funnel, port forwarding, or
expose the Web host to the internet. The tutorial has the full checklist.

## Languages

The Web UI follows DSH's locale and ships Portuguese, English, and Chinese
strings. The prompt injected into agents, the tool descriptions, and the flow
message headers are still written in Portuguese; the AI flow generator follows
the language of the objective you provide. For users of other languages, this
can influence the language or tone of responses.

## Current limits

- The Group is an overview: it does not yet let you choose members or reply
  through it. Clicking a message opens the source conversation.
- AI creation requires existing sessions; the plugin does not create sessions.
- This is a Web client plugin; it is not a native Desktop screen.
- Supports DSH `0.3.0-rc.2` and `0.4.0-rc.2`; newer DSH releases may change
  APIs used by the plugin. See the
  [DSH compatibility guide](docs/DSH-COMPATIBILITY.md) for the reviewed API
  surfaces and the release checklist.
- The Group avoids long content and markdown; the full conversation stays in the
  contact chat.
- Phone notifications need HTTPS for the PWA origin and a running, awake host.
  V1 covers DSH permissions, Session flows authorizations and replies to
  messages initiated in the PWA; user questions, custom agent notifications,
  notification history, quiet hours, native approvals inside the PWA and
  cross-device settings sync are not included.

## Contributing

This is an early, single-maintainer project with no CI. Issues are welcome;
direct pull requests are not accepted unless they solve an accepted issue.
`main` holds the stable initial version and `dev` is the integration branch for
accepted work. Forks for personal or company use are fine under MIT. Read
[CONTRIBUTING.md](CONTRIBUTING.md).

## Documentation

- [Details in English](docs/DETAIL.en.md)
- [Detalhes em português](docs/DETAIL.pt.md)
- [Chinese documentation](docs/DETAIL.zh.md)
- [Running DSH Web and using it from your phone](docs/WEB-MOBILE.md)
- [DSH compatibility and release review checklist](docs/DSH-COMPATIBILITY.md)
- [Changelog](CHANGELOG.md)

## Screenshots

The screenshot data comes from the example flows used during development. The
desktop image shows the plugin panel inside DSH. The mobile images show the
Session flows PWA, a mobile-first companion; it can also be opened in a desktop
browser, but still uses the mobile layout. The PWA UI is in Portuguese.

### Desktop

<img src="docs/images/session-flows-desktop.png" alt="Session flows desktop: contacts, session tabs, and conversation">

### Mobile (PWA)

| Conversations | Contact chat |
| --- | --- |
| <img src="docs/images/session-flows-mobile-contacts.jpg" width="280" alt="Session flows PWA: conversations list on mobile"> | <img src="docs/images/session-flows-mobile-chat.jpg" width="280" alt="Session flows PWA: contact chat on mobile"> |

| Group | Explore |
| --- | --- |
| <img src="docs/images/session-flows-mobile-group.jpg" width="280" alt="Session flows PWA: group activity on mobile"> | <img src="docs/images/session-flows-mobile-explore.jpg" width="280" alt="Session flows PWA: Explore models on mobile"> |

## License

MIT. Use, copy, modify, and distribute, including in personal or commercial
projects, while keeping the copyright and permission notice. No warranty:
see [LICENSE](LICENSE).

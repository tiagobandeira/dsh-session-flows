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

## Technologies

| Layer | What it uses |
|---|---|
| Runtime | DeepSeek Harness `0.3.0-rc.2` |
| Plugin | Cordis (host) + DSH Web client |
| Backend | JavaScript ESM on Node.js, DSH session/agent/workspace APIs, SSE |
| UI | DSH Web client plugin, React, CSS |
| Data | Flow JSON files in the profile folder; activity/request state in `.state` |
| Remote access (optional) | DSH Web, Tailscale Serve/MagicDNS, Remote connection pairing |
| Windows automation (optional) | PowerShell + `.cmd` wrappers |

No third-party npm runtime dependencies. AI flow generation uses the model
configured in DSH; agents keep using each session's own model.

## Installation

Requires DeepSeek Harness `0.3.0-rc.2` (tested on that version).

```bash
git clone https://github.com/tiagobandeira/dsh-session-flows.git
```

In DSH, open **Plugins → Add plugin**, point to this repository folder, enable
the plugin, and open **Session flows** in the sidebar.

The package is not on npm yet; install it from the clone/local folder.

To use the Web interface on your phone, install the plugin in the `web` profile
and follow the **[Web and mobile tutorial](docs/WEB-MOBILE.md)**. If your flows
live in another folder, set `flowsDir` in the plugin configuration.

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
**[scripts/windows](scripts/windows/)** start the Web host on Windows (using the
installed DSH Desktop), configure Tailscale Serve, and help you open the
interface on your phone.

They are **optional** and specific to Windows + Tailscale. The guide explains
what each script does, the manual commands for other systems, and how to use the
DeepSeek account and DSH pairing safely:
**[docs/WEB-MOBILE.md](docs/WEB-MOBILE.md)**.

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
- Tested on DSH `0.3.0-rc.2`; newer DSH releases may change APIs used by the
  plugin.
- The Group avoids long content and markdown; the full conversation stays in the
  contact chat.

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

## Screenshots

The screenshot data comes from the example flows used during development. The
interface follows DSH's locale: English on desktop, Portuguese on mobile.

### Desktop

<img src="docs/images/session-flows-desktop.png" alt="Session flows desktop: contacts, session tabs, and conversation">

### Mobile

| Contacts | Contact chat |
| --- | --- |
| <img src="docs/images/session-flows-mobile-contacts.jpg" width="280" alt="Session flows contacts on mobile"> | <img src="docs/images/session-flows-mobile-chat.jpg" width="280" alt="Session flows contact chat on mobile"> |

## License

MIT. Use, copy, modify, and distribute, including in personal or commercial
projects, while keeping the copyright and permission notice. No warranty:
see [LICENSE](LICENSE).

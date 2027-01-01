# PWA design prototypes

Reference designs for the mobile companion:

- `01-conversas.png` — conversation list, status rings, unread counts, bottom nav
- `02-menu-fluxos.png` — flows drawer, settings, open DSH Web
- `03-conversa.png` — contact conversation, session tabs, reply-in-another-session banner, queue, composer
- `04-grupo.png` — Group with status circles and activity feed
- `05-aprovacoes.png` — plugin action requests and native DSH approval redirect

`prototype.html` is the original design board exported with the screens inside
iframes. It is a visual reference, not production HTML; do not serve it as the
app.

`screens/` holds the readable extracted markup for each screen:
`*.body.html` is the screen markup without the bundler, and
`*.template.html` is the rendered template with its inline styles. These are
the exact tokens and layout reference used by the production implementation in
[`../src/`](../src/).

The production implementation uses the same data/API, preserves the
message-app structure, and keeps the security boundaries described in the
[PWA README](../README.md).

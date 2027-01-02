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

## Flow management prototype

- `management-prototype/screens/` — twelve mobile screens covering flow
  management, editor, contacts/sessions, session picker, new DSH session,
  create with AI, AI states, flow instructions, conflict, delete, validation
  and general states.
- `management-prototype/prototype.html` — the single-page board exported by the
  prototype agent.
- `flow-management-brief.md` — the product/UX brief used to create that
  prototype.

The management prototype is the visual reference for the flow-management
implementation in [`../src/management/`](../src/management/). It is reference
only and is not served by the app.

## Explorar prototype

- `explore-prototype/screens/` — the Explorar tab, model details, choosing
  conversations, Meus modelos, Gerados, analysis in progress, a generated
  suggestion and the general error states.
- `explore-prototype/prototype.html` — the same board exported as one page.
- `explore-brief.md` — the product/visual brief for the Explorar page and its
  models.

The Explorar prototype is the visual reference for
[`../src/explore/`](../src/explore/). It is reference only and is not served by
the app.

## Notificações prototype

- `notifications-prototype/screens/` — eleven mobile references: ativas,
  configurações, desligadas, pedido do sistema, bloqueada/sem HTTPS/erro,
  variações, drawer e menu, fluxo atual silenciado, primeira ativação,
  notificações no Android and iPhone.
- `notifications-prototype/prototype.html` — the prototype board exported as one
  page.
- `notifications-brief.md` — the product/UX brief approved for the feature.

The notifications prototype is the visual reference for the push-notification
screens in [`../src/components/PushSettingsScreen.tsx`](../src/components/PushSettingsScreen.tsx),
the flow drawer and the app header. The production implementation keeps the
existing real tab header (menu icon and muted indicator) instead of copying the
prototype's back-arrow header, and presents the iPhone guidance as an ordered
list. The prototype is reference only and is not served by the app.

`screens/` holds the readable extracted markup for each screen:
`*.body.html` is the screen markup without the bundler, and
`*.template.html` is the rendered template with its inline styles. These are
the exact tokens and layout reference used by the production implementation in
[`../src/`](../src/).

The production implementation uses the same data/API, preserves the
message-app structure, and keeps the security boundaries described in the
[PWA README](../README.md).

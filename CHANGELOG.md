# Changelog

All notable changes to Session flows are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow
[Semantic Versioning](https://semver.org/).

## [Unreleased]

## [0.3.0] - 2027-01-02

### Added

- Optional phone notifications for the PWA via Web Push: DSH permission
  prompts, Session flows authorizations, and replies to messages sent from the
  PWA. Primary target is Android Google Chrome; iPhone/iPad requires iOS 16.4+
  and installation to the Home Screen.
- Notification settings screen with a master switch, category toggles and
  warnings, per-flow mute switches, test notification, first-activation
  onboarding, and blocked/insecure/unsupported/error states.
- Per-flow notification mute in the flow drawer and a **silenciado** indicator
  in the app header. Muting a flow suppresses all categories for that flow,
  including DSH permissions and Session flows authorizations.
- Host push store and notifier using `web-push`, with profile-generated VAPID
  keys and per-device subscriptions/preferences in
  `<flowsDir>/.state/push.json` (mode `0600`). Push endpoints are restricted to
  known browser push services, quick approvals cancel before sending, and
  expired subscriptions are removed.
- Service worker `push` and `notificationclick` handlers. Clicks open DSH Web
  for native permissions, Approvals for authorizations, the matching
  conversation for replies, or Notificações for tests.
- Notifications are suppressed for the device already viewing the relevant
  screen. Alerts contain only the type, contact/agent and flow — no message
  content or tool arguments.

### Changed

- The root package now depends on `web-push@^4.0.0`; run `npm install` in the
  plugin folder after updating.
- The PWA service worker cache is now `session-flows-shell-v8`.
- The approved notifications prototype and brief are kept under
  `pwa/design/`; READMEs and the Web/mobile tutorial document setup, HTTPS
  requirements, device targets and v1 limits.
- The plugin version is now `0.3.0`.

### Fixed

- Refreshing inside the installed Android PWA could show DSH's 403
  **Forbidden** after the service worker took control; it stayed broken until
  Chrome's app cache was cleared. A service worker pass-through re-issues a
  navigation as `Sec-Fetch-Mode: navigate` with `Sec-Fetch-Dest: empty`, and
  Chrome can send `Sec-Fetch-Site: cross-site` on it. The edge proxy now
  normalizes that form for GET/HEAD, and the service worker fetches the shell
  as a fresh same-origin request instead of forwarding the navigation request.
  Added regression tests for the proxy and for the service worker navigation.

## [0.2.0] - 2027-01-01

### Added

- Support for DeepSeek Harness `0.4.0-rc.2`, while keeping the existing
  `0.3.0-rc.2` support. The declared range is now
  `^0.3.0-rc.2 || ^0.4.0-rc.2`.
- Compatibility tests for both workspace models: `Workspace.path` from DSH 0.3
  and `workspaceRegistry.environments.mainDirectory(defaultEnvironmentId)` from
  DSH 0.4.
- Validated the `0.2.0` bundle on isolated DSH `0.3.0-rc.2` and `0.4.0-rc.2`
  Web hosts. The plugin routes responded and workspace directories resolved in
  both models.
- A DSH compatibility guide with the API surfaces used by the plugin and a
  checklist for reviewing future DSH releases.

### Changed

- Workspace directories now go through a single compatibility helper. DSH 0.4
  reads the workspace's default environment; DSH 0.3 falls back to
  `workspace.path`.
- Flow catalogs, flow resolution, session bindings, agent targets, and
  exploration candidates all use the same compatibility helper.
- The plugin version is now `0.2.0`.
- The Web and mobile tutorial now separates local, tailnet HTTP, and tailnet
  HTTPS access, explains how to enable HTTPS Certificates in Tailscale, and
  documents the remote-disable flow and the PWA's HTTPS-only installation/offline
  limits.

### Fixed

- The plugin is no longer rejected by DSH 0.4 because of its `engines.dsh`
  requirement.
- Workspaces without a readable directory are skipped when matching flow
  definitions, instead of being compared with the process working directory.
- When several workspaces share a main directory, flow resolution uses the first
  in registry order, matching DSH's own directory lookup.
- Remote activation now reads the Tailscale Serve helper result even when an
  older helper writes a UTF-8 BOM. The helper writes the result without a BOM,
  and failure to remove the legacy 8443 handler no longer hides a successful
  Serve configuration.
- The standalone PWA now opens and works over plain HTTP on a private tailnet:
  IDs use `crypto.getRandomValues` when the secure-context-only
  `crypto.randomUUID` is unavailable. Installation, service worker, and offline
  use still require HTTPS or localhost.
- A remote HTTPS host now offers **Disable remote device**. It confirms, stops
  that DSH Web host, and leaves Tailscale Serve configured for the next
  activation or shortcut. No elevated stop script is needed for this action.

## [0.1.0]

Initial development version, built and tested on DeepSeek Harness
`0.3.0-rc.2`.

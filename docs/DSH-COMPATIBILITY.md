# DSH compatibility

Session flows uses DeepSeek Harness (DSH) APIs in both its Host plugin and its
Web client. DSH changes quickly, so this document records:

- the DSH versions declared and tested;
- the DSH surfaces the plugin depends on;
- the review procedure to run when DSH releases a new version.

Portuguese version: [DSH-COMPATIBILITY.pt.md](DSH-COMPATIBILITY.pt.md).

## Supported versions

The manifest declares:

```json
{
  "engines": {
    "dsh": "^0.3.0-rc.2 || ^0.4.0-rc.2"
  }
}
```

| DSH line | Workspace directory API | Status |
| --- | --- | --- |
| `0.3.0-rc.2` | `Workspace.path` | Supported directly; compatibility tests and live smoke test |
| `0.4.0-rc.2` | `workspaceRegistry.environments.mainDirectory(defaultEnvironmentId)` | Supported directly; API checked against the installed `dsh-workspace` package, compatibility tests, and live smoke test |

The declared range accepts later releases in the `0.3` and `0.4` lines. A
version is only recorded as reviewed for a specific DSH release in the review
record below. New minor or major DSH lines require a new evaluation.

## Last review

- **Date:** 2027-01-01
- **DSH target:** `0.4.0-rc.2`
- **Installation checked:** the running `@deepseek-ai/dsh` package reported
  `0.4.0-rc.2`; the workspace service contract was read from the same
  installation.
- **Upgrade guides reviewed:** from `v0.4.0-alpha.1` through `v0.4.0-rc.2`.
- **Relevant change:** `v0.4.0-alpha.1/workspace-environment`. It removed
  `Workspace.path` and moved the directory to the workspace's default
  environment. The plugin was updated with a compatibility helper and tests.
- **Live validation:** isolated DSH `0.3.0-rc.2` and `0.4.0-rc.2` Web hosts
  (temporary `DSH_HOME`, alternate ports) loaded the `0.2.0` bundle. In both,
  the plugin's flows, catalog, and PWA routes responded; the catalog returned
  the test workspace's directory; and a flow referencing that directory found
  the workspace (the probe reported `session-not-found` for its missing
  session). DSH 0.3 used `Workspace.path`; DSH 0.4 used
  `environments.mainDirectory`.
- **Other guides:** the remaining entries did not change a surface listed
  below. Timer changes, new agent APIs, and workspace-follow/UI changes are not
  used directly by this plugin.
- **Notificações push:** the push notifier also reads the `approval/asked`,
  `approval/decided`, `turn/start` and `turn/end` session events. The approval
  audit pair was confirmed in the running DSH `0.4.0-rc.2` packages and in the
  published `@deepseek-ai/dsh-user-approval@0.3.0-rc.2` package. Physical-device
  Web Push delivery is not covered by the automated or isolated-host checks.

## DSH surfaces used

When reading DSH upgrade guides, treat a change to any item below as relevant.
Also search for the symbol names before and after the change.

### Manifest and client composition

| Surface | Where the plugin uses it |
| --- | --- |
| `engines.dsh` | `package.json` |
| `dsh.bundle.patch` | `package.json`, `cordis.patch.yml` |
| `dsh.client.platform` and `dsh.client.immediately` | `package.json` |
| `dsh.client.inject`: `@deepseek-ai/dsh-client-locale`, `@deepseek-ai/dsh-client-ui-layout`, `@deepseek-ai/dsh-client-ui-sidebar`, `@deepseek-ai/dsh-client-ui-workspace` | `package.json`, `client.js` |

### Host services and callbacks

| Surface | Where the plugin uses it |
| --- | --- |
| Injected services: `agents`, `connection`, `sessionController`, `sessionQuery`, `webServer`, `workspaceRegistry` | `index.js` (`export const inject`) |
| Optional services: `agentPresets`, `llm`, `agentDefaultModel` | `lib/flow-admin.js`, `lib/ai-flow.js`, `lib/explore.js` |
| `workspaceRegistry.list()`, `.get(id)` | `lib/workspace.js`, `lib/flow-admin.js` |
| `Workspace.id`, `.title`, `.sessionIds`, `.getSessionHeaders()` | `lib/flow-admin.js`, `lib/resolve.js`, `lib/targets.js`, `lib/explore.js` |
| `Workspace.defaultEnvironmentId`, `workspaceRegistry.environments.mainDirectory(id)` | `lib/workspace.js` |
| Legacy `Workspace.path` | `lib/workspace.js` fallback for DSH 0.3 |
| `sessionController.list`, `.state`, `.events`, `.create`, `.rename`, `.prompt`, `.updateQueue` | `index.js`, `lib/conversation.js`, `lib/flow-admin.js`, `lib/flow-requests.js`, `lib/explore.js` |
| `sessionQuery.readTitleSnapshots(ids, signal)` | `index.js`, `lib/resolve.js`, `lib/flow-admin.js`, `lib/explore.js` |
| `agents.get(id)`, `agents.list()` | `index.js`, `lib/agent-tools.js`, `lib/prompts.js` |
| Agent status, pending input, and inbox fields read from session/agent state | `index.js`, `lib/conversation.js`, `lib/flow-requests.js` |
| `agent.ctx.systemPrompt.section({ name, order, text, interpolate, replacement, retirement })` | `lib/prompts.js` |
| `agent.ctx.tools.register(tool)` | `lib/agent-tools.js` |
| `connection.allowsRemoteAuthorities` | `index.js` |

### Events and event payloads

| Surface | Where the plugin uses it |
| --- | --- |
| `agent/created`, `agent/disposed` | `index.js` |
| `api-session/status` | `index.js` |
| `session/event` with `user/message`, `assistant/message`, `session/title`, `tool/call`, `tool/result`, `turn/start`, `turn/end`, `approval/asked`, `approval/decided` | `index.js`, `lib/flow-requests.js`, `lib/conversation.js`, `lib/push-notifier.js` |
| `agent/inbox/inserted`, `agent/inbox/claimed`, `agent/inbox/discarded` | `index.js` |

### Web Host and process integration

| Surface | Where the plugin uses it |
| --- | --- |
| `webServer.register({ kind: 'prefix', path, auth, handler })` | `index.js`; plugin routes `/api/session-flows` (`auth: 'required'`) and `/session-flows-app` (`auth: 'anonymous'`) |
| `webServer.getOrigin()` | `index.js`, `lib/remote-activation.js` |
| WebSocket upgrade handling for the PWA edge proxy | `edge-proxy.js`; forwards to the DSH host |
| DSH Web launch arguments preserved for remote activation: port, profile, host, `--public-url`, `--trusted-host`, `--no-open` | `lib/remote-args.js`, `lib/remote-activation-runner.mjs`, `lib/remote-launcher.js` |
| Environment variables `DSH_HOME`, `DSH_PROFILE`, `DSH_PROFILE_DIR` | `lib/storage.js`, `index.js`, `lib/remote-launcher.js` |
| Environment variables `DSH_WEB_URL`, `DSH_INSTALL_DIR`, `DSH_NODE_EXECUTABLE`, `ELECTRON_RUN_AS_NODE` | `index.js`, `lib/remote-activation.js`, `lib/remote-activation-runner.mjs`, `lib/remote-launcher.js`, `scripts/windows/start-mobile.ps1` |

The plugin's own `/api/session-flows` routes, flow file format, PWA build, and
its own `DSH_SESSION_FLOWS_EDGE_PORT` variable are not DSH APIs.

### Web client extension points

| Surface | Where the plugin uses it |
| --- | --- |
| `ctx.locale.register(namespace, locale, dictionary)` and `ctx.locale.bind(namespace)` | `client.js` |
| `ctx.slots.inject(name, callback)` and `ctx.slots.register(definition, component)` | `client.js` |
| Slots: `main`, `sidebar.panellist`, `sidebar.panellist.trailing` | `client.js` |
| `ctx.uiWorkspace.openSession(sessionId)` | `client.js` |
| Web client module loader and React externals used by the client bundle | `client.js` |

## Reviewing a new DSH release

### When to review

Review when DSH publishes a release candidate or stable release, or before a
Session flows release. A review at least once for each DSH minor line is
required before claiming support for it. Nightly and development builds do not
need a review unless a user reports a regression.

The review is about the DSH surfaces above, not about chasing every plugin
release. A DSH release with no applicable upgrade guide may still need a quick
smoke test before updating the supported-version record.

### Checklist

1. **Record the target version.** Read the version from the running
   installation (`DSH_INSTALL_DIR/package.json` and the Host's runtime version).
   Do not use a lockfile or a copy under the profile's `node_modules` to
   identify the running release.
2. **List the applicable upgrade guides.** Read
   `<DSH installation>/docs/upgrade-guide/README.md`. In that index, `v<T>`
   describes the changes when leaving release `T`; it is not the target
   release. Collect the entries between the last reviewed version and the
   target.
3. **Read only the guides that touch the surfaces above.** Each guide names the
   changed package, service, event, slot, command, configuration, or persisted
   data. If none applies, record that and run the smoke test.
4. **Search the plugin for each changed symbol.** Start with `index.js`,
   `client.js`, `lib/`, `package.json`, `cordis.patch.yml`, and `scripts/`.
   Check both old and new names; a removed API may be read indirectly.
5. **Preserve the supported lines when possible.** DSH 0.4 changed workspace
   directories. The plugin keeps one helper that prefers the environment API
   and falls back to `workspace.path`. Do not delete a previous line's branch
   without a deliberate compatibility break.
6. **Update `engines.dsh` only after the code and tests pass.** Add the new line
   to the union when it is genuinely supported. Use the exact target version
   including its prerelease suffix as the lower bound for that line.
7. **Run the automated checks.**

   ```bash
   npm test
   ```

   The workspace tests use both the DSH 0.3 and 0.4 workspace shapes.
8. **Run a manual smoke test on the DSH Web host.** Open Session flows; list
   workspaces and sessions; create or edit a flow; open a contact chat; create a
   real DSH session if that area changed; check the PWA route if the Web Host
   changed. Do not create or open two hosts over the same DSH data at once.
   For remote activation, test from a loopback host because the action is
   intentionally hidden on a remote page.
9. **Update the record and the user-facing docs.**
   - Add an entry to `CHANGELOG.md`.
   - Update the supported-version table and the last-review record in this file
     and its Portuguese version.
   - Update the DSH version references in the READMEs and the Web/mobile guide
     when support changes.
10. **Commit the review.** Keep the code change, tests, guide updates, and
    changelog entry together so the next review can see what was checked.

### Release notes template

```text
DSH reviewed: X.Y.Z
Guides reviewed: ...
Plugin surfaces affected: ...
Decision: compatible / code updated / support dropped
Tests: npm test + manual scenarios ...
```

## Limits

- The automated tests are isolated from the DSH host. They exercise the plugin's
  workspace compatibility branches, not a full DSH UI session.
- The push tests use a fake push service and a temporary store. They cover
  subscription persistence, filtering, presence, approval cancellation and
  expired-subscription removal, but not real FCM/APNs delivery, OS notification
  display, or a physical phone.
- The plugin has no CI yet. Live Host and Web UI smoke tests are manual.
- `npm test` uses Node's test runner with in-process isolation. Use the Node
  version required by DSH (`^24.22.3 || >=26.13.1`).

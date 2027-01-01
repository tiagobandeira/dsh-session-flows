# Changelog

All notable changes to Session flows are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow
[Semantic Versioning](https://semver.org/).

## [Unreleased]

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

## [0.1.0]

Initial development version, built and tested on DeepSeek Harness
`0.3.0-rc.2`.

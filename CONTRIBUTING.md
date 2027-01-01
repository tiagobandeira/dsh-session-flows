# Contributing

Session flows is an early, single-maintainer project. There is no CI yet, and
unsolicited pull requests are not accepted. Issues are the way to report
problems, request translations, and suggest work.

## Issues first

- Open an issue before changing code. Use the bug, feature, or translation
  template.
- If you want to share an improvement, describe the problem and the approach in
  an issue first. A pull request is only for an issue that has been accepted and
  assigned by the maintainer.
- Unsolicited pull requests may be closed without review.
- Forks are welcome. You can fork and change the plugin for personal or company
  use under the MIT license; you do not need permission, and you do not need to
  upstream the change.

## Branch model

- `main` contains the stable initial version of the plugin. It only receives
  reviewed releases.
- `dev` is the integration branch for accepted changes.
- Accepted pull requests target `dev`, not `main`.
- A pull request should link the issue it solves (`Closes #...`).

## Pull request expectations

- Keep one pull request focused on one issue.
- Do not add CI, runtime dependencies, or unrelated reformatting without the
  maintainer's agreement.
- Test manually on every DSH line declared in `engines.dsh` (currently
  `0.3.0-rc.2` and `0.4.0-rc.2`); explain the scenario in the pull request.
- Add a `CHANGELOG.md` entry for user-visible changes and follow the
  [DSH compatibility review](docs/DSH-COMPATIBILITY.md) when an upgrade changes
  a DSH API used by the plugin.
- Update the README or docs for user-visible behavior changes.
- Do not include personal flows, `.state`, credentials, API keys, hostnames, or
  screenshots with private data.
- There is no CI; review and testing are manual and best-effort. Not every issue
  or pull request will be accepted.

## Translations

- Portuguese and English are maintained; Chinese needs native review. Use the
  translation issue template.
- Do not translate tool names (`session_flow_*`), JSON keys, or file names.
- UI strings live in `client.js` and `locale/`; documentation lives in `docs/`.

## Communication

- Issues can be written in Portuguese or English.
- Be respectful and include concrete steps or examples.
- For a security report, avoid secrets in the issue; contact the maintainer
  privately if the report would expose sensitive information.

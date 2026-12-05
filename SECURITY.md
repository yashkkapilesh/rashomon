# Security policy

## Supported versions

| Version | Supported |
| --- | --- |
| 0.1.x | yes |

## Reporting a vulnerability

Please use GitHub private vulnerability reporting: **Security > Report a vulnerability** on this repository. Do not open a public issue. You will get an acknowledgement within 3 working days and a fix or mitigation plan within 14 days for confirmed issues.

## Scope and threat model

rashomon is local-first. It treats every PRD, model reply and build as untrusted input.

- **Builds are untrusted code.** They are only ever opened in a Playwright context with `offline: true`, service workers blocked, and a route handler that aborts every request except the build's own `index.html` (no network, no other local files). `rashomon serve` binds to 127.0.0.1 and serves builds with `Content-Security-Policy: sandbox allow-scripts ...; connect-src 'none'`.
- **Path traversal.** The viewer decodes the URL first and then checks the resolved path stays inside the run folder, so `..%2f`, `%2e%2e/` and backslash forms are refused; dot-folders and unknown file types are never served. MCP tool paths are confined to the server's working directory.
- **Reports** escape every user-derived string and carry `default-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:` with no scripts.
- **Keys** come from environment variables only, are never logged or written to disk, and are redacted from provider error messages. Remote endpoints must be HTTPS. Requests time out after 5 minutes.
- **Inputs** are size-capped (PRD 2 MB, build 1 MB, 200 assumptions per build).

Out of scope: what a provider does with the PRD you choose to send it.

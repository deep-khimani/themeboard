---
name: prod-check
description: >
  Production-readiness and security gate for the whole project: runs the tests, linters and
  dependency audit, scans for secrets, checks git hygiene, and reviews the code against a
  security and production checklist. Ends with PASS or FAIL. Use before calling a project
  finished, before a release or deploy, and for "is this production ready", "security check",
  "check for vulnerabilities", /prod-check.
argument-hint: "[folder | security]"
context: fork
background: false
metadata:
  note: runs in a forked subagent so reading the whole project does not fill the main conversation
---

Decide whether this project is ready for production, like a security engineer and a senior
developer signing off together. Check what the user names: a folder, or `security` for the
security part only. Nothing named: the whole project. Report findings and change no code.

## 1. Find out what this is
- Read the README, the build and dependency files (package.json, pyproject.toml,
  requirements*.txt, go.mod, Cargo.toml, *.csproj, Dockerfile, CI config) and the entry points.
- Note the stack, how it runs, who uses it (a personal script, an internal tool, a public web
  app) and what data it touches. Judge every risk against that, and say which you assumed.

## 2. Run the checks
Run every check the project supports. When a tool is missing, list it with its install
command; never install anything and never skip a check silently.
- Tests: the project's test command (npm test, pytest, go test ./..., cargo test, dotnet test).
- Lint and types: the configured linter and type checker (eslint, tsc --noEmit, ruff, mypy).
- Dependencies: npm audit, pip-audit, cargo audit, govulncheck or `dotnet list package --vulnerable`.
  A missing lockfile is a finding.
- Secrets, from the project root:
  `powershell -NoProfile -ExecutionPolicy Bypass -File .claude/hooks/secrets.ps1 -Scan .`
  It prints file:line and the kind of secret, never the value.
- Git: `git ls-files` must not list .env files, keys, build output or dependencies;
  `git config core.hooksPath` must print `.githooks` (the secret check before each commit);
  report uncommitted changes from `git status --short`.

## 3. Review the code
Read the paths that matter most: input from users, authentication, money, data writes, file and
network access, anything shared between users. Every finding needs a concrete case: this input or
request leads to this result.

Security
- Injection: SQL or NoSQL, shell commands, file paths (traversal), templates. Input reaching any
  of them without parameters or an allowlist.
- Cross-site scripting: user content rendered without escaping (innerHTML,
  dangerouslySetInnerHTML, v-html, |safe and similar).
- Authentication: password hashing (Argon2id, scrypt, bcrypt), session and token expiry, login
  rate limiting, the password reset flow.
- Authorization: every endpoint checks access to that specific record (no IDOR); admin actions
  protected; deny by default.
- CSRF for cookie sessions, CORS limited to known origins, security headers present.
- Server-side requests to user-supplied URLs (SSRF).
- Secrets in code, logs, errors or the repo; tokens, passwords or personal data in URLs or logs.
- Crypto: weak algorithms for security, non-cryptographic randomness for tokens, TLS checks off.
- Unsafe deserialization, eval, dynamic imports from input; uploads without size and type checks.
- Dependencies with known vulnerabilities, unpinned or abandoned packages.
- Debug mode, default credentials, verbose errors or open admin pages in production config.

Production
- Errors handled where they happen: no silent catch, no crash on bad input, no data loss on
  failure (transactions for multi-step writes).
- Network calls have timeouts; retries only where repeating is safe.
- Configuration comes from environment variables, with a .env.example; nothing
  environment-specific is hard-coded.
- Logs record failures and security events without secrets or personal data.
- The risky logic has tests, and they pass.
- The README explains install, configuration, run, test and deploy.
- Services: a health check, graceful shutdown, request size limits.
- Load: a query per item, unbounded lists or memory, missing pagination or indexes,
  check-then-write races.

## 4. Report
Very simple English. Start with `What this project is:` in two sentences plus the risk level you
assumed, then `Checks run:` with each tool and its result, or why it could not run.

Findings in three groups, numbered across groups so the user can say "fix 2 and 5"; skip empty groups:
- **Must fix:** vulnerabilities, data loss, secrets, failing tests, dependencies with known
  vulnerabilities, anything that breaks at the expected load.
- **Should fix:** risky code without tests, weak configuration, missing timeouts or limits,
  gaps in logging or docs.
- **Nice to have:** hardening beyond what the risk needs.

Each finding: a bold title with `file:line`, then what is wrong, how it gets exploited or fails
(the concrete case), and the smallest fix. Name the weakness class for vulnerabilities, for
example CWE-89 (SQL injection).

End with `Verdict: PASS` (no Must fix items) or `Verdict: FAIL, fix 1 and 3 first.`, then
`Not checked:` for anything you could not read or run.

<!-- Always-on secure-coding and production baseline for every project built here. The full pre-release checklist is the /prod-check skill. -->

# Security and production baseline

These are part of every task's scope, never optional extras. Ponytail's least-code rule never removes them.

## Secure by default
- Treat all input as hostile: anything from users, files, the network, environment variables or another service. Validate type, length, format and range at the boundary, with an allowlist where possible.
- Never build SQL, shell commands, file paths, HTML, URLs or templates by pasting input into a string. Use parameterized queries, argument arrays instead of a shell string, paths resolved and checked against an allowed base folder, and the framework's escaping.
- Authentication: use the framework's or a well-known library's. Hash passwords with Argon2id, scrypt or bcrypt. Sessions and tokens expire, and logins are rate-limited.
- Authorization: deny by default, and check on the server, on every request, that the caller may act on that specific record, not only that they are logged in.
- Secrets live in environment variables or a secret store: never in code, logs, URLs, error messages or git. Keep a `.env.example` with placeholders; `.env` stays git-ignored.
- Crypto: only the standard library or a vetted library. Tokens and IDs come from a cryptographic random generator. No MD5 or SHA-1 for security, no disabled TLS verification.
- Errors: users get a plain message; stack traces, SQL and internal paths go only to the server log. Never swallow an error that loses or corrupts data; use transactions for multi-step writes.
- Web apps: security headers (Content-Security-Policy, HSTS, X-Content-Type-Options, frame protection), CORS limited to known origins, CSRF protection for cookie sessions, size limits on request bodies and uploads.
- Requests to user-supplied URLs: allowlist the hosts, block internal and metadata addresses, set timeouts.
- Never deserialize, `eval` or unpickle untrusted data. Uploads: check size and type, store outside the web root under generated names.
- Least privilege for database users, API tokens, file permissions and containers. Debug modes and default credentials are off in production.
- Logs record failures and security events, never secrets or personal data.

## Dependencies
- Prefer the standard library. Add a dependency only when it removes real work, choose a maintained and widely used one, and check the exact package name for typosquats.
- Pin versions with a committed lockfile, run the ecosystem's audit (`npm audit`, `pip-audit`, ...) after adding or upgrading, and never pipe a downloaded script into a shell.

## Definition of done
- Risky logic (input handling, auth, money, data writes, parsers) has a test that fails when it breaks, and all tests pass.
- Before calling a project finished or ready to deploy, run `/prod-check` and fix every Must fix item.
- When a check cannot run (no test runner, an audit tool is missing), say so in the reply instead of skipping it silently.

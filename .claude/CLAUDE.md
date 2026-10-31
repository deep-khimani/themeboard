<!--
Maintainer notes (HTML comments are stripped before Claude reads this file). Details: .claude/README.md.
- Always on: .claude/rules/karpathy-guidelines.md (from https://github.com/multica-ai/andrej-karpathy-skills, MIT)
  and .claude/rules/security.md (secure-coding and production baseline).
- Ponytail, on top at a session level: .claude/skills/ponytail*/ from https://github.com/DietrichGebert/ponytail (MIT),
  injected and tracked by .claude/hooks/ponytail.ps1 (a PowerShell port of its Node.js hooks).
- Safety hooks: guard.ps1 (destructive shell commands), secrets.ps1 (credentials in files; also the git
  pre-commit check in .githooks/). Wiring: .claude/settings.json. Tests: .claude/hooks/tests/run-tests.ps1.
-->

# Project instructions

This project is private. Never make its code or configuration public: no public repositories, package registries, gists or shared pages. Ask before pushing to any remote.

## How the guidelines combine

The Karpathy guidelines and the security baseline in `.claude/rules/` always apply. Ponytail applies on top of them at the level the session hook reports (lite, full or ultra); when Ponytail is off, only the rules files apply. Where they pull in different directions:

- **Security is scope, not an extra.** Ponytail's least-code rule never removes validation, authorization, error handling, secret handling or the tests that risky logic needs.
- **Unclear request.** Ask first when the possible readings lead to different code that is hard to undo (stored data, schemas, public interfaces, money, security), or when no reading is clearly the most likely. Otherwise, build the smallest version of the most likely reading and state that assumption in one line.
- **Deleting code.** Inside the task's scope, prefer deleting code to adding it. For dead code outside the task, mention it and leave it in place; `/ponytail-audit` is the cleanup pass.
- **Verifying.** Match the check to the risk. A bug fix gets a reproduction first when one is practical. New non-trivial logic gets one small test or self-check. A trivial change needs none.

## Claude setup

After changing anything in `.claude/hooks/` or `.claude/settings.json`, run `powershell -NoProfile -ExecutionPolicy Bypass -File .claude/hooks/tests/run-tests.ps1` and fix every failure before finishing.

## Environment

As of 2026-10-31 this machine has Windows PowerShell 5.1, Git 2.56 with Git Bash, and Python 3.12 (run it as `py`). Node.js is not installed. The project folder is inside OneDrive.

## Project-specific guidelines

<!-- Add the stack, build and test commands, and conventions here once the project has code. -->

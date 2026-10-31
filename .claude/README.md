# Claude Code setup (private)

Personal configuration for this project. Not for publication. It contains MIT-licensed text from
[andrej-karpathy-skills](https://github.com/multica-ai/andrej-karpathy-skills) and
[ponytail](https://github.com/DietrichGebert/ponytail), credited in each file; keep those notices
if a copy ever leaves this machine. Claude Code does not load this README; it is for people.

## What runs when

| When | What | File |
|---|---|---|
| Every session | Karpathy guidelines, security baseline, project instructions | `rules/*.md`, `CLAUDE.md` |
| Session start and after compaction | Ponytail rules for the active level, plus a map of existing code | `hooks/ponytail.ps1` |
| Every prompt | Tracks `/ponytail <level>`, "stop ponytail", "normal mode" | `hooks/ponytail.ps1` |
| Subagent start | The same Ponytail rules for the subagent | `hooks/ponytail.ps1` |
| Before rm, Remove-Item (and aliases), cmd, git push / reset / clean | Blocks or asks about destructive commands | `hooks/guard.ps1` |
| Before every Write, Edit, NotebookEdit | Blocks credentials being written into files | `hooks/secrets.ps1` |
| Before every git commit | Stops commits that contain secrets or a .env file | `../.githooks/pre-commit` |
| On demand | `/ponytail`, `/ponytail-review`, `/ponytail-audit`, `/ponytail-debt`, `/ponytail-gain`, `/ponytail-help`, `/prod-check` | `skills/` |

## Safety rules
- **guard.ps1** denies deleting a drive root, the home folder, any folder above the project, or
  the project's `.git`. It asks before deleting the project folder itself, anything in `.claude`
  or inside `.git`, anything outside the project and temp folders, junctions and symlinks, and
  paths only known at run time. It also asks before `git push --force`, `git reset --hard` and
  `git clean -f`.
- **secrets.ps1** denies writing known key formats (AWS, GitHub, GitLab, Slack, Stripe, Google,
  Anthropic and OpenAI, npm, PyPI, Hugging Face, SendGrid, Azure, private keys) and hard-coded
  passwords. Placeholders and documented example keys pass. Messages never repeat the value.
- **settings.json permissions:** Claude cannot read or edit `.env`, `.env.*` (except
  `.env.example`), `*.pem`, `*.key` or `secrets/`, through its file tools, PowerShell or Bash
  (verified 2026-10-31). Pushes, `gh repo create` and `npm publish` always ask, even in auto
  mode; making a GitHub repository public is denied.
- **Failure behaviour:** the Ponytail hooks never block a prompt; on an error they show a warning.
  The guard and secret hooks ask when they hit an error, and block the action if they cannot
  run at all (`onFailure: block`).

## Check that it works
```
powershell -NoProfile -ExecutionPolicy Bypass -File .claude/hooks/tests/run-tests.ps1
```
About 150 checks in about a minute: script syntax, settings wiring, every hook decision, the
pre-commit check in a throwaway repo, stuck input, log masking and rotation. It uses a sandbox
in `%TEMP%` and leaves the project untouched. Run it after any change in `.claude/`.

## Logs and state
- `.claude/logs/hooks.log`: every guard and secrets decision plus hook errors. Credentials in
  URLs and key=value pairs are masked; rotates at 256 KB; git-ignored.
- `%LOCALAPPDATA%\claude-ponytail\sessions\`: one small file per session with its Ponytail
  level, pruned after 30 days.

## Change things
- Default Ponytail level: `PONYTAIL_DEFAULT_MODE` in `settings.json` (`lite`, `full`, `ultra`, `off`).
- All hooks off for a while: `"disableAllHooks": true` in `settings.json`.
- Every file edit blocked with "onFailure is block": `secrets.ps1` cannot run. Fix it in the
  editor or from a terminal, run the tests, or set `disableAllHooks` while repairing it.
- New clone of this repo: run `git config core.hooksPath .githooks` once to enable the commit check.
- Update from upstream: download the new Ponytail release, compare its `skills/*/SKILL.md` with
  `skills/ponytail*/`, merge, update the version in each skill's `metadata`, run the tests.

## Known limits
- Windows only: the hooks run `powershell.exe`.
- Each prompt waits about 0.4 s and each file edit about 0.5 s while PowerShell starts.
- guard.ps1 reads command text. Deletes inside scripts, .NET calls and nested shells are not seen;
  the normal permission prompt stays the last line of defence.
- secrets.ps1 matches known formats; it does not see secrets written by shell commands or
  unusual key formats. Add a full scanner such as gitleaks if the project gets a CI pipeline.
- The project lives in OneDrive. Keep it "Always keep on this device" so git files never go
  online-only, or move it to a folder outside OneDrive.

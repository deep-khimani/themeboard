---
name: ponytail-help
description: >
  Quick reference for ponytail levels, skills and commands in this project.
  One-shot display. Use for /ponytail-help, "ponytail help", "how do I use ponytail".
license: MIT
metadata:
  source: adapted from https://github.com/DietrichGebert/ponytail (skills/ponytail-help/SKILL.md, v5.3.3)
---

# Ponytail Help

Display this reference card when invoked. One-shot: do NOT change mode, write
files, or persist anything.

## Levels

| Level | Trigger | What changes |
|-------|---------|--------------|
| **Lite** | `/ponytail lite` | Build what was asked, name the smaller option in one line. |
| **Full** | `/ponytail full` | The smallest complete change, a check where the logic needs one, and a reply that names what was skipped and any risk. Default. |
| **Ultra** | `/ponytail ultra` | Also questions the request and pushes back before building. |

`/ponytail` alone reports the level, or switches ponytail on if it was off.
The level lasts until you change it or the session ends; compaction keeps it.

## Skills

| Skill | What it does |
|-------|--------------|
| `/ponytail` | Set the level, or turn ponytail off with `/ponytail off`. |
| `/ponytail-review` | Quality review of a change: bugs, security, load, missing tests, speed, what to cut. Each finding says what goes wrong and how to fix it. |
| `/ponytail-audit` | The same review for the whole repo, ranked. Runs in a subagent so the main conversation stays small. |
| `/ponytail-debt` | Collect `shortcut:` comments into a ledger. |
| `/ponytail-gain` | Benchmark scoreboard: less code, lower cost, faster. |
| `/ponytail-help` | This card. |

## Deactivate

Say "stop ponytail" or "normal mode" (as the whole message), or run
`/ponytail off`. Resume anytime with `/ponytail`. The Karpathy guidelines in
`.claude/rules/` stay on either way.

## Default level

New sessions start at `PONYTAIL_DEFAULT_MODE` from the `env` block in
`.claude/settings.json`: `lite`, `full` (default), `ultra` or `off`.

## How it is wired in this project

- `.claude/hooks/ponytail.ps1` injects the rules at session start and after
  compaction, tracks `/ponytail` and "stop ponytail", and hands the rules to
  subagents. It also adds a short map of the functions and classes that
  already exist, so they get reused.
- The injected rules are the body of `.claude/skills/ponytail/SKILL.md`; edit
  that file to change them.
- Not included from upstream: the status band and task board, webhooks, and
  `/ponytail default <level>`.

## Troubleshooting

Ponytail seems inactive, or a hook warning appears: read `.claude/logs/hooks.log`, then run
`powershell -NoProfile -ExecutionPolicy Bypass -File .claude/hooks/tests/run-tests.ps1`.

## Related

`/prod-check` is the security and production-readiness gate to run before calling a project done.

## More

Full docs and examples: https://github.com/DietrichGebert/ponytail

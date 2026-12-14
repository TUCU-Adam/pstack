---
name: setup-pstack
description: Configure which models pstack uses per role and at what reasoning budget. Detects your available models and writes a config file that overrides the harness defaults. Use for /setup-pstack, "configure pstack models", "pstack budget", or changing pstack's model choices.
---

# Setup pstack

Write the harness's `pstack-models.md` config file that sets pstack's model per role. Check your harness adapter under `../../docs/harness/` for the exact path (`~/.gemini/config/pstack-models.md` in Antigravity, `~/.claude/rules/pstack-models.md` in Claude Code, or `.agents/pstack-models.md` for a repo-local override).

## Steps

### 1. Detect available models

Enumerate the model values (or tiers and effort levels) you can pass to a subagent in this harness, per `../../docs/harness/`. That is the dependable source. If you cannot detect any, ask the user to paste the model names they have access to. Never write a model value you have not confirmed is valid for this harness. The aliases `inherit-parent` and `auto` are always valid.

### 2. Load current state

Start from the harness adapter's default role-to-model mapping (`../../docs/harness/`). If the model config file already exists, read it and treat its `# budget` line and its role values as the current choices. Drop any retired role name not listed in step 5 and tell the user what you dropped.

### 3. Budget, map, and confirm

**(a) Ask for a budget.** Prefer the structured question tool over free text. Offer these three options with these exact labels, and name the current budget when the config records one. With no config, say that `large` matches the defaults.

- `large — highest reasoning`
- `medium — balanced reasoning`
- `small — fast, lower cost`

**(b) Apply it.** Build the working table from the harness defaults, and on a re-run keep any role the user customized by family, list, or alias (`inherit-parent`, `auto`). Scale each real model entry by the budget using the harness's effort or tier ladder (`large` keeps the top default, `medium` steps down one level, `small` steps down two). `inherit-parent` and `auto` do not change. If a scaled value is not valid in this harness, use the nearest valid option at or below the target, else mark the role as needing a choice.

**(c) Show the roles and confirm.** Show every role with its model, marking any value not in the detected set as needing a choice. Also list any lines step 2 dropped. Ask whether to accept as-is or change specific roles, offering the detected models plus `inherit-parent` and `auto` (both mean: omit the model override so the subagent inherits the parent chat model). Prefer the structured question tool over free text. For panel roles (`arena runners`, `interrogate reviewers`) the value is a list, and one subagent runs per entry, alias entries included, so the list length sets the count. `arena cross-judge pool` is also a list, but Arena runs one judge, picking the first entry from a different vendor (or a distinct tier when single-vendor). An `inherit-parent` or `auto` value never judges unless no distinct option exists. `swarm workers` is the default model for every worker unless a race or comparison assigns another model per arm.

### 4. Validate

Every real model value written must be valid for the current harness's subagent tool. `inherit-parent` and `auto` always pass. If a chosen value is invalid, stop and ask again.

### 5. Write the config

Write the harness's `pstack-models.md` file (no frontmatter needed), with a `# budget` line and one line per role, using the same labels poteto-mode uses. Never write role lines into `CLAUDE.md` or `AGENTS.md`. Overwrite the whole file so re-runs stay idempotent. Shape:

```
# pstack model configuration. One line per role. Delete a line to fall back to the harness default.
# `inherit-parent` or `auto` as a value: the role runs on the parent chat model (omit the model override). Alias entries in a panel list still count toward its fan-out.
# budget: large
feature, refactoring: <primary model or inherit-parent>
bug-fix: <primary model or inherit-parent>
perf-issue: <primary model or inherit-parent>
hillclimb: <primary model or inherit-parent>
judgment and prose: <primary model or inherit-parent>
arena runners: <seat 1>, <seat 2>, <seat 3>
arena cross-judge pool: <judge 1>, <judge 2>
swarm workers: <worker model or inherit-parent>
interrogate reviewers: <seat 1>, <seat 2>, <seat 3>
```

### 6. Confirm

Tell the user the config path that was written and that it applies to new sessions. Re-running this skill updates it.

### 7. Offer a verification skill (optional)

Check whether the project has a way to drive the real app for proof (a `verify-*` skill, or an existing harness). If not, offer once: "want a project-local verification skill, so agents can drive the app the way a user does and prove changes work? I can generate one with /create-verification-skill." On yes, invoke `/create-verification-skill` (resolves wherever pstack is installed: workspace, user, or plugin). On no, move on without pushing.

### 8. Offer a formal verification skill (optional)

Check whether the project already has a formal verification skill (a project skill that runs a model checker, a proof, or another verifier against the code). If not, offer once: "want a formal verification skill, so agents can prove a key property of your code holds in every case in scope, not only the cases tests reach? I can generate one with /create-formal-verification-skill." On yes, invoke `/create-formal-verification-skill` (resolves wherever pstack is installed: workspace, user, or plugin). On no, move on without pushing.

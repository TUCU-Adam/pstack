# pstack in Antigravity

pstack skills use harness-neutral names. In Antigravity, map them with the tables below. `<pstack>` is the plugin root (`.agents/plugins/pstack/` in a workspace, or `~/.gemini/config/plugins/pstack/` globally).

## Tools

| pstack concept | Antigravity |
| --- | --- |
| Spawn a subagent | `invoke_subagent` (background by default; notifies on completion). Use `run_workflow` for deterministic multi-agent fan-outs. |
| Spawn `poteto-agent` or `comment-sicko` | Pass `TypeName` when registered by the plugin; otherwise `define_subagent` from `<pstack>/agents/<name>.md` once, then `invoke_subagent`. |
| Spawn a general subagent | `invoke_subagent` with `TypeName: "self"`. |
| Spawn a read-only subagent | `invoke_subagent` with `TypeName: "research"`. |
| Isolated workspace / worktree worker | `invoke_subagent` with `Workspace: "share"` (shared git storage) or `Workspace: "branch"` (isolated clone). Name the target branch in the brief. |
| Resume a subagent | `send_message` with the subagent's `conversationId`. |
| Ask a structured question | `ask_question`. |
| Task checklist / todo list | `update_steps` for phased checklists; `update_focus` for live status. |
| Run another pstack skill | `read_file` on `<pstack>/skills/<name>/SKILL.md` and follow it. |
| Recurring loop / timer | `schedule` (one-shot timer or cron) or recommend `/goal` / `/schedule` for user-driven loops. |
| Drive a web UI when no `verify-*` skill exists | `invoke_subagent` with `TypeName: "browser"` (`Model: "flash"` by default). |
| Open a PR / inspect CI and review threads | `gh` CLI via `run_command`. |

## Models

`invoke_subagent` accepts `Model` tiers: `inherit`, `pro`, `flash`, `flash_lite`.

| Role | Antigravity default |
| --- | --- |
| `feature, refactoring`, `bug-fix`, `perf-issue`, `hillclimb`, `judgment and prose` | `inherit` (or `pro`) |
| `swarm workers`, verification, mechanical edits | `flash` (or `inherit`) |
| `arena runners`, `interrogate reviewers` | `pro`, `inherit`, `flash` (or multiple `inherit` runs with distinct prompts; use `cross-judge` on another tier when single-vendor) |
| `inherit-parent` or `auto` | `Model: "inherit"` (or omit `Model`) |

Model config path: `~/.gemini/config/pstack-models.md` (or `.agents/pstack-models.md` for a repo-local override). Read it at session start when running `/poteto-mode`, `/arena`, `/swarm`, `/interrogate`, or `/setup-pstack`.

## Paths

| pstack concept | Antigravity |
| --- | --- |
| Project skills | `.agents/skills/<name>/` |
| User skills | `~/.gemini/config/skills/<name>/` |
| Project rules | `AGENTS.md`, `GEMINI.md`, `.agents/rules/` |
| Plugin directory | `.agents/plugins/pstack/` (workspace) or `~/.gemini/config/plugins/pstack/` (global) |
| Transcripts | `<appDataDir>/brain/<conversation-id>/.system_generated/logs/transcript.jsonl` (start with compact `transcript.jsonl`; read matching lines in `transcript_full.jsonl` only when truncated). |

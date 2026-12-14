# pstack in Claude Code

pstack skills use harness-neutral names. In Claude Code, map them with the tables below. `<pstack>` is the plugin root (`.agents/plugins/pstack/` when vendored, or `~/.claude/plugins/` when installed). Never pass a field or value the tool schema rejects.

## Tools

| pstack concept | Claude Code |
| --- | --- |
| Spawn a subagent | `Agent` (runs in the background by default and notifies on completion). |
| Spawn `poteto-agent` or `comment-sicko` | `subagent_type: "pstack:poteto-agent"` or `"pstack:comment-sicko"`. |
| Spawn a general subagent | `subagent_type: "general-purpose"` (keeps session MCP servers). |
| Spawn a read-only subagent | `subagent_type: "Explore"`. It keeps `Bash`, so include "do not edit files" in the brief and check `git status` afterward. |
| Isolated workspace / worktree worker | `isolation: "worktree"`. Name the branch or commit to check out in the brief. |
| Resume a subagent | Spawn a fresh `Agent` and include the earlier result and branch in its brief. |
| Ask a structured question | `AskUserQuestion`. In `-p` mode it is absent, so ask in plain text. |
| Task checklist / todo list | `TodoWrite` if available; otherwise keep the list in your reply and update it at each phase. |
| Run another pstack skill | `Read` `<pstack>/skills/<name>/SKILL.md` and follow it. When telling the user to type a command, write `/pstack:<name>`. |
| Recurring loop / timer | `/loop` if available, or a watcher subagent with `gh` polling. |
| Open a PR / inspect CI and review threads | `gh` CLI via `Bash`. |

## Models

`Agent` accepts `model` (`opus`, `sonnet`, `haiku`, `fable`) and `effort` (`low`, `medium`, `high`, `xhigh`).

| Role | Claude Code default |
| --- | --- |
| `feature, refactoring`, `bug-fix`, `perf-issue`, `hillclimb`, `judgment and prose` | `opus xhigh` |
| `swarm workers`, verification, mechanical edits | `opus high` (or `sonnet high`) |
| `arena runners`, `interrogate reviewers` | `fable high`, `opus high`, `inherit-parent` |
| `arena cross-judge pool` | `opus high`, `sonnet high` (same-vendor note when no second vendor is available) |
| `inherit-parent` or `auto` | Omit `model` and `effort`. |

A role value `<model> <effort>`, such as `opus high`, maps to `model: "opus"` and `effort: "high"`.

Model config path: `~/.claude/rules/pstack-models.md` (loaded into every new session automatically). Never write role lines into `CLAUDE.md` or `AGENTS.md`.

## Paths

| pstack concept | Claude Code |
| --- | --- |
| Project skills | `.claude/skills/<name>/` (or `.agents/skills/<name>/` if shared across harnesses) |
| User skills | `~/.claude/skills/<name>/` |
| Project rules | `CLAUDE.md`, or `AGENTS.md` when no `CLAUDE.md` exists |
| Plugin directory | `~/.claude/plugins/` (`.claude-plugin/plugin.json`) or `.agents/plugins/pstack/` |
| Transcripts | `~/.claude/projects/<slug>/<session>.jsonl`, where `<slug>` is the workspace path with `/` and `.` replaced by `-`. The newest `.jsonl` is the current session; `<session>/subagents/` holds subagent transcripts. Read only this workspace's folder. |

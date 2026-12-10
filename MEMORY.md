# MEMORY.md — Durable Project & Evolution Memory

Curated, human-readable operational facts and lessons learned across autonomous and human sessions. Keep entries concise, factual, and free of secrets.

## Architecture Facts

- **Three clients preserved**: `apps/web` (TanStack Start SSR), `apps/desktop` (Tauri 2), and `apps/mobile` (Expo RN), plus `docs/` (Fumadocs SSG).
- **Bare-metal factory mode**: `kipivod` supports `--max-concurrency 1..=64` (`KIPIVO_MAX_CONCURRENCY`) so a 64-core / 128GB bare-metal host can execute parallel worktrees, checks, and Best-of-N Codex evolution variants concurrently.
- **Immutable kernel**: `crates/runner`, `.kipivo.toml`, `SOUL.md`, and core DB schemas require L3 human approval before merge.

## Operational Lessons

- Always run `bun run check` (and `cargo test --locked --manifest-path apps/desktop/src-tauri/Cargo.toml` when touching Tauri) before committing.
- Update `packages/protocol/fixtures/ws-messages.json` in lockstep whenever any Runner WS message changes.

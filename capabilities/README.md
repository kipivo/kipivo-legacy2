# Capability Cells (`capabilities/`)

Self-contained, loosely coupled feature modules that autonomous Codex evolution runs can create, test, and iterate on safely at **L2 autonomy** without touching the immutable kernel.

## Cell Contract

Each capability lives in its own directory `capabilities/<name>/`:

- `manifest.json` — Declares `name`, `version`, `description`, `entry`, and `permissions` (strict allowlist).
- `index.ts` (or Rust/script entry) — Pure implementation that interacts with Kipivo only through public CLI/API contracts; **cells must not import sibling cells**.
- `index.test.ts` — Deterministic unit tests (zero real LLM/network calls) that must pass before the cell is eligible for staging.

## Evolution Workflow

1. Create or modify a single cell in an isolated worktree via `kipivo evolve`.
2. Verify against the `base_sha` quality gate + cell unit tests.
3. Rank Best-of-N variants by gate pass rate, warning count, and diff minimality.
4. Stage winning branch or trigger Watchdog canary verification.

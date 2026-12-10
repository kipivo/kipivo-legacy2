# SOUL.md — Immutable Kernel Constitution

This file defines the non-negotiable security, reliability, and governance invariants for autonomous Bot evolution on this repository.

## 1. Protected Kernel Paths (L3 — Human Approval Required)

Autonomous evolution runs may **propose** diffs touching these paths, but must **never** auto-merge or silently alter them without explicit human approval:

- `SOUL.md`
- `.kipivo.toml`
- `AGENTS.md`
- `ARCHITECTURE.md`
- `.oxlintrc.json`
- `scripts/check-policy.ts`
- `crates/runner/`
- `packages/db/src/schema/`
- `apps/api/src/auth/`
- `.github/workflows/`

## 2. Autonomy Tiers

| Tier                      | Scope                                                                                        | Policy                                                                                                  |
| :------------------------ | :------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------ |
| **L1 (Auto-Safe)**        | `MEMORY.md`, `EVOLUTION_LOG.md`, `SKILLS/`, additive unit tests (`*.test.*`)                 | May auto-apply after passing `base_sha` verification gates.                                             |
| **L2 (Capability Cells)** | Self-contained modules under `capabilities/<name>/` (manifest + implementation + unit tests) | May auto-stage on an isolated evolution branch and canary-verify; notify human with clean diff & score. |
| **L3 (Kernel Protected)** | Any protected kernel path or shared contract/schema change                                   | Strict human approval required before merge.                                                            |

## 3. Non-Negotiable Evolution Invariants

1. **Base-SHA Gate Integrity**: Verification commands and policy gates are always read from `base_sha`, never from the candidate diff.
2. **No Weakened Checks**: Never delete, skip, or relax existing tests, lints, or type checks to make a candidate pass.
3. **Canary & Rollback First**: Any self-updating host deployment must pass a bounded Watchdog health check; failure automatically rolls back to the Last-Known-Good (LKG) commit and logs the crash diagnostics to `EVOLUTION_LOG.md`.
4. **No Secret Leakage**: Never emit tokens, credentials, or `.env` values into logs, prompts, diffs, or `MEMORY.md`.

# Orca-Inspired Architecture & Self-Evolving Factory Blueprint

This document defines the unified architecture and feature design for Kipivo, combining:

1. **Orca's high-leverage Local-First ADE patterns**: multi-worktree split-pane cockpit, persistent PTY with Chat/Terminal duality, direct/Tailscale/E2EE-Relay desktop-to-mobile connectivity, transparent Markdown identity/memory (`SOUL.md` / `MEMORY.md`), CLI-first self-orchestration, and modular capability plugins;
2. **Kipivo's immutable security kernel & three-client foundation**: Rust `kipivod` (`base_sha` `.kipivo.toml` verification, worktree isolation, merge strategies, checkpoint restore), `apps/web`, `apps/desktop`, `apps/mobile`, and optional cloud sandboxes for open-source/remote testing;
3. **Bare-Metal 64-Core Factory + Unlimited Codex Self-Evolution**: high-concurrency parallel execution (`1..=64` slots), Best-of-N evolutionary racing, Canary Watchdog auto-rollback, and anti-entropy refactoring.

---

## 1. System Topology (Three Clients + Bare-Metal Factory + Thin Cloud Gateway)

```mermaid
flowchart TD
  subgraph Surfaces["Three Client Surfaces (Unified Protocol)"]
    Desktop["apps/desktop (Tauri 2)<br/>Split-Pane Cockpit · Local & Remote Host"]
    Web["apps/web (TanStack Start)<br/>Browser Console · Team & Remote Review"]
    Mobile["apps/mobile (Expo RN)<br/>Live CLI/Desktop Monitor · Diff · Approvals"]
    CLI["crates/cli (kipivo)<br/>Human & Bot Self-Orchestration CLI"]
  end

  subgraph CloudEdge["Cloud Server (Thin Public Edge & Optional Sandbox)"]
    Gateway["HTTPS Ingress & Stateless E2EE Relay<br/>(X25519 Pairing · Outbound WSS Splice)"]
    Push["Push & Webhook Notifier<br/>(APNs / FCM / Feishu / Telegram / Bark)"]
    Sandbox["Optional Cloud Sandbox<br/>(Isolated Open-Source / Cloud Bot Testing)"]
  end

  subgraph Hosts["Execution Hosts (64-Core 128GB Bare-Metal + Dev Laptops)"]
    Factory["64-Core Bare-Metal Factory<br/>apps/api + PG + Redis + High-Concurrency kipivod (1..=64 slots)"]
    Laptop["Local Dev Machine<br/>kipivod + Local Repos + Persistent PTY"]
    Watchdog["Immutable Watchdog<br/>Canary Health Check + Last-Known-Good Rollback"]
  end

  Desktop <-->|"1. LAN / Tailscale Direct WSS<br/>2. Cloud E2EE Relay Fallback"| Laptop
  Mobile <-->|"1. LAN / Tailscale Direct WSS<br/>2. Cloud E2EE Relay Fallback"| Factory
  Mobile <-->|"1. LAN / Tailscale Direct WSS<br/>2. Cloud E2EE Relay Fallback"| Laptop
  Web <--> Gateway
  Gateway <-->|"WireGuard / Tailscale / Outbound WSS"| Factory
  Factory --> Watchdog
  Factory --> Push
  Factory -.->|"Optional Remote Test"| Sandbox
  CLI <--> Factory
  CLI <--> Laptop
```

### Connectivity Modes (Desktop ↔ Mobile ↔ CLI ↔ Bare-Metal)

Inspired by Orca's transport priority, any client (`apps/mobile`, `apps/desktop`, `apps/web`) connects to a host (`Laptop` or `64-Core Factory`) via three ordered channels:

1. **Direct LAN WebSocket**: Same Wi-Fi/subnet → zero-hop WSS RPC.
2. **Tailscale / WireGuard Mesh**: Direct private IP (`100.x.y.z`) → P2P encrypted, zero cloud dependency.
3. **Stateless E2EE Cloud Relay**: Both host and mobile open outbound `WSS` to the cloud server; paired via **QR code + X25519 key exchange** so the relay only splices ciphertext frames and never sees source code, terminal streams, or diffs.

---

## 2. Core Feature Architecture (5 Pillars)

### Pillar 1: Multi-Worktree Split-Pane Cockpit (`apps/desktop` & `apps/web`)

- **Unified Host & Repo Tree**: Single sidebar showing `Local Repos`, `64-Core Factory Repos`, and `Cloud Sandboxes` with live per-worktree badges (`running`, `needs_approval`, `awaiting_review`, `+files`).
- **Recursive Split-Pane Layout**: Keep active Agent Chat / PTY Terminal on one pane and docked live Diff Review + Check Logs on the adjacent pane without unmounting sessions when dragging or splitting tabs.
- **Deterministic Worktree Bootstrap**: Read `[worktree.setup]` from `base_sha` `.kipivo.toml` to copy ignored env templates, install dependencies, and assign conflict-free dev ports per worktree.

### Pillar 2: Provider-Agnostic API Runtime + High-Concurrency Execution (`packages/agent-runtime` & `crates/runner`)

- **Pure Multi-Provider API Brain (`packages/agent-runtime`)**: Runs directly against model APIs (Codex API, Anthropic, Gemini, OpenRouter, local vLLM/Ollama) with **zero dependency on vendor CLIs**. Any provider can be swapped per task, per stage (for example, unlimited Codex API for implementation and another model for review), or mid-session.
- **High-Concurrency Execution Pool (`crates/runner`)**: `kipivod` acts as the vendor-neutral hands—advertising configurable `--max-concurrency 1..=64` (`KIPIVO_MAX_CONCURRENCY`) to execute parallel worktrees, tools, compilation, and tests on a 64-core / 128GB host.
- **Persistent Shell / PTY Inspection**: Manage live dev servers, test shells, and build streams via `portable-pty` + in-memory headless VT buffer so Desktop reloads and Mobile reconnects immediately receive the current terminal snapshot.
- **Provider Pool & Fallback Routing**: Configure multiple API credentials/providers with automatic failover and dedicated high-throughput pools (such as unlimited Codex API) for background parallel worktrees.

### Pillar 3: Mobile Second-Screen Companion (`apps/mobile`)

- **Unified Visibility for Desktop, CLI & Factory**: Whether a task started in Desktop, via `kipivo run` in terminal, or autonomously on the 64-core factory, Mobile receives real-time progress, stage timings, raw/redacted logs, and parsed unified diffs.
- **One-Tap Control**: Approve/reject sensitive actions, steer/queue running agents, switch merge strategies (`ff`, `squash`, `rebase`, `keep_branch`), or trigger checkpoint/Watchdog rollback directly from the phone.
- **Fast Pairing**: Scan QR code generated by Desktop or `kipivo pair --mobile` to bind via LAN, Tailscale, or Cloud Relay.

### Pillar 4: Proactive Harness (`Goal` + `Decision Model` + 3-Layer Conflict-Aware Memory)

Absorbing `hi-harness`'s proactive orchestration model natively on top of Kipivo's provider-agnostic `packages/agent-runtime`:

- **Long-Running `Goal` Tracks**: Autonomous work is organized into persistent `Goal`s—each owning its own conversation thread, sub-tasks, hard constraints, and cross-run progress so multiple goals advance independently across days or weeks without losing state.
- **Pre-Execution `Decision Model` (Attention & Action Gate)**: Every incoming signal (runtime error, CI failure, webhook/channel event, or nightly reflection) passes through a configurable lightweight decision model first, returning one of four verdicts:
  - `act` — dispatch a run or Best-of-N evolution race;
  - `wait` — keep observing until more evidence arrives;
  - `log` — record silently in the timeline without waking heavy models or interrupting the user;
  - `ask_human` — surface a quiet notification to Desktop/Mobile only when human judgment is genuinely required.
- **3-Layer Conflict-Aware Memory**:
  1. **Raw Transcripts** (immutable JSONL run/conversation logs on disk);
  2. **Goal State** (living constraints, open blockers, and current milestone progress per Goal);
  3. **Long-Term Memory (`MEMORY.md` ≤ 200 lines / 20 KB + `memory/<topic>.md`)** — extracted asynchronously via Two-Phase Consolidation (Phase 1 secret-stripped extraction → Phase 2 deduplication & consolidation), explicitly **flagging conflicts** (`[CONFLICT]`) whenever new findings contradict existing rules or facts instead of silently overwriting them.
- **Immutable Constitution (`SOUL.md` & `AGENTS.md`) + Transparent Client-Side Compaction**: Human-owned rules are always re-injected fresh on startup and after every plain-text `<compaction_summary>`, enabling seamless mid-session model/provider switching.
- **CLI-First Self-Orchestration**: Agents use `kipivo` CLI (`kipivo run`, `kipivo runs`, `kipivo diff`, `kipivo approvals`, `kipivo evolve`) and `SKILLS/` to spawn child worktrees and coordinate sub-tasks.

### Pillar 5: Capability Cells & Unlimited-Codex Self-Evolution Engine

This is where Kipivo extends beyond Orca into a **self-developing, self-healing system**:

#### A. Autonomy Tiers & Kernel Protection

| Tier                      | Editable Paths                                                                                                                                                                                  | Verification & Merge Policy                                                                                      |
| :------------------------ | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------- |
| **L1 — Auto-Safe**        | `MEMORY.md`, `EVOLUTION_LOG.md`, `SKILLS/`, additive unit tests (`*.test.*`)                                                                                                                    | Auto-applied after passing `base_sha` checks.                                                                    |
| **L2 — Capability Cells** | Self-contained `capabilities/<name>/` (`manifest.json`, implementation, unit tests, optional UI card; zero cross-cell imports)                                                                  | Auto-staged on evolution branch + Canary verified; human notified with diff & score for one-tap merge or revert. |
| **L3 — Immutable Kernel** | `SOUL.md`, `.kipivo.toml`, `AGENTS.md`, `ARCHITECTURE.md`, `.oxlintrc.json`, `scripts/check-policy.ts`, `crates/runner/`, `packages/db/src/schema/`, `apps/api/src/auth/`, `.github/workflows/` | **Strict human approval required**; never auto-merged.                                                           |

#### B. Closed-Loop Self-Evolution Pipeline (`kipivo evolve`)

```mermaid
flowchart LR
  Trigger["1. Evolution Trigger<br/>Error Queue · User Request · Nightly Reflection"] --> Race["2. Best-of-N Worktree Race<br/>N Parallel Codex Runs on 64-Core Host"]
  Race --> Gate["3. Immutable base_sha Gate<br/>bun run check + Cell Unit Tests + Kernel Guard"]
  Gate -->|"All Failed"| FailLog["Record Failure in EVOLUTION_LOG.md<br/>(Prevent Retry Loops)"]
  Gate -->|"1+ Passed"| Rank["4. Deterministic Ranking<br/>Pass Rate → 0 Warnings → Minimal Diff → Tier Check"]
  Rank --> Canary["5. Watchdog Canary Boot<br/>Start Candidate + Probe /healthz & Smoke"]
  Canary -->|"Crash / Timeout"| Rollback["Auto-Rollback to Last-Known-Good SHA<br/>Feed Stack Trace Back to Error Queue"]
  Canary -->|"Healthy"| Deliver["6. Deliver by Tier<br/>L1 Auto · L2 Stage+Notify · L3 Human Diff Approval"]
```

- **Best-of-N Parallel Racing**: On the 64-core bare-metal host, spawn `N` (default `3`) isolated worktrees for a single proposal, run Codex with distinct strategies/seeds, validate each against `base_sha` `.kipivo.toml`, and deterministically pick the cleanest passing diff.
- **Watchdog Auto-Rollback**: An out-of-band Rust Watchdog supervises candidate startups and immediately reverts to the Last-Known-Good (LKG) Git commit if health or smoke probes fail within the boot window.
- **Anti-Entropy Scavenger Bot**: Scheduled low-frequency Codex task that detects dead code (`knip`), bloated files (>400 lines), and redundant abstractions, opening clean reduction PRs to prevent architectural drift.

---

## 3. Phased Implementation Roadmap

| Phase                                                     | Scope                                                      | Key Deliverables                                                                                                                                                                                              |
| :-------------------------------------------------------- | :--------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Phase 1: Factory Kernel & Evolution Core**              | `crates/runner`, `crates/cli`, `infra/{factory,gateway}`   | `--max-concurrency 1..=64`, Kernel Path Guard (`L1`/`L2`/`L3`), Watchdog Canary + LKG Rollback, `kipivo evolve` Best-of-N planner & scorer, 64-core factory Compose + thin cloud gateway Caddy/tunnel config. |
| **Phase 2: Orca-Style E2EE Relay & Pairing**              | `crates/runner`, `apps/api`, `apps/desktop`, `apps/mobile` | `kipivo pair --mobile` QR pairing, X25519 E2EE transport, LAN → Tailscale → Cloud Relay fallback, unified Mobile live view for Desktop/CLI/Factory runs.                                                      |
| **Phase 3: Split-Pane Cockpit & Persistent PTY**          | `packages/workbench`, `packages/terminal`, `crates/runner` | Recursive split-pane workbench, docked Diff/Checks, `portable-pty` + headless VT snapshots, Chat ↔ Terminal switching, multi-account auto-rotation.                                                           |
| **Phase 4: Autonomous Nightly Factory & Capability Host** | `capabilities/`, `apps/api`, `crates/runner`               | Dynamic Capability Cell loader, error-queue ingestion, nightly Best-of-N Codex self-evolution scheduler, and Anti-Entropy Scavenger Bot.                                                                      |

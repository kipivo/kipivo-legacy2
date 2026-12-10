# Bare-Metal 64-Core / 128GB Execution Factory (`infra/factory`)

Runs Kipivo's control plane, PostgreSQL (tuned for 128GB RAM), Redis, Web console, and a high-concurrency `kipivod` runner (`--max-concurrency 16`, up to `64`) directly on your bare-metal physical machine.

## Quick Start

1. Copy `.env.example` or export required secrets (`POSTGRES_PASSWORD`, `BETTER_AUTH_SECRET`, `KIPIVO_ENCRYPTION_KEY`, `KIPIVO_PUBLIC_URL`, and `FACTORY_BIND_IP` set to your Tailscale/WireGuard IP, e.g. `100.x.y.z`).
2. Start the factory stack:
   ```bash
   docker compose -f infra/factory/docker-compose.yml up -d --wait
   ```
3. Run database migrations:
   ```bash
   bun run db:migrate
   ```
4. Enroll and launch `kipivod` with high-concurrency slots (or install `infra/factory/kipivod.service`):
   ```bash
   kipivo login --name "bare-metal-64c"
   kipivo daemon --max-concurrency 16 --label bare-metal --label 64core
   ```
5. Verify canary deployments with Watchdog rollback:
   ```bash
   kipivo evolve watchdog --lkg <last-known-good-sha> --candidate <candidate-sha> --health-url http://127.0.0.1:3000/healthz
   ```

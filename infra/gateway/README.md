# Thin Cloud Gateway (`infra/gateway`)

Your public cloud server acts as a stateless, zero-database HTTPS ingress in front of the 64-core bare-metal factory over a private WireGuard or Tailscale mesh.

## Setup

1. Connect both your bare-metal host and this cloud server to the same WireGuard or Tailscale private network.
2. On the bare-metal host, set `FACTORY_BIND_IP` to its tunnel IP (e.g. `100.64.0.10`) so ports `3000` and `3001` are reachable only over the private mesh.
3. On the cloud server, run Caddy with `infra/gateway/Caddyfile`:
   ```bash
   KIPIVO_DOMAIN=kipivo.example.com FACTORY_TUNNEL_HOST=100.64.0.10 caddy run --config infra/gateway/Caddyfile
   ```

Desktop, Mobile, and Web clients connect over HTTPS/WSS to `https://kipivo.example.com` while all source code, Git worktrees, databases, and parallel Codex executions stay on your 64-core physical machine.

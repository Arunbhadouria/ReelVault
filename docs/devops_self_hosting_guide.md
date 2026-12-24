# ReelVault Self-Hosted DevOps Guide (Docker + Linux VPS + Caddy HTTPS)

This guide walks through taking full ownership of hosting ReelVault using Docker Compose, Caddy (automatic Let's Encrypt HTTPS), Ubuntu firewall hardening, PostgreSQL backups, and EAS APK release.

---

## 1. Architecture Overview (5 Containers, 1 Private Network)

When running `backend/docker-compose.prod.yml`, only **Caddy** touches the public internet (`80` / `443`). PostgreSQL, Redis, and the Node API stay isolated on the private `reelvault_net` bridge network:

```text
Internet (HTTPS :443)
   │
   ▼
[ caddy ]  ──► auto Let's Encrypt TLS + reverse proxy
   │
   ▼
[ api ]    ──► Express REST API + BullMQ hourly Rediscovery worker (non-root node user)
   ├──► [ postgres ] (Postgres 18, private volume)
   └──► [ redis ]    (Redis 8 AOF persistence + password auth, private volume)
[ migrate ] ──► runs `npx prisma migrate deploy` and exits before `api` starts
```

---

## 2. Step A — Test the Production Stack Locally First

Before renting a server, test building and running the production containers on your Windows laptop:

```powershell
cd e:\reel_vault\backend
copy .env.prod.example .env.prod
# Edit .env.prod and put any test passwords + a 32-char JWT_SECRET (keep API_DOMAIN=:80)

docker compose --env-file .env.prod -f docker-compose.prod.yml build
docker compose --env-file .env.prod -f docker-compose.prod.yml up -d
docker compose --env-file .env.prod -f docker-compose.prod.yml ps
```

*(Make sure your dev `docker-compose.yml` isn't holding port 80; Postgres/Redis in `docker-compose.prod.yml` don't bind host ports 5432/6379 so they won't clash!)*

Test the health endpoint through Caddy:
```powershell
curl http://localhost/health
# Expect: {"status":"ok","service":"reelvault-api"}
```

When done testing locally:
```powershell
docker compose --env-file .env.prod -f docker-compose.prod.yml down
```

---

## 3. Step B — Provision & Harden Your Ubuntu Linux VPS

Pick any Ubuntu 24.04 / 22.04 VPS (DigitalOcean via GitHub Student Pack, Azure for Students, AWS EC2 Free Tier, Oracle Always Free, or Hetzner).

SSH in as root the first time, then run:

```bash
# 1. Update packages
apt update && apt upgrade -y

# 2. Install Docker + Docker Compose plugin
curl -fsSL https://get.docker.com | sh

# 3. Create a non-root deploy user with Docker access
adduser deploy
usermod -aG sudo,docker deploy
mkdir -p /home/deploy/.ssh
cp ~/.ssh/authorized_keys /home/deploy/.ssh/
chown -R deploy:deploy /home/deploy/.ssh
chmod 700 /home/deploy/.ssh && chmod 600 /home/deploy/.ssh/authorized_keys

# 4. Enable firewall (ONLY allow SSH, HTTP, HTTPS)
ufw allow OpenSSH
ufw allow 80/tcp
ufw allow 443/tcp
ufw allow 443/udp
ufw enable
ufw status
```

*(Then reconnect as `ssh deploy@YOUR_SERVER_IP` and verify Docker runs without sudo.)*

---

## 4. Step C — Point a Free Domain & Go Live with Automatic HTTPS

Caddy issues a free trusted HTTPS certificate automatically as soon as a domain name points to your VPS IP:

1. **Free domain options:**
   - **DuckDNS** (`https://www.duckdns.org` — create e.g. `reelvault-api.duckdns.org` pointing to `YOUR_SERVER_IP`), OR
   - **sslip.io** (`YOUR-IP-WITH-DASHES.sslip.io`, e.g., `203-0-113-10.sslip.io` — zero signup needed!), OR any custom domain `A` record.
2. **Clone and configure on the VPS:**
   ```bash
   git clone <your-repo-url> ~/reel_vault
   cd ~/reel_vault/backend
   cp .env.prod.example .env.prod
   ```
3. **Generate real secrets** and edit `.env.prod`:
   ```bash
   openssl rand -hex 32   # run 3 times: POSTGRES_PASSWORD, REDIS_PASSWORD, JWT_SECRET
   nano .env.prod
   ```
   Set:
   - `API_DOMAIN=reelvault-api.duckdns.org` (NO `https://` prefix, just the domain!)
   - `EXPO_PUSH_DRY_RUN=false`
4. **Launch everything:**
   ```bash
   docker compose --env-file .env.prod -f docker-compose.prod.yml up -d --build
   docker compose --env-file .env.prod -f docker-compose.prod.yml logs -f caddy api
   ```
5. Verify live HTTPS from anywhere:
   ```bash
   curl https://reelvault-api.duckdns.org/health
   ```

---

## 5. Step D — Connect Mobile `.apk` & Add Automated DB Backups

1. Update EAS env and build the `.apk` (from your laptop inside `e:\reel_vault\mobile`):
   ```powershell
   npx eas-cli env:create --environment preview --name EXPO_PUBLIC_API_URL --value "https://reelvault-api.duckdns.org/api/v1" --visibility plaintext --force
   npx eas-cli build --platform android --profile preview
   ```
2. **Nightly Postgres backup cron on the VPS (`crontab -e`):**
   ```bash
   mkdir -p ~/backups
   0 3 * * * docker exec reelvault-prod-postgres pg_dump -U reelvault reelvault | gzip > ~/backups/reelvault_$(date +\%F).sql.gz
   ```
3. **Zero-fuss updates whenever you push new backend code:**
   ```bash
   cd ~/reel_vault && git pull
   cd backend
   docker compose --env-file .env.prod -f docker-compose.prod.yml up -d --build
   ```

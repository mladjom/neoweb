# neoweb

Personal web platform — starts as a blog, intended to grow into a
fuller site (project write-ups, eventually possibly community/passive-income
features). Built by Mladjo (Novi Pazar, Serbia / Malmö, Sweden), whose
background is 26 years of web dev (PHP, Laravel, React, Next.js) plus
AVR/embedded electronics. Neoweb is one of several "neo" projects
(alongside neolab, neonodes, and others) under NeoTec. This project is the
electronics-and-firmware content going online, written in his own voice —
switching-regulator content especially, since most public tutorials on
adjustable bench supplies are linear (LM317/LM723), not switching.

## Stack

- **Frontend/backend:** Next.js (App Router, TypeScript), standalone output
- **Database:** PostgreSQL 17
- **Reverse proxy:** Nginx
- **Orchestration:** Docker Compose
- **Host:** neo1 (Ubuntu 24, i5-14400F, RTX 3060, 16GB DDR5) — home
  infrastructure, reverse-SSH tunneled to a server
  via autossh, DuckDNS for dynamic DNS

## Project layout

```
neoweb/
├── Dockerfile              # multi-stage: deps → builder → runner
├── .dockerignore
├── compose.yaml            # nginx + app + postgres services
├── .env / .env.example     # POSTGRES_USER/PASSWORD/DB, DATABASE_URL
├── nginx/conf.d/           # reverse proxy config
├── docs/DOCKER.md          # command reference, learning notes
├── app/                    # Next.js App Router source
└── (TLS/certbot: not yet added — deferred until a real domain is live)
```

## Key decisions / conventions

- **Dockerfile requires `next.config.ts` to set `output: 'standalone'`** —
  the runner stage copies `.next/standalone`; without this flag that
  directory doesn't exist and the build fails at that COPY step.
- **Postgres has no host-exposed port** by default — only reachable from
  `app`/`nginx` over the internal Compose network (services resolve by name:
  `postgres:5432`, `app:3000`). Add a temporary `ports:` mapping only for
  local `psql` debugging, remove it after.
- **`.env` is gitignored, `.env.example` is committed** — never put real
  credentials in the example file or in compose.yaml directly.
- **TLS/certbot deferred intentionally** — no point setting up Let's
  Encrypt until this is actually reachable at a real domain. When that
  happens: HTTP-01 challenge via webroot, certbot as its own Compose
  service, Nginx needs a `/.well-known/acme-challenge/` location serving
  plain HTTP before the cert exists (bootstrap order matters — see
  docs/DOCKER.md).
- **Dev loop:** for day-to-day coding, run `npm run dev` locally rather
  than rebuilding the Docker image each time. `docker compose up --build`
  is for testing the actual production build/deploy path.

## Commands

```bash
docker compose up -d --build     # build + run full stack
docker compose logs -f app        # tail app logs
docker compose down               # stop and remove containers
docker compose exec nginx nginx -t   # validate nginx config
```

## Content plan (in progress)

First planned post: the LT1074CT1 CV/CC bench supply build — full debug
narrative (reverse-power scare, clamp-diode polarity on the current-limit
summing node, ground-bypass issue with the DSN-VC288 meter wiring). This is
the flagship "switching regulator, not another LM317 tutorial" piece.

## Notes for Claude / Claude Code

- Don't assume standard create-next-app defaults for the current-limit or
  power-electronics content — verify specifics against the actual project
  history/schematics before writing technical claims into blog content.
- Ask before modifying compose.yaml, Dockerfile, or nginx config in ways
  that change the deployed topology — these were deliberately reasoned
  through, not defaults.
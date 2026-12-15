---
sidebar_position: 5
id: docker-deployment
title: Docker deployment guide
description: Run MySQL and nginx with Docker Compose and connect them to the ReactPress API and visitor site on the host.
keywords: [reactpress, docker, deployment, container, compose]
---

# Docker deployment guide

## Docker architecture

`docker-compose.prod.yml` runs MySQL 5.7 (`db`) and `nginx`. The default nginx template listens on port 80 and forwards requests to the visitor site (3001) and API (3002) on the host via `host.docker.internal`.

## Directory layout

```
reactpress/
├── cli/templates/nginx.prod.conf
├── docker-compose.prod.yml
├── themes/hello-world/
├── web/dist/
└── nginx.conf
```

## Quick start

### 1. Prepare the checkout

Use Node.js 20 or later, pnpm 9 and Docker with Compose v2. Start by cloning the repository.

```bash
git clone https://github.com/reactpressjs/reactpress.git
cd reactpress
pnpm install --frozen-lockfile
pnpm run build:cli
cp -n cli/templates/nginx.prod.conf nginx.conf
```

Compose mounts the root `nginx.conf` and the build output in `web/dist`. The copy command preserves an existing configuration. If you use custom host ports, update the upstream addresses in `nginx.conf`.

### 2. Configure MySQL and the site URLs

Create `.env` in the project root. Replace both password placeholders before the first start. If you copied `.env.example`, replace its SQLite settings with these MySQL settings.

```env
DB_TYPE=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
MYSQL_ROOT_PASSWORD=replace-with-a-root-password
DB_USER=reactpress
DB_PASSWD=replace-with-a-different-password
DB_DATABASE=reactpress
NGINX_PORT=80
CLIENT_SITE_URL=http://localhost
SERVER_SITE_URL=http://localhost
```

### 3. Connect the host API to MySQL

Only containers on the Compose network can resolve `db`. The production file leaves MySQL unpublished, so setting `DB_HOST` alone is insufficient.

In your local `docker-compose.prod.yml`, add `ports` under `db` and **replace** the entire `nginx.ports` list as shown. Keep the other service settings. This binds MySQL to loopback and frees ports 3000–3002 for host processes.

```yaml
services:
  db:
    ports:
      - '127.0.0.1:${DB_PORT:-3306}:3306'
  nginx:
    ports:
      - '${NGINX_PORT:-80}:80'
```

### 4. Build and start the services

Build the host applications, then start the two containers. Wait for MySQL to report that it is ready for connections.

```bash
pnpm run build
docker compose -f docker-compose.prod.yml up -d
docker compose -f docker-compose.prod.yml ps
docker compose -f docker-compose.prod.yml logs db
```

Start the API and the default visitor theme in separate terminals from the project root.

```bash
NODE_ENV=production node server/dist/main.js
```

```bash
NODE_ENV=production node themes/hello-world/server.js
```

Open `http://localhost`. If port 80 is busy, set `NGINX_PORT=8080` and both site URLs to `http://localhost:8080` before building and starting the services.

## Configuration

### Environment variables

| Variable            | Example          | Purpose                            |
| ------------------- | ---------------- | ---------------------------------- |
| DB_TYPE             | mysql            | Database driver                    |
| DB_HOST             | 127.0.0.1        | MySQL address for the host API     |
| DB_PORT             | 3306             | Host port for the loopback mapping |
| MYSQL_ROOT_PASSWORD | Set your own     | MySQL root password                |
| DB_USER             | reactpress       | API database user                  |
| DB_PASSWD           | Set your own     | Password for DB_USER               |
| DB_DATABASE         | reactpress       | Database name                      |
| NGINX_PORT          | 80               | Public HTTP port                   |
| CLIENT_SITE_URL     | http://localhost | Visitor site URL                   |
| SERVER_SITE_URL     | http://localhost | Public API origin                  |

### Production ports before local changes

| Service | Host port                 | Container port |
| ------- | ------------------------- | -------------- |
| nginx   | `NGINX_PORT` (default 80) | 80             |
| MySQL   | Unpublished               | 3306           |

## Development with Docker

The development file publishes MySQL on `DB_PORT` on all interfaces by default. For local access only, use the same loopback mapping as above. The two files share container names and the database volume. Stop the production stack before starting just the development database. Run the applications on the host.

```bash
docker compose -f docker-compose.prod.yml down
docker compose -f docker-compose.dev.yml up -d db
docker compose -f docker-compose.dev.yml ps
docker compose -f docker-compose.dev.yml logs db
```

The development health check assumes the default root password. If you changed it, update the check to use the configured password.

Stop the development database before switching back.

```bash
docker compose -f docker-compose.dev.yml down
```

## Common operations

```bash
docker compose -f docker-compose.prod.yml logs -f nginx
docker compose -f docker-compose.prod.yml exec db mysql -u reactpress -p reactpress
docker compose -f docker-compose.prod.yml restart nginx
```

Use `mysqldump` in the `db` container to back up the database and the `mysql` client to restore it. Keep backups outside the container. To stop the stack and retain the database volume, run `docker compose -f docker-compose.prod.yml down`.

## Troubleshooting

- **Connection refused** — Check `docker compose -f docker-compose.prod.yml port db 3306`. For the local example, expect `127.0.0.1:3306`. If that port is busy, change `DB_PORT`, rerun `up -d` and restart the API.
- **Access denied** — MySQL uses the initialization credentials only on an empty data volume. For an existing volume, use the credentials already configured in MySQL.
- **502 Bad Gateway** — Check that both host processes are running and reachable from nginx on the ports in `nginx.conf`.
- **Permission errors** — Check that nginx can read both `nginx.conf` and `web/dist`.

## Security

- Change default database passwords in production.
- Avoid exposing unnecessary ports.
- Keep base images and dependencies updated.

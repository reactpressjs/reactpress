---
sidebar_position: 5
id: docker-deployment
title: Docker 部署指南
description: 使用 Docker Compose 运行 MySQL 和 nginx，并连接宿主机上的 ReactPress API 和访客站。
keywords: [reactpress, docker, deployment, container, compose]
---

# Docker 部署指南

## 🐳 Docker 架构

`docker-compose.prod.yml` 运行 MySQL 5.7（`db`）和 `nginx`。默认的 nginx 模板只监听 80 端口，通过 `host.docker.internal` 将请求转发到宿主机上的访客站（3001）和 API（3002）。

## 📁 目录结构

```
reactpress/
├── cli/templates/nginx.prod.conf
├── docker-compose.prod.yml
├── themes/hello-world/
├── web/dist/
└── nginx.conf
```

## 🚀 快速开始

### 1. 准备项目

请安装 Node.js 20 或更高版本、pnpm 9 和带有 Compose v2 的 Docker。以下示例从克隆仓库开始：

```bash
git clone https://github.com/reactpressjs/reactpress.git
cd reactpress
pnpm install --frozen-lockfile
pnpm run build:cli
cp -n cli/templates/nginx.prod.conf nginx.conf
```

Compose 会挂载根目录的 `nginx.conf` 和构建产物 `web/dist`。复制命令会保留已有配置。如果更改了宿主机上的应用端口，请同步更新 `nginx.conf` 中的上游地址。

### 2. 配置 MySQL 和站点地址

在项目根目录创建 `.env`，首次启动前请替换两个示例密码。如果使用了 `.env.example`，请将其中的 SQLite 配置替换为以下 MySQL 配置。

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

### 3. 让宿主机上的 API 连接 MySQL

`db` 只能在 Compose 网络内解析。生产配置默认不发布 MySQL 端口，因此只设置 `DB_HOST` 仍然无法连接。

在本地 `docker-compose.prod.yml` 的 `db` 下添加 `ports`，并按下例**替换整个** `nginx.ports` 列表，保留其他配置。这样 MySQL 只绑定到宿主机的回环地址，3000–3002 端口留给宿主机进程使用。

```yaml
services:
  db:
    ports:
      - '127.0.0.1:${DB_PORT:-3306}:3306'
  nginx:
    ports:
      - '${NGINX_PORT:-80}:80'
```

### 4. 构建并启动服务

构建宿主机应用后，启动两个容器。等 MySQL 日志提示可以接受连接后再启动 API。

```bash
pnpm run build
docker compose -f docker-compose.prod.yml up -d
docker compose -f docker-compose.prod.yml ps
docker compose -f docker-compose.prod.yml logs db
```

在项目根目录打开两个终端，分别启动 API 和默认访客主题：

```bash
NODE_ENV=production node server/dist/main.js
```

```bash
NODE_ENV=production node themes/hello-world/server.js
```

访问 `http://localhost`。如果 80 端口已被占用，请在构建和启动服务前设置 `NGINX_PORT=8080`，并将两个站点地址改为 `http://localhost:8080`。

## ⚙️ 配置说明

### 环境变量

| 变量名              | 示例值           | 说明                             |
| ------------------- | ---------------- | -------------------------------- |
| DB_TYPE             | mysql            | 数据库驱动                       |
| DB_HOST             | 127.0.0.1        | 宿主机上的 API 连接 MySQL 的地址 |
| DB_PORT             | 3306             | 回环地址映射的宿主机端口         |
| MYSQL_ROOT_PASSWORD | 自行设置         | MySQL root 密码                  |
| DB_USER             | reactpress       | API 使用的数据库用户             |
| DB_PASSWD           | 自行设置         | DB_USER 的密码                   |
| DB_DATABASE         | reactpress       | 数据库名称                       |
| NGINX_PORT          | 80               | 对外提供 HTTP 服务的端口         |
| CLIENT_SITE_URL     | http://localhost | 访客站地址                       |
| SERVER_SITE_URL     | http://localhost | API 对外地址                     |

### 本地修改前的生产端口映射

| 服务  | 宿主机端口              | 容器端口 |
| ----- | ----------------------- | -------- |
| nginx | `NGINX_PORT`（默认 80） | 80       |
| MySQL | 未发布                  | 3306     |

## 🛠️ 开发环境

开发配置默认在宿主机的所有网络接口上发布 MySQL 的 `DB_PORT` 端口。如果只需本机访问，请使用上面的回环地址映射。两个配置共用容器名和数据库卷，请先停止生产环境，再单独启动开发环境的数据库。应用仍在宿主机上运行。

```bash
docker compose -f docker-compose.prod.yml down
docker compose -f docker-compose.dev.yml up -d db
docker compose -f docker-compose.dev.yml ps
docker compose -f docker-compose.dev.yml logs db
```

开发环境的健康检查使用默认的 root 密码。如果更改了密码，请同步更新健康检查。

切回生产环境前，先停止开发数据库。

```bash
docker compose -f docker-compose.dev.yml down
```

## 🔧 常用操作

```bash
docker compose -f docker-compose.prod.yml logs -f nginx
docker compose -f docker-compose.prod.yml exec db mysql -u reactpress -p reactpress
docker compose -f docker-compose.prod.yml restart nginx
```

备份数据库时，在 `db` 容器中使用 `mysqldump` 导出数据，将备份保存在容器外。恢复时使用 `mysql` 客户端导入备份。运行 `docker compose -f docker-compose.prod.yml down` 可以停止服务并保留数据库卷。

## 🚨 故障排除

- **连接被拒绝**：运行 `docker compose -f docker-compose.prod.yml port db 3306`，本地示例应返回 `127.0.0.1:3306`。如果端口被占用，请修改 `DB_PORT`，重新执行 `up -d` 并重启 API。
- **身份验证失败**：MySQL 仅在数据卷为空时使用初始化凭据。如果已有数据，请使用数据库中已配置的用户名和密码。
- **502 Bad Gateway**：确认宿主机上的两个进程已启动，并且 nginx 能通过 `nginx.conf` 中配置的端口访问它们。
- **权限问题**：确认 nginx 有权限读取 `nginx.conf` 和 `web/dist`。

## 🔒 安全建议

1. **修改默认密码**：在生产环境中，务必修改默认的数据库密码
2. **网络隔离**：使用 Docker 网络隔离，避免不必要的端口暴露
3. **定期更新**：定期更新基础镜像和依赖包
4. **最小权限原则**：使用非 root 用户运行应用

---
sidebar_position: 2
title: CLI 命令参考
description: ReactPress CLI 完整命令参考 — init、doctor、logs、stop 及 Monorepo pnpm 脚本对照表。
keywords: [reactpress, cli, commands, init, doctor, logs, pnpm]
---

# CLI 命令参考

ReactPress 有两套命令界面：**全局 CLI**（终端用户）与 **Monorepo pnpm 脚本**（贡献者）。

## 全局 CLI（@reactpressjs/reactpress）

5.0 面向终端用户精简为以下命令；`dev`、`theme`、`plugin` 等旧命令已移除，请使用 Admin 或 Monorepo 脚本。

### `reactpress init [directory]`

初始化站点并**自动启动**全栈服务。

| 选项          | 说明                           |
| ------------- | ------------------------------ |
| `-f, --force` | 强制重新初始化（清除本地数据） |

```bash
mkdir my-site && cd my-site
reactpress init
```

### `reactpress doctor [directory]`

诊断 Node 版本、端口占用、数据库连接、进程状态。

| 选项          | 说明                   |
| ------------- | ---------------------- |
| `--show-logs` | 诊断失败时附加最近日志 |

子命令 `reactpress doctor check` 为默认行为。

### `reactpress logs [directory]`

查看 API 结构化日志。

| 选项               | 说明                     |
| ------------------ | ------------------------ |
| `-f, --follow`     | 持续跟踪                 |
| `--tail <n>`       | 显示最近 n 行（默认 50） |
| `--source <name>`  | 按来源过滤               |
| `--grep <pattern>` | 正则过滤                 |
| `--list`           | 列出可用日志源           |

别名：`reactpress doctor logs`。

### `reactpress stop [directory]`

停止当前项目的 API 与主题进程。

### `reactpress content`

通过运行中的 ReactPress API 创建密钥、发布文章或上传媒体。以下示例使用占位 API 地址 `https://cms.example/api`。请替换为站点的 API 基础地址（包含 API 前缀）。也可以在当前环境中设置 `REACTPRESS_API_URL` 代替 `--api-url`。

#### `reactpress content key`

使用管理员账号创建 API 密钥。必须传入 `--create`。`--name <name>` 默认为 `agent`，`--scopes <scopes>` 默认为 `read,write`。管理员凭据可通过 `REACTPRESS_ADMIN_USER` 和 `REACTPRESS_ADMIN_PASSWORD` 环境变量或 `--username` 和 `--password` 传入。

```bash
reactpress content key --create --save --api-url https://cms.example/api
```

命令会显示新密钥。`--save` 将密钥和 API 地址写入当前项目的 `.env`。请妥善保管密钥和 `.env`。如果目标 API 地址与项目默认地址不同，后续命令仍需通过 `--api-url` 或 `REACTPRESS_API_URL` 环境变量指定地址。

文章和媒体命令可使用有 `write` 权限的 API 密钥，通过 `--api-key <key>`、`REACTPRESS_API_KEY` 环境变量或当前项目的 `.env` 提供。也可以通过 `REACTPRESS_TOKEN` 环境变量提供管理员令牌。

#### `reactpress content article create`

通过 `--file <path>` 指定本地 Markdown 文件。文件的 front matter 必须包含 `title`，并且正文不能为空。默认创建草稿并返回文章 ID；加上 `--publish` 可立即发布。

```bash
reactpress content article create --file ./example-post.md --api-url https://cms.example/api
```

#### `reactpress content article publish`

通过 `--id <id>` 发布已有文章。将示例中的 `example-article-id` 替换为创建时返回的文章 ID。

```bash
reactpress content article publish --id example-article-id --api-url https://cms.example/api
```

#### `reactpress content media`

上传本地媒体文件。必须传入 `--upload` 和 `--file <path>`。

```bash
reactpress content media --upload --file ./example-image.png --api-url https://cms.example/api
```

### 帮助与版本

```bash
reactpress           # 显示 banner + 帮助
reactpress --help
reactpress --version
```

## Monorepo 脚本（仓库根目录）

贡献者与需要完整生命周期管理的部署场景：

| 脚本                      | 说明                            |
| ------------------------- | ------------------------------- |
| `pnpm dev`                | 全栈开发（API + Admin + Theme） |
| `pnpm dev:api`            | 仅 API                          |
| `pnpm dev:web`            | 仅 Admin + API                  |
| `pnpm dev:client`         | 仅访客主题                      |
| `pnpm dev:desktop`        | Electron 桌面开发               |
| `pnpm dev:docs`           | 文档站 Docusaurus               |
| `pnpm build`              | 生产构建                        |
| `pnpm start` / `pnpm pm2` | 生产启动                        |
| `pnpm build:plugins`      | 编译官方插件                    |
| `pnpm build:desktop`      | 打包桌面安装程序                |
| `pnpm status`             | 服务状态                        |
| `pnpm run init`           | 仅准备配置，不启动              |

### Docker 相关（可选 MySQL）

| 脚本                   | 说明               |
| ---------------------- | ------------------ |
| `pnpm docker:dev`      | 启动嵌入式 MySQL   |
| `pnpm docker:dev:stop` | 停止 Docker 数据库 |

## 环境变量

| 变量                          | 说明                          | 默认                    |
| ----------------------------- | ----------------------------- | ----------------------- |
| `REACTPRESS_LANG`             | CLI / Admin 语言 `en` \| `zh` | `en`                    |
| `DB_TYPE`                     | `sqlite` \| mysql 配置        | `sqlite`                |
| `SERVER_PORT`                 | API 端口                      | `3002`                  |
| `CLIENT_SITE_URL`             | 访客站公网 URL                | `http://localhost:3001` |
| `ADMIN_USER` / `ADMIN_PASSWD` | 首次 bootstrap 管理员         | `admin` / `admin`       |

完整列表见 [项目配置项](../tutorial-extras/config-intro.md) 与 [术语表](../reference/glossary.md)。

## 已废弃命令

以下命令在 5.0 全局 CLI 中会报错并提示使用 `init`：

`start` · `dev` · `docker` · `nginx` · `server` · `build` · `status` · `publish` · `theme` · `plugin` · `db` · `desktop` · `client`

Monorepo 内 `pnpm dev` 等仍通过内部 CLI 入口调用完整实现。

## 相关文档

- [安装与环境要求](../getting-started/installation.md)
- [Monorepo 本地开发](./local-development.md)
- [故障排查](../reference/troubleshooting.md)

# Cloud_Service

智游伴侣 Cloud_Service — 基于 Fastify + Node.js 18 LTS。

## 技术栈

- **框架**: Fastify 4
- **数据库**: PostgreSQL 15（pg 连接池）
- **缓存**: Redis 7（ioredis）
- **队列**: BullMQ
- **环境校验**: Zod
- **语言**: TypeScript 5

## 目录结构

```
cloud/
├── src/
│   ├── server.ts          # Fastify 入口 + /healthz 健康检查
│   ├── config/
│   │   └── env.ts         # Zod 校验环境变量
│   └── plugins/
│       ├── pg.ts          # PostgreSQL 连接池插件
│       ├── redis.ts       # Redis 连接插件
│       └── queue.ts       # BullMQ 队列工厂插件
├── package.json
└── tsconfig.json
```

## 开发

```bash
# 安装依赖（从 monorepo 根目录）
pnpm install

# 启动开发服务器（热重载）
pnpm --filter cloud run dev

# 类型检查
pnpm --filter cloud run typecheck

# 构建
pnpm --filter cloud run build
```

## 环境变量

参见 `cloud/.env.example`。复制为 `.env` 并填入真实值即可本地开发：

```bash
cp cloud/.env.example cloud/.env
# 编辑 .env，填入你的 PostgreSQL 密码和 JWT_SECRET
```

必填项（由 `cloud/src/config/env.ts` Zod schema 校验，启动时缺失会报错退出）：

| 变量           | 说明                                        | 默认值                   |
| -------------- | ------------------------------------------- | ------------------------ |
| `DATABASE_URL` | PostgreSQL 连接字符串                       | 无（必填）               |
| `REDIS_URL`    | Redis 连接字符串                            | `redis://localhost:6379` |
| `NODE_ENV`     | 运行环境（development / production / test） | `development`            |
| `PORT`         | 监听端口                                    | `3000`                   |
| `JWT_SECRET`   | JWT 签名密钥（≥8 字符）                     | 无（必填）               |

> ⚠️ `cloud/.env` 包含真实密码，已被顶层 `.gitignore` 排除（规则 `**/.env`），**绝不入仓**。
> 仅 `cloud/.env.example`（占位符版）入仓供团队参考。

## 本地 PostgreSQL 连接说明（design.md §11.4）

本地开发默认连接 weiwai 桌面机上的 PostgreSQL 实例：

```
DATABASE_URL=postgresql://postgres:<password>@localhost:5432/Travel
```

**重要**：`weiwai` 仅是 pgAdmin 中的客户端连接昵称（Server Registration Name），**不是** PostgreSQL 的 role 或 username。实际连接使用的 PG role 是 `postgres`。如果你在 pgAdmin 中看到服务器名称为 "weiwai"，那只是显示名称，与认证无关。

## 健康检查

启动后访问 `GET /healthz`，返回 PostgreSQL 和 Redis 的连通状态。

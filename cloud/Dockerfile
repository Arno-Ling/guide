# ============================================================
# Cloud_Service 多阶段 Dockerfile
# 构建：docker build -f cloud/Dockerfile -t travel-cloud .
# 运行：docker run -p 3000:3000 --env-file cloud/.env travel-cloud
# Validates: Requirements 15.E.16
# ============================================================

# ---------- Stage 1: Builder ----------
FROM node:18-alpine AS builder

# 安装 pnpm
RUN corepack enable && corepack prepare pnpm@9 --activate

WORKDIR /app

# 复制 workspace 配置
COPY pnpm-workspace.yaml package.json pnpm-lock.yaml ./
COPY cloud/package.json cloud/
COPY packages/shared/package.json packages/shared/

# 安装依赖（利用 Docker 缓存层）
RUN pnpm install --frozen-lockfile --prod=false

# 复制源码
COPY packages/shared/ packages/shared/
COPY cloud/ cloud/

# 构建 shared 包
RUN pnpm --filter @travel-companion/shared run build 2>/dev/null || true

# 构建 cloud 服务
RUN pnpm --filter cloud run build

# 清理 devDependencies
RUN pnpm prune --prod

# ---------- Stage 2: Runner ----------
FROM node:18-alpine AS runner

# 安全：非 root 用户
RUN addgroup -g 1001 -S appgroup && \
    adduser -S appuser -u 1001 -G appgroup

WORKDIR /app

# 复制构建产物和生产依赖
COPY --from=builder --chown=appuser:appgroup /app/node_modules ./node_modules
COPY --from=builder --chown=appuser:appgroup /app/cloud/dist ./cloud/dist
COPY --from=builder --chown=appuser:appgroup /app/cloud/node_modules ./cloud/node_modules
COPY --from=builder --chown=appuser:appgroup /app/cloud/package.json ./cloud/
COPY --from=builder --chown=appuser:appgroup /app/packages/shared ./packages/shared

# 切换到非 root 用户
USER appuser

# 健康检查
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:3000/healthz || exit 1

EXPOSE 3000

ENV NODE_ENV=production

CMD ["node", "cloud/dist/server.js"]

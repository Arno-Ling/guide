import fp from 'fastify-plugin';
import type { FastifyInstance } from 'fastify';

/**
 * Swagger / OpenAPI 文档插件。
 *
 * - 仅在 development 环境下注册
 * - 浏览器访问 http://localhost:3000/docs 查看 Swagger UI 并试调所有 REST 端点
 *
 * 依赖：@fastify/swagger + @fastify/swagger-ui
 * Validates: Requirements 15.E.16
 */
async function swaggerPlugin(app: FastifyInstance) {
  // 仅开发环境挂载 Swagger
  if (process.env.NODE_ENV === 'production') {
    app.log.info('Swagger 插件在生产环境下不加载');
    return;
  }

  // 动态 import 避免生产构建打包这些依赖
  const swagger = await import('@fastify/swagger');
  const swaggerUi = await import('@fastify/swagger-ui');

  await app.register(swagger.default, {
    openapi: {
      info: {
        title: '智游伴侣 Cloud_Service API',
        description: 'AI 自驾旅行管家后端服务 — 开发环境 API 文档',
        version: '0.1.0',
      },
      servers: [
        {
          url: 'http://localhost:3000',
          description: '本地开发服务器',
        },
      ],
      tags: [
        { name: 'health', description: '健康检查' },
        { name: 'auth', description: '鉴权' },
        { name: 'trip', description: '行程规划' },
        { name: 'booking', description: '预订' },
        { name: 'navigation', description: '导航' },
      ],
    },
  });

  await app.register(swaggerUi.default, {
    routePrefix: '/docs',
    uiConfig: {
      docExpansion: 'list',
      deepLinking: true,
    },
    staticCSP: true,
  });

  app.log.info('📖 Swagger UI 已挂载 → http://localhost:3000/docs');
}

export default fp(swaggerPlugin, {
  name: 'swagger',
  dependencies: [],
});

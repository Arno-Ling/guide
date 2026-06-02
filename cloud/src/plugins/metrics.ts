import fp from 'fastify-plugin';
import type { FastifyInstance } from 'fastify';

/**
 * Prometheus 指标埋点插件。
 *
 * - 暴露 GET /metrics 端点供 Prometheus 抓取
 * - 预定义关键业务指标
 * - 自动记录 HTTP 请求延迟和状态码分布
 *
 * 依赖：prom-client（需安装）
 *
 * Validates: Requirements 15.A.2
 */

// ---------- Types ----------

export interface MetricsRegistry {
  /** 行程规划耗时（秒） */
  planTripDuration: Histogram;
  /** 重规划耗时（秒） */
  replanDuration: Histogram;
  /** 紧急救助响应时间（毫秒） */
  emergencyDispatchDuration: Histogram;
  /** 深度链接回退计数 */
  deeplinkFallbackTotal: Counter;
  /** HTTP 请求耗时（秒） */
  httpRequestDuration: Histogram;
  /** HTTP 请求总数 */
  httpRequestTotal: Counter;
}

interface Histogram {
  observe(value: number): void;
  observe(labels: Record<string, string>, value: number): void;
  startTimer(labels?: Record<string, string>): () => number;
}

interface Counter {
  inc(labels?: Record<string, string>, value?: number): void;
}

// ---------- Plugin ----------

async function metricsPlugin(app: FastifyInstance): Promise<void> {
  let promClient: typeof import('prom-client') | null = null;

  try {
    promClient = await import('prom-client');
  } catch {
    app.log.warn('⚠️ prom-client 未安装，指标收集已禁用');
    app.decorate('metrics', createNoopMetrics());
    return;
  }

  // 收集默认 Node.js 指标（CPU、内存、GC 等）
  promClient.collectDefaultMetrics({ prefix: 'travel_' });

  // 业务指标定义
  const planTripDuration = new promClient.Histogram({
    name: 'travel_plan_trip_duration_seconds',
    help: '行程规划耗时（秒）',
    labelNames: ['status'],
    buckets: [1, 5, 10, 15, 20, 25, 30],
  });

  const replanDuration = new promClient.Histogram({
    name: 'travel_replan_duration_seconds',
    help: '动态重规划耗时（秒）',
    labelNames: ['trigger_type'],
    buckets: [1, 3, 5, 8, 10, 12],
  });

  const emergencyDispatchDuration = new promClient.Histogram({
    name: 'travel_emergency_dispatch_duration_ms',
    help: '紧急救助响应时间（毫秒）',
    labelNames: ['outcome'],
    buckets: [500, 1000, 2000, 3000, 4000, 5000],
  });

  const deeplinkFallbackTotal = new promClient.Counter({
    name: 'travel_deeplink_fallback_total',
    help: '深度链接回退到 H5 / 手动指引的次数',
    labelNames: ['provider', 'fallback_type'],
  });

  const httpRequestDuration = new promClient.Histogram({
    name: 'travel_http_request_duration_seconds',
    help: 'HTTP 请求处理耗时（秒）',
    labelNames: ['method', 'route', 'status_code'],
    buckets: [0.01, 0.05, 0.1, 0.5, 1, 2, 5],
  });

  const httpRequestTotal = new promClient.Counter({
    name: 'travel_http_request_total',
    help: 'HTTP 请求总数',
    labelNames: ['method', 'route', 'status_code'],
  });

  const metrics: MetricsRegistry = {
    planTripDuration: planTripDuration as unknown as Histogram,
    replanDuration: replanDuration as unknown as Histogram,
    emergencyDispatchDuration: emergencyDispatchDuration as unknown as Histogram,
    deeplinkFallbackTotal: deeplinkFallbackTotal as unknown as Counter,
    httpRequestDuration: httpRequestDuration as unknown as Histogram,
    httpRequestTotal: httpRequestTotal as unknown as Counter,
  };

  app.decorate('metrics', metrics);

  // 自动记录 HTTP 请求指标
  app.addHook('onRequest', async (request) => {
    (request as unknown as { _metricsStart: [number, number] })._metricsStart = process.hrtime();
  });

  app.addHook('onResponse', async (request, reply) => {
    const start = (request as unknown as { _metricsStart: [number, number] })._metricsStart;
    if (!start) return;

    const [seconds, nanoseconds] = process.hrtime(start);
    const duration = seconds + nanoseconds / 1e9;
    const route = request.routeOptions?.url ?? request.url;
    const labels = {
      method: request.method,
      route,
      status_code: String(reply.statusCode),
    };

    httpRequestDuration.observe(labels, duration);
    httpRequestTotal.inc(labels);
  });

  // /metrics 端点
  app.get('/metrics', async (_request, reply) => {
    const contentType = promClient!.register.contentType;
    const metricsOutput = await promClient!.register.metrics();
    return reply.header('Content-Type', contentType).send(metricsOutput);
  });

  app.log.info('📊 Prometheus 指标已启用 → GET /metrics');
}

function createNoopMetrics(): MetricsRegistry {
  const noopHistogram: Histogram = {
    observe() {},
    startTimer() { return () => 0; },
  };
  const noopCounter: Counter = { inc() {} };

  return {
    planTripDuration: noopHistogram,
    replanDuration: noopHistogram,
    emergencyDispatchDuration: noopHistogram,
    deeplinkFallbackTotal: noopCounter,
    httpRequestDuration: noopHistogram,
    httpRequestTotal: noopCounter,
  };
}

export default fp(metricsPlugin, { name: 'metrics' });

// 类型扩展
declare module 'fastify' {
  interface FastifyInstance {
    metrics: MetricsRegistry;
  }
}

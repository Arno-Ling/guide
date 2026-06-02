/**
 * 开发环境配置 — 仅在 __DEV__ 为 true 时生效。
 *
 * - API Base URL 指向 Android 模拟器映射到宿主机的固定 IP（10.0.2.2）
 * - 提供 Dev Menu 快捷键说明
 * - 生产构建中此文件的导出均为空操作 / 生产默认值
 *
 * Validates: Requirements 15.A.1, 15.E.16
 */

/** Android 模拟器通过 10.0.2.2 访问宿主机 localhost */
const DEV_API_BASE_URL = 'http://10.0.2.2:3000';

/** 生产环境 API 地址（后续由 .env / CodePush 注入） */
const PROD_API_BASE_URL = 'https://api.travelcompanion.com';

/**
 * 当前环境的 API Base URL。
 * - 开发环境：指向宿主机 Fastify（通过 Android 模拟器 10.0.2.2 映射）
 * - 生产环境：指向线上域名
 */
export const API_BASE_URL: string = __DEV__ ? DEV_API_BASE_URL : PROD_API_BASE_URL;

/**
 * 开发环境辅助信息（仅 __DEV__ 时打印到控制台）。
 * 在 App 启动时调用一次即可。
 */
export function printDevInfo(): void {
  if (!__DEV__) return;

  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('🛠  智游伴侣 — 开发模式');
  console.log(`   API Base URL: ${DEV_API_BASE_URL}`);
  console.log('');
  console.log('   快捷键（Android 模拟器）:');
  console.log('   • 双击 R        → 强制刷新（Full Reload）');
  console.log('   • Ctrl + M      → 打开 Dev Menu');
  console.log('   • Toggle Inspector → 查看组件层级');
  console.log('   • Show Perf Monitor → 查看 FPS / 内存');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
}

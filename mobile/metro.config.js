const { getDefaultConfig, mergeConfig } = require('@react-native/metro-config');
const path = require('path');

/**
 * Metro configuration for pnpm monorepo.
 *
 * 关键点（对齐 tasks.md 1.3 的 pnpm monorepo 5 项配置）：
 *   1. watchFolders 指向 monorepo 根以及 packages/shared，
 *      否则改动共享类型包后 Metro 不会感知并热更新。
 *   2. resolver.nodeModulesPaths 同时包含 mobile/node_modules 与根 node_modules，
 *      这样 RN 自动链接的依赖（pnpm hoist 到根）都能被 Metro 找到。
 *   3. disableHierarchicalLookup=false 保留默认的层级查找，
 *      允许 Metro 顺着 workspace 往上找，避免"同一个包解析到多份副本"的崩溃。
 *
 * @type {import('metro-config').MetroConfig}
 */
const projectRoot = __dirname;
const workspaceRoot = path.resolve(projectRoot, '..');

const config = {
  watchFolders: [
    workspaceRoot,
    path.resolve(workspaceRoot, 'packages/shared'),
  ],
  resolver: {
    nodeModulesPaths: [
      path.resolve(projectRoot, 'node_modules'),
      path.resolve(workspaceRoot, 'node_modules'),
    ],
    disableHierarchicalLookup: false,
  },
};

module.exports = mergeConfig(getDefaultConfig(projectRoot), config);

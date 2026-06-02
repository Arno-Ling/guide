# mobile

智游伴侣·AI 旅行管家的 React Native 客户端（RN 0.74.5，TypeScript，Hermes 引擎）。

## 状态

- Task 1.3 已初始化骨架（见根 `tasks.md`）。
- Android 主平台，iOS 待 Phase 5 在 macOS 上处理。

## 目录约定

- `App.tsx`：应用入口。
- `src/`：业务代码（后续 Task 会填充 `screens/`、`services/`、`api/` 等子目录）。
- `android/`：AGP 8 + Kotlin 工程，namespace/applicationId 为 `com.travelcompanion`。
- `ios/`：iOS 工程占位。
- `metro.config.js`：已配 pnpm monorepo 的 `watchFolders` 与 `nodeModulesPaths`。
- `tsconfig.json`：extends 根 `tsconfig.base.json`，paths 接入 `@travel-companion/shared`。

## 开发闭环

日常开发启动顺序见根 `README.md` 与 Task 1.6（`pnpm run dev:infra` / `dev:cloud` / `dev:metro` / `dev:android`）。

## 注意事项

- 原生依赖落地到 Android Java 包路径 `com.travelcompanion.*`，Task 21b 的
  Device_Control_Agent 原生模块（AccessibilityService / MediaProjection / Shizuku）会直接放在这个包名下。
- 本工程**不使用 Expo 托管工作流**——Device_Control_Agent 需要自定义 Android/iOS 原生模块，必须走 Bare Workflow。

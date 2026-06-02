# 智游伴侣·AI 自驾旅行管家（Travel Companion）

面向消费者的 AI 驱动旅行管家移动应用，"替用户做完脏活累活，只留确认键"。

---

## 日常开发启动顺序

> Windows 主机仅跑 Android 链路；iOS 在 macOS CI 或团队 Mac 上单独跑 TestFlight。

```bash
# 1. 启动基础设施（PostgreSQL + Redis）
pnpm run dev:infra
# 或者直接使用宿主机已有的 PostgreSQL / Redis 服务

# 2. 启动 Fastify 云服务（带热重载，tsx watch）
pnpm run dev:cloud

# 3. 启动 Metro bundler（React Native 打包器）
pnpm run dev:metro

# 4. 启动 Android 模拟器
#    Android Studio → Device Manager → Pixel 6 / API 34 → ▶
#    或用 USB 连接真机，确认 `adb devices` 能看到设备

# 5. 首次安装 App 到模拟器/真机
pnpm run dev:android
# 之后改代码保存即可 Fast Refresh，无需重新编译
```

### 开发调试技巧

| 操作                     | 快捷键 / 方式                         |
| ------------------------ | ------------------------------------- |
| 强制刷新（Full Reload）  | 模拟器中双击 `R`                      |
| 打开 Dev Menu            | `Ctrl + M`（Windows）                 |
| Toggle Inspector         | Dev Menu → Toggle Inspector           |
| Show Performance Monitor | Dev Menu → Show Perf Monitor          |
| Swagger API 文档         | 浏览器访问 http://localhost:3000/docs |

### 可视化辅助工具（建议配齐）

- **pgAdmin**（已装）：实时查看 `Travel` 库表变化
- **Redis Commander**：`npx redis-commander`，浏览器查看缓存 / BullMQ 队列
- **Flipper**（可选）：RN 调试面板，查看 Redux state / 网络请求 / FPS

---

## 架构

本项目按 **OpenClaw 三层架构** 组织：

| 层             | 子包                                | 职责                                                                      |
| -------------- | ----------------------------------- | ------------------------------------------------------------------------- |
| ① 交互与通信层 | `mobile/` (React Native 0.74+)      | Mobile UI、Deep Link、权限、离线缓存、API Gateway                         |
| ② 决策与规划层 | `cloud/` (Fastify + Node.js 18 LTS) | Decision_Engine、Data_Aggregator、Review_Analyzer、Voice_Guide 等         |
| ③ 执行与工具层 | `cloud/` + 原生模块                 | Booking_Executor、Navigation_Service、Safety_Module、Device_Control_Agent |

共享类型通过 `@travel-companion/shared` 包分发。

## Monorepo 结构

```
travel-companion/
├── mobile/              # React Native 客户端
│   └── src/
│       ├── config/      # 环境配置（dev.ts）
│       ├── services/    # HTTP 客户端、鉴权、深度链接等
│       ├── screens/     # 页面组件
│       └── components/  # 通用 UI 组件
├── cloud/               # Fastify 云服务
│   └── src/
│       ├── config/      # 环境变量校验
│       ├── plugins/     # Fastify 插件（pg、redis、queue、swagger）
│       ├── engine/      # Decision_Engine
│       ├── aggregator/  # Data_Aggregator
│       └── ...
├── packages/
│   └── shared/          # 共享 TypeScript 类型
├── pnpm-workspace.yaml
├── tsconfig.base.json
└── package.json
```

## 脚本命令

### 根目录（monorepo 级）

```bash
pnpm install            # 安装所有 workspace 依赖
pnpm run dev:infra      # 启动 Docker（pg + redis）
pnpm run dev:cloud      # 启动 Fastify 热重载
pnpm run dev:metro      # 启动 Metro bundler
pnpm run dev:android    # 编译安装到 Android 模拟器/真机
pnpm lint               # Lint 所有 TS / JS 文件
pnpm typecheck          # tsc --noEmit 类型检查
pnpm format             # Prettier 格式化
pnpm test               # 运行测试
```

### Cloud 子包

```bash
pnpm --filter cloud run dev        # tsx watch 热重载
pnpm --filter cloud run build      # tsc 编译
pnpm --filter cloud run typecheck  # 类型检查
```

### Mobile 子包

```bash
pnpm --filter mobile run start     # Metro bundler
pnpm --filter mobile run android   # 编译安装到 Android
pnpm --filter mobile run ios       # 编译安装到 iOS（需 macOS）
pnpm --filter mobile run test      # Jest 测试
```

## 环境配置

- `cloud/.env.example` — 环境变量模板（已入仓）
- `cloud/.env` — 本地真实值（**不入仓**，含数据库密码）
- 参考 `cloud/README.md` 了解 PostgreSQL 连接配置

## Android 模拟器配置

详见 [`mobile/scripts/setup-android-emulator.md`](mobile/scripts/setup-android-emulator.md)

## 技术说明

- **Fast Refresh**：React Native 0.73+ 默认开启，无需额外配置。保存文件后模拟器 ≤3 秒自动刷新，组件 state 保留。
- **不采用 Expo Managed Workflow**：因 Device_Control_Agent 需要原生 Kotlin / Swift 模块（AccessibilityService、MediaProjection 等）。
- **SSL Pinning**：开发环境自动跳过（`__DEV__` 守卫），生产构建强制开启。
- **Hermes 引擎**：默认启用，提升启动速度和内存效率。

## 规范参考

完整的需求、架构与任务拆解见：

- `.kiro/specs/ai-travel-companion-mobile/requirements.md`
- `.kiro/specs/ai-travel-companion-mobile/design.md`
- `.kiro/specs/ai-travel-companion-mobile/tasks.md`

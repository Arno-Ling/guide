# Android 模拟器配置指南

本文档帮助开发者在 Windows 上配置 Android 模拟器以运行智游伴侣 App。

## 1. 前置条件

### Android Studio 下载

- 官网：https://developer.android.com/studio
- 国内镜像：https://developer.android.google.cn/studio

### 需要的 SDK 版本

在 Android Studio → Settings → SDK Manager 中安装：

- **SDK Platforms**：
  - Android 14 (API 34) — 推荐
  - Android 13 (API 33) — 最低兼容
- **SDK Tools**：
  - Android SDK Build-Tools 34.0.0
  - Android SDK Command-line Tools
  - Android Emulator
  - Android SDK Platform-Tools
  - Intel x86 Emulator Accelerator (HAXM) 或 Windows Hypervisor Platform (WHPX)

### 环境变量

确保以下环境变量已设置（Windows）：

```powershell
# 系统环境变量
ANDROID_HOME = C:\Users\<你的用户名>\AppData\Local\Android\Sdk

# 添加到 PATH
%ANDROID_HOME%\platform-tools
%ANDROID_HOME%\emulator
%ANDROID_HOME%\tools
%ANDROID_HOME%\tools\bin
```

## 2. 创建模拟器（AVD）

1. 打开 Android Studio → Tools → Device Manager（或 AVD Manager）
2. 点击 "Create Virtual Device"
3. 选择硬件：**Pixel 6**（推荐）或 Pixel 7
4. 选择系统镜像：**API 34 (Android 14)** — x86_64
   - 如果是 Intel CPU：选择带 "Google APIs" 的 x86_64 镜像
   - 如果是 AMD CPU：选择带 "Google APIs" 的 x86_64 镜像（需启用 WHPX）
5. 配置 AVD：
   - RAM：4096 MB（建议）
   - Internal Storage：4096 MB
   - 启用 "Device Frame"
6. 点击 "Finish"

## 3. 硬件加速配置

### Intel CPU — HAXM

```powershell
# 检查 HAXM 是否已安装
sc query intelhaxm
```

如果未安装，在 SDK Manager → SDK Tools 中勾选 "Intel x86 Emulator Accelerator (HAXM installer)" 并安装。

### AMD CPU / Hyper-V 环境 — WHPX

Windows 10/11 上如果启用了 Hyper-V（Docker Desktop 需要），HAXM 不可用，需要使用 WHPX：

1. 打开 "启用或关闭 Windows 功能"
2. 勾选 "Windows Hypervisor Platform"
3. 重启电脑

验证：

```powershell
# 模拟器启动时应显示 "WHPX" 加速
emulator -avd Pixel_6_API_34 -verbose 2>&1 | findstr "hypervisor"
```

## 4. 启动模拟器

```bash
# 列出可用 AVD
emulator -list-avds

# 启动指定 AVD
emulator -avd Pixel_6_API_34
```

或直接在 Android Studio → Device Manager 中点击 ▶ 按钮。

## 5. 端口反向代理

Android 模拟器默认通过 `10.0.2.2` 访问宿主机 `localhost`。如果需要额外端口映射：

```bash
# 将模拟器的 tcp:3000 映射到宿主机的 tcp:3000
adb reverse tcp:3000 tcp:3000

# 验证
adb reverse --list
```

> 注意：本项目 `mobile/src/config/dev.ts` 已配置 API_BASE_URL 为 `http://10.0.2.2:3000`，
> 通常不需要 `adb reverse`。但如果使用真机调试则需要执行上述命令。

## 6. 真机调试

1. 手机开启 "开发者选项" → "USB 调试"
2. USB 连接电脑
3. 验证连接：

```bash
adb devices
# 应显示你的设备 ID
```

4. 设置端口转发（真机必须）：

```bash
adb reverse tcp:3000 tcp:3000
```

5. 运行 App：

```bash
pnpm run dev:android
```

## 7. 常见问题

### Q: 模拟器启动后黑屏

- 尝试冷启动：Device Manager → 三点菜单 → Cold Boot Now
- 检查 GPU 设置：AVD 配置 → Emulated Performance → Graphics → "Automatic" 或 "Software"

### Q: `adb devices` 看不到设备

- 确认 USB 调试已开启
- 尝试 `adb kill-server && adb start-server`
- Windows 可能需要安装设备 USB 驱动

### Q: Metro 连接超时

- 确认 Metro bundler 正在运行（`pnpm run dev:metro`）
- 模拟器中：Dev Menu (Ctrl+M) → Settings → Debug server host & port → 输入 `10.0.2.2:8081`

### Q: 编译失败 "SDK location not found"

- 在 `mobile/android/` 下创建 `local.properties`：

```properties
sdk.dir=C:\\Users\\<你的用户名>\\AppData\\Local\\Android\\Sdk
```

### Q: Gradle 下载慢

在 `mobile/android/gradle.properties` 中添加国内镜像：

```properties
systemProp.http.proxyHost=mirrors.cloud.tencent.com
```

或修改 `mobile/android/build.gradle` 中的 repositories 为阿里云镜像。

# 简记 · Android 端（jianji-android）

> 「简记」四端之一，承载 **Android 手机版**。技术栈为 **Tauri v2 + WebView**（前端纯 HTML/CSS/JS，无打包器、无运行时第三方依赖），产物为可安装的 APK。

## 版本

当前版本 **1.1.0**。Web 层与小程序 1.4.0 / 桌面端对齐，数据契约 v3，可与小程序、桌面端通过 v3 备份 JSON 互通。

## 下载与安装

- **CI 构建产物**：GitHub → Actions → `Build Android APK` → 最近一次成功运行 → Artifacts 下载 `jianji-android-debug-apk`。
- **Release**：见仓库 Releases 中的 `android-v1.1.0`（如已发布）。
- **安装**：手机需允许「安装未知来源应用」。debug 包使用调试签名，不能覆盖正式签名包。

## 已实现（1.1.0）

### 记账与记录
- **记一笔**：支出 / 收入切换，分类选择（含二级分类，子分类名带 `└`），数字键盘，今天 / 昨天 / 前天与日期选择，备注关键词自动归类
- **再记一笔 / 复制一笔**：新建页可「保存并再记一笔」；详情页可「复制为一笔」预填新建
- **标签**：输入回车确认，最多 5 个、单个 8 字，历史标签快捷选择，列表展示 `#标签`
- **编辑 / 删除**：详情页编辑；删除进回收站，回收站可恢复（保留原时间戳）或彻底删除（二次确认，最多 100 条）

### 浏览与统计
- **首页**：本月结余、收支概览、支出 TOP5、最近账单
- **明细**：月份切换、全部 / 支出 / 收入筛选、按日分组
- **统计**：环形图 + 图例、支出 / 收入、笔数、日均、单笔最高、环比上月、大额 TOP5、当月消费日历热力（周一为首列，0–4 级）
- **搜索**：关键字（备注 / 分类名含子分类 / 标签）、收支、日期区间、金额区间、标签、排序 chips，命中笔数与合计，每页 20 条

### 预算 / 周期 / 报告
- **预算**：总预算与分类预算进度，80% 预警文字，可「沿用上月」预算
- **周期记账**：每月固定日自动生成账单；确定性 id `rec-rc-<ruleId>-<YYYY-MM>`，小月取月末；启动 / 回到前台 / 进入周期页时补生成；停用 / 启用 / 删除
- **年度报告**：全年收支、12 个月序列、活跃月数 / 天数、月均支出、单日最高、分类 TOP、大额 TOP5；750×1320 Canvas 长图可导出 PNG

### 数据与导入
- **数据契约 v3**：本地存储键 `jianji.android.v2`，结构 `accounts / records / budgets / recurring / settings / goals + schemaVersion 3 + exportedAt`；旧 `jianji.android.v1` 一次性迁移（失败保留旧键，不覆盖）
- **备份互通**：导出 v3 JSON；导入先校验（数组结构、金额整数分、日期格式、id 去重）后原子替换，失败不改现有数据
- **账单导入**：支持 csv / xlsx / xls / pdf，自动识别微信、支付宝表头；按 `交易单号 + 计数` 去重；预览零写入，确认后写库，失败回滚
- **主题**：深色默认 + 浅色完整语义变量集；动效只用 transform / opacity，支持 `prefers-reduced-motion`；保留 WebView 震动反馈

### 当前边界
- 分类管理支持自定义分类与二级分类；内置分类不可删，含活跃子分类的父级不可删
- 本地存储为 WebView `localStorage`，未迁 SQLite
- 不接入微信云同步，无网络请求入口（热更新检查与备份导出除外）

## 目录结构

```
jianji-android/
├── src/                        # 前端（纯 HTML/CSS/JS）
│   ├── index.html              # App Shell：视图 + 弹层（标记内为可热更 body）
│   ├── boot.js                 # 启动引导：热更缓存校验 → 注入 / 回退内置
│   ├── styles.css              # 设计系统（浅/深 token、组件、动效）
│   ├── core.js                 # v3 纯函数核心（规范化、迁移、校验、统计、预算、周期、年度报告）
│   ├── importer.js             # 账单解析闭包产物（由 tools/build-importer.js 打包，勿手改）
│   ├── app.js                  # 状态、渲染、交互、localStorage、热更检查
│   └── assets/icons/
├── shared/
│   ├── core.test.js            # v3 金样本 + 迁移 + 周期等纯函数测试（零依赖）
│   ├── importer.test.js        # 账单解析冒烟测试（零依赖）
│   └── fixtures/               # 金样本 v3 JSON
├── tools/
│   └── build-importer.js       # 账单解析闭包转译与打包脚本
├── src-tauri/
│   ├── src/{main.rs,lib.rs}
│   ├── icons/
│   ├── Cargo.toml
│   └── tauri.conf.json         # 标识 com.yu06118.jianji，版本 1.1.0
├── .github/workflows/android.yml
├── docs/Android构建指南.md
└── package.json
```

## 构建

推荐用 CI（无需本机 Android SDK）：

```
GitHub → Actions → Build Android APK → Run workflow
```

本地构建需 JDK 17、Android SDK 34、NDK 27、Rust 与 Node 20：

```bash
npm install
npx tauri icon src-tauri/icons/icon.png
npx tauri android init
npx tauri android build --apk --debug --target aarch64 --split-per-abi
```

产物：`src-tauri/gen/android/app/build/outputs/apk/`。详见 [docs/Android构建指南.md](docs/Android构建指南.md)。

### 本地测试（无需 Android SDK）

```bash
node --check src/core.js src/app.js src/importer.js src/boot.js
node shared/core.test.js
node shared/importer.test.js
```

重新打包账单解析模块（修改 `tools/build-importer.js` 或小程序源码后）：

```bash
node tools/build-importer.js
```

## 热更新（Web 层）

原生壳保持稳定，界面与逻辑通过 `hot` 分支下发，重启后生效：

- 清单：`https://raw.githubusercontent.com/YU06118/jianji-android/hot/latest.json`（失败回退 jsDelivr）
- 清单字段：`version`、`base`（如 `1.1.0/`）、`sha256.{body,css,core,app,importer}`、`notes`、`publishedAt`
- 文件：`body.html`（`#app` 内容）、`styles.css`、`core.js`、`importer.js`、`app.js`
- 安装位置：`localStorage` 键 `jianji.hot.pkg.v1`；启动时 `boot.js` 校验后注入，脚本异常自动清除并回退内置
- 限制：`boot.js` 与原生能力（权限、图标、包名）不能热更，涉及这些改动仍需重装 APK

发布流程：把文件放到 `hot` 分支的 `版本号/` 目录，生成 `latest.json`（含每个文件 SHA-256）并推送。用户端在「我的 → 关于 → 检查更新」手动触发；仅此时联网，不上传任何记录。

## 四端仓库

| 平台 | 仓库 | 状态 |
|------|------|------|
| 文档总导航 | `YU06118/jianji` | 四端文档与直达入口 |
| 微信小程序（主端） | `YU06118/jianji-miniprogram` | 已完成 |
| Windows 桌面端 | `YU06118/jianji-windows` | 已完成 |
| macOS 桌面端 | `YU06118/jianji-macos` | 已完成 |
| Android（本仓库） | `YU06118/jianji-android` | v1.1.0 · debug APK · 支持热更新 |

# Codex 用量看板

一个本地用量看板，方便集中查看 Codex 的额度、Token、趋势分布和会话数据。

## V2.0

V2.0 主要补齐了这几类能力：

- 顶部额度与限制状态重组
- 趋势、模型、项目、缓存之间的联动
- 热力图、活跃时段、工具调用等分析模块
- 导出、归档、健康检查、备份与恢复
- 首次初始化流程和本地守护运行

## 页面预览

### 数据展示界面

![数据展示界面](./docs/dashboard-data.png)

### 首次初始化界面

![首次初始化界面](./docs/dashboard-init.png)

## 项目功能

这个项目用于把 Codex 的使用数据集中展示在一个本地页面里，方便快速查看：

- 5 小时和 7 天额度窗口
- 今日、近 7 天、本月、上月、累计 Token 数据
- 对话消耗和缓存消耗构成
- 本月用途分布
- 按日、周、月、年的趋势展示
- 高消耗会话和会话明细

## 系统说明

- macOS：当前项目可完整使用，包含页面、后台守护进程和首次初始化流程
- Windows / Linux：暂未做完整适配，请自行测试

## 一键拉取并安装

可直接复制下面这条命令：

```bash
git clone --depth 1 --branch main https://github.com/XiaoDianGG/codex-usage-dashboard.git && cd codex-usage-dashboard && npm run install:daemon
```

如果你要固定安装 `V2.0`，可以直接拉 tag：

```bash
git clone --depth 1 --branch v2.0.0 https://github.com/XiaoDianGG/codex-usage-dashboard.git && cd codex-usage-dashboard && npm run install:daemon
```

如果你要安装旧版基线，可以固定拉 `V1.0.0`：

```bash
git clone --depth 1 --branch v1.0.0 https://github.com/XiaoDianGG/codex-usage-dashboard.git && cd codex-usage-dashboard && npm run install:daemon
```

## 快速启动

```bash
npm start
```

默认访问地址：

- [http://127.0.0.1:8765](http://127.0.0.1:8765)

## 安装后台守护进程

项目内置了 macOS 的 `launchd` 安装脚本，可以把看板作为后台服务运行，并在系统中自动拉起。

安装：

```bash
npm run install:daemon
```

如果本地还没有缓存数据，安装完成后会自动打开浏览器，并进入首次初始化流程。

如果你安装的是旧 tag、旧 commit 或旧仓库副本：

- 安装脚本只会部署你当前 checkout 的那一版
- 不会自动升级成最新版
- 要升级到最新版，重新切到 `main` 或指定 tag 后，再执行一次 `npm run install:daemon`

查看状态：

```bash
npm run status:daemon
```

健康检查：

```bash
npm run doctor
```

卸载：

```bash
npm run uninstall:daemon
```

安装后会写入：

- `~/Library/LaunchAgents/com.codex.usage-dashboard.plist`
- `~/Library/Logs/codex-usage-dashboard/stdout.log`
- `~/Library/Logs/codex-usage-dashboard/stderr.log`

## 首次使用

第一次打开页面时，会自动弹出初始化窗口。

在没有完成初始化之前：

- 页面不会进入正式数据视图
- 初始化弹窗不能关闭
- 必须先执行一次初始化，生成首批缓存和首屏数据

## 单次采集

```bash
npm run collect
```

## 运维命令

备份本地配置、缓存和历史归档：

```bash
npm run backup
```

从指定备份目录恢复。恢复前会自动生成一份 `pre-restore` 备份：

```bash
npm run restore -- backups/manual-YYYYMMDD-HHMMSS
```

备份目录位于：

- `backups/`

## 历史快照

历史快照会写入：

- `data/usage-history.sqlite`

快照按固定周期追加保存，可通过 `data/config.json` 中的 `snapshotRetentionDays` 控制保留天数：

- `180` 表示保留约 180 天
- `0` 表示不自动清理

## 补充说明

- 看板支持本地后台守护运行
- 页面支持手动刷新和定时刷新
- 路径默认只显示最后一级目录名，避免把本地完整路径直接暴露在页面中

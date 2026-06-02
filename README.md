# Codex 用量看板

一个本地用量看板，方便集中查看 Codex 的额度、Token、趋势分布和会话数据。

## 页面预览

### 数据展示界面

![数据展示界面](./docs/dashboard-data.png)

### 首次初始化界面

![首次初始化界面](./docs/dashboard-init.png)

## 项目功能

- 5 小时和 7 天额度窗口
- 今日、近 7 天、本月、上月、累计 Token 数据
- 对话消耗和缓存消耗构成
- 本月用途分布
- 按日、周、月、年的趋势展示
- 高消耗会话和会话明细

## 系统说明

- macOS：当前项目可完整使用
- Windows / Linux：请自行测试

## 一键拉取并安装

```bash
git clone https://github.com/XiaoDianGG/codex-usage-dashboard.git && cd codex-usage-dashboard && npm run install:daemon
```

## 手动启动

```bash
npm start
```

默认访问地址：

- [http://127.0.0.1:8765](http://127.0.0.1:8765)

## 首次使用

第一次打开页面时，会自动弹出初始化窗口。

在没有完成初始化之前：

- 页面不会进入正式数据视图
- 初始化弹窗不能关闭
- 必须先执行一次初始化

## 常用命令

查看后台状态：

```bash
npm run status:daemon
```

卸载后台服务：

```bash
npm run uninstall:daemon
```

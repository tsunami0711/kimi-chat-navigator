# 🧭 Kimi Chat Navigator

为 [Kimi AI](https://kimi.moonshot.cn) 网页版聊天界面提供**右侧历史消息快速导航栏**，解决长对话中回溯历史消息的痛点。

## 功能特性

- 📑 **消息导航侧边栏** — 在聊天页面右侧显示所有**用户消息**的摘要列表
- 💬 **只导航用户提问** — 聚焦你的问题，快速回溯对话脉络
- 🎨 **Kimi 原生风格** — 配色完全匹配 Kimi 界面（`#f9fbfc` 背景、`#f5f5f5` 消息卡片、`#1783ff` 品牌蓝）
- 🔍 **自动跟踪位置** — 滚动聊天区域时，侧边栏自动高亮当前可见的消息
- ⚡ **一键跳转定位** — 点击导航项平滑滚动到对应消息位置
- 💡 **蓝色闪烁提示** — 跳转后目标消息会有 Kimi 蓝边框闪烁，方便识别
- 🔄 **SPA 路由兼容** — 支持 Kimi 单页应用内的会话切换

## 效果演示

在 Kimi 聊天页面右侧会出现一个「消息导航」面板，列出所有**用户提问**的摘要：

```
┌─────────────────────────────┬──────────────┐
│                             │  消息导航    │
│    Kimi 聊天内容区域        │  ━━━━━━━━━   │
│                             │  💬 问题一   │
│    [用户消息]               │  💬 问题二   │
│    [AI 回复]                │  💬 问题三   │
│    [用户消息]               │  💬 问题四   │
│    [AI 回复]                │              │
│    [用户消息]               │              │
│    [AI 回复]                │              │
│                             │              │
└─────────────────────────────┴──────────────┘
```

> 导航栏采用 Kimi 原生配色：`#f9fbfc` 背景、`#f5f5f5` 卡片、`#1783ff` 激活高亮、`12px` 圆角

## 安装方法

### 方式一：开发者模式加载（推荐）

1. 打开 Chrome/Edge 浏览器，进入扩展管理页面：
   - Chrome: `chrome://extensions/`
   - Edge: `edge://extensions/`

2. 开启右上角的「**开发者模式**」

3. 点击「**加载已解压的扩展程序**」

4. 选择本项目文件夹 `kimi-chat-navigator/`

5. 打开 [Kimi 网页版](https://kimi.moonshot.cn) 进入任意聊天会话，即可看到右侧导航栏

### 方式二：打包安装（可选）

```bash
cd kimi-chat-navigator
# 可选：移除开发依赖
rm -rf node_modules icons/gen.js icons/generate_icons.js icons/icon.svg
# 在扩展管理页面选择「打包扩展程序」
```

## 文件结构

```
kimi-chat-navigator/
├── manifest.json      # 扩展配置（Manifest V3）
├── content.js         # 核心逻辑：DOM 监听、导航栏渲染、滚动定位
├── styles.css         # 侧边栏样式（含暗色模式）
├── icons/
│   ├── icon16.png     # 扩展图标
│   ├── icon48.png
│   └── icon128.png
└── README.md
```

## 技术实现

### DOM 结构分析

通过分析 Kimi 网页版，定位到以下关键 DOM 节点：

| 元素 | CSS 选择器 | 说明 |
|------|-----------|------|
| 主滚动容器 | `.chat-detail-main` | 聊天内容的滚动区域 |
| 消息列表 | `.chat-content-list` | 所有消息的容器 |
| 单条消息 | `.chat-content-item` | 用户/AI 消息元素 |
| 用户消息 | `.chat-content-item-user` | 用户发送的消息 |
| 消息内容 | `.segment-content-box` | 消息文本内容 |

### 核心机制

1. **MutationObserver** 监听 `.chat-content-list`，只提取 `.chat-content-item-user` 用户消息
2. **防抖(debounce)** 处理频繁 DOM 更新，避免性能问题
3. **滚动监听** 跟踪 `.chat-detail-main` 的滚动位置，计算当前可见的用户消息
4. **SPA 检测** 通过 `MutationObserver` + `popstate` 监听路由变化，切换会话时自动重建导航

### 配色方案（提取自 Kimi 实际 DOM）

| 元素 | 颜色值 | 来源 |
|------|--------|------|
| 导航栏背景 | `#f9fbfc` | Kimi 页面背景 `--Bg-GroundPC` |
| 消息卡片 | `#f5f5f5` | 用户消息气泡背景 |
| 激活高亮 | `#1783ff` | Kimi 品牌蓝 `--Colors-KMBlue` |
| 主文字 | `rgba(0,0,0,0.9)` | Kimi 主标签色 `--Labels-Primary` |
| 卡片圆角 | `12px` | 用户消息气泡圆角 |

## 兼容性

- ✅ Chrome 88+
- ✅ Edge 88+
- ✅ 其他 Chromium 内核浏览器

## 许可证

MIT License

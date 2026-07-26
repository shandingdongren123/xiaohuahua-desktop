# 花花桌面动物 (xiaohuahua-desktop)

基于 Electron + 原生 HTML/CSS/JS 开发的跨平台桌面动物，兼容 Windows 与 macOS。

## 功能特性

### 主动物窗口

- 透明无边框、全局置顶、跳过任务栏
- 启动时随机加载任意动作动画素材
- 动物区域整体可拖拽移动
- macOS 专属窗口参数（panel 类型、vibrancy），Windows 不启用 mac 专属配置

### 核心交互

- 鼠标悬浮动物弹出操作按钮：吃饭饭、睡觉觉、玩一会、运动下、打招呼、设置、退出
- 点击动作按钮优先加载用户自定义素材（GIF/MP4/WebM），无自定义则使用内置 GIF
- 动画播放固定时长（4 秒）后自动随机切换其他素材
- 点击设置按钮或右键动物打开/激活控制面板
- 关闭控制面板仅隐藏窗口，动物继续运行
- 点击退出关闭全部窗口并彻底退出
- 单击动物本体随机弹出闲聊文本气泡

### 控制面板

- 支持拖拽、最小化、标准关闭（隐藏而非退出）
- **素材管理**：5 个动作分区，支持上传、预览、删除自定义素材
- **闲聊文本编辑**：新增、删除、修改闲聊文案，修改即时生效
- **显示设置**：滑块调节动物尺寸（80–300px），跟随鼠标开关

### 数据持久化

使用 `electron-store` 存储：

- 动作素材配置
- 闲聊文本
- 动物尺寸
- 跟随鼠标状态
- 窗口位置

用户上传素材复制保存至程序专属本地数据目录（`userData/assets/`），不依赖原始文件路径。所有配置修改实时保存，无需重启。

## 内置素材


| 文件                         | 动作  |
| -------------------------- | --- |
| `assets/builtin/eat.gif`   | 吃饭饭 |
| `assets/builtin/sleep.gif` | 睡觉觉 |
| `assets/builtin/play.gif`  | 玩一会 |
| `assets/builtin/sport.gif` | 运动下 |
| `assets/builtin/hello.gif` | 打招呼 |


## 默认闲聊文案

- 你好呀，我是花花
- 今天的小苹果真美味
- 天气真好，晒一晒眼睛
- 今天是个好日子，我就简单讲几句

## 快速开始

### 环境要求

- Node.js 18+
- npm 或 yarn

### 安装依赖

```bash
npm install
```

### 启动应用

```bash
npm start
```

## 项目结构

```
xiaohuahua-desktop/
├── assets/
│   └── builtin/          # 内置 GIF 素材
│       ├── eat.gif
│       ├── sleep.gif
│       ├── play.gif
│       ├── sport.gif
│       └── hello.gif
├── main.js               # Electron 主进程
├── preload.js            # 预加载脚本（IPC 桥接）
├── pet.html              # 动物窗口
├── panel.html            # 控制面板
├── package.json
└── README.md
```

## 技术说明

- **Electron** 28.x 作为主框架
- **electron-store** 负责配置持久化
- 预加载脚本通过 `contextBridge` 安全暴露 IPC API
- 自定义素材保存在 `%APPDATA%/xiaohuahua-desktop/assets/`（Windows）或 `~/Library/Application Support/xiaohuahua-desktop/assets/`（macOS）

## 许可证

MIT
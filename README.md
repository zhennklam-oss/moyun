# 墨韵

一款现代风格的中文小说创作桌面应用，内置 AI 辅助写作。

## 功能

- **章节管理** — 创建、重命名、拖拽排序章节
- **段落编辑** — contentEditable 富文本段落，支持首行缩进、自定义字号/行高/颜色
- **关联标记** — 为段落添加伏笔、角色、情节关联等标记，支持图片参考
- **AI 辅助创作** — 内置对话面板，支持 Anthropic 和 OpenAI 兼容接口（DeepSeek、OpenRouter 等）
  - 自动注入当前书籍内容作为上下文
  - 预设 Prompt 模板（续写、润色、扩写、缩写等），可自定义
  - 流式输出，支持中止生成
  - 编辑已发送消息、重新生成回答
- **书籍回收站** — 误删可恢复
- **数据本地持久化** — 所有数据存储在本地 localStorage

## 技术栈

- Electron 28
- React 19 + TypeScript
- Zustand（状态管理 + persist）
- Tailwind CSS v4
- Vite 6
- @anthropic-ai/sdk（AI 对话）
- @dnd-kit（拖拽排序）
- Framer Motion（动画）
- Lucide React（图标）

## 开发

```bash
# 安装依赖
npm install

# 启动开发模式（Web + Electron）
npm run electron:dev

# 仅启动 Web 开发服务器
npm run dev

# 类型检查
npm run lint
```

## 打包

```bash
# Windows
npm run electron:build:win

# macOS
npm run electron:build:mac

# Linux
npm run electron:build:linux
```

产物在 `release/` 目录。

## 项目结构

```
src/
├── components/
│   ├── Dashboard.tsx          # 主页（书籍列表）
│   └── Editor/
│       ├── EditorContainer.tsx  # 编辑器布局容器
│       ├── ChapterSidebar.tsx   # 左侧章节列表
│       ├── WritingArea.tsx      # 中央写作区
│       ├── AssociationSidebar.tsx # 右侧关联/AI面板
│       ├── ClaudePanel.tsx      # AI 助手面板
│       └── Toolbar.tsx          # 顶部工具栏
├── store/useStore.ts           # Zustand 全局状态
├── types.ts                    # TypeScript 类型定义
└── index.css                   # 全局样式
```

## 许可证

MIT

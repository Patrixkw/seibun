# AI驱动的本地短文生成器

一款本地运行的AI写作助手，支持从信源收集到最终发布的全流程内容创作。

## 快速开始

### 安装依赖
```bash
npm install
```

### 开发模式

需要开启两个终端：

**终端1 - 启动React开发服务器**
```bash
npm run dev
```

**终端2 - 启动Electron**
```bash
npm run dev:electron
```

### 生产构建
```bash
npm run build
npm start
```

## 项目结构

```
Seibun/
├── docs/                  # 文档
│   ├── database/          # 数据库设计
│   └── README.md          # 文档索引
├── src/
│   ├── main/              # Electron主进程
│   ├── renderer/          # React渲染进程
│   ├── modules/           # 功能模块
│   │   ├── canvas/        # 画布系统
│   │   ├── editor/        # 编辑器
│   │   ├── ai/            # AI调用层
│   │   └── database/      # 数据库管理
│   └── assets/            # 资源文件
├── public/                # 静态资源
└── design.md              # 完整设计文档
```

## 当前进度

### ✅ 已完成
- [x] 项目初始化
- [x] 数据库schema设计与实现
- [x] Electron + React基础框架
- [x] 画布系统（React Flow）基础搭建
- [x] 默认提示词初始化

### 🚧 进行中
- [ ] AI调用抽象层
- [ ] 富文本编辑器（Tiptap）
- [ ] 信源到选题的AI生成流程

### 📋 待开发 (Phase 1)
- [ ] 多模型评估系统
- [ ] 初稿版本管理
- [ ] 基础导出功能

## 技术栈

- **前端**: React + TypeScript + Zustand
- **画布**: React Flow
- **编辑器**: Tiptap (计划)
- **数据库**: SQLite (better-sqlite3)
- **桌面**: Electron
- **构建**: Vite

## 开发文档

完整设计文档请查看：
- [design.md](./design.md) - 完整产品设计文档
- [docs/README.md](./docs/README.md) - 模块化文档索引

## License

ISC

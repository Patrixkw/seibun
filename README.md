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

### 🎉 项目完成度：~85%

### ✅ 已完成 (Phase 1-4)
- ✅ **画布系统**: React Flow + Dagre自动布局 + 右键菜单 + 堆叠节点
- ✅ **富文本编辑器**: Tiptap + Markdown + 双链语法
- ✅ **AI生成流程**: 信源→选题→初稿→成文全流程
- ✅ **多模型并行生成**: 5个模型（Claude/GPT-4/DeepSeek/Kimi/SiliconFlow）
- ✅ **多模型评估系统**: 并行评估 + 优化建议 + 共识建议 🆕
- ✅ **提示词A/B测试**: 模拟对比 + 指标分析 + AI推荐 🆕
- ✅ **版本管理**: 语义化版本 + 历史记录
- ✅ **高亮语段系统**: 精彩段落标记 + 浮动参考条
- ✅ **发布数据跟踪**: 9个核心指标 + AI诊断
- ✅ **提示词优化**: 从案例生成 + 性能追踪 + 导入导出
- ✅ **表格视图**: TanStack Table + 搜索筛选
- ✅ **导出功能**: Markdown/HTML/PDF

### 🚧 待优化 (Phase 5)
- [ ] 快捷键系统
- [ ] 主题切换（暗色模式）
- [ ] 撤销/重做系统
- [ ] 性能优化（大项目）

详细进度请查看 [CHANGELOG.md](./CHANGELOG.md)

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

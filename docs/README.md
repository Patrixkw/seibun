# AI驱动的本地短文生成器 - 文档索引

**文档版本**：v1.1
**最后更新**：2025-10-23

---

## 📚 文档结构

### 1. 概述与架构
- [产品概述](./architecture/01-overview.md) - 产品定位、核心价值、工作流
- [技术架构](./architecture/02-tech-stack.md) - 技术选型、模块划分

### 2. 数据层
- [数据库设计](./database/schema.md) - 完整的SQLite表结构
- [数据模型](./database/models.md) - 数据关系和约束

### 3. 功能模块
- [画布系统](./modules/01-canvas.md) - 网状关系管理
- [富文本编辑器](./modules/02-editor.md) - Tiptap编辑器
- [头脑风暴](./modules/03-brainstorm.md) - 选题生成
- [初稿生成](./modules/04-draft.md) - AI写作
- [多模型评估](./modules/05-evaluation.md) - 评估系统
- [成文与导出](./modules/06-export.md) - 导出功能
- [发布跟踪](./modules/07-analytics.md) - 数据分析
- [提示词系统](./modules/08-prompt.md) - 提示词优化

### 4. 技术实现
- [AI调用层](./implementation/ai-service.md) - API配置与适配器
- [双链系统](./implementation/backlink.md) - 双链解析与交互
- [提示词初始化](./implementation/prompt-init.md) - 默认提示词加载

### 5. 开发指南
- [开发路线图](./architecture/03-roadmap.md) - Phase 1-5 规划
- [项目文件结构](./architecture/04-file-structure.md) - 目录组织

---

## 🚀 快速开始

1. 阅读 [产品概述](./architecture/01-overview.md) 了解核心理念
2. 查看 [数据库设计](./database/schema.md) 理解数据模型
3. 按 [开发路线图](./architecture/03-roadmap.md) 逐步实现功能

---

## 📝 修正记录

查看 [design.md](../design.md) 末尾的"附录：复盘修正记录"

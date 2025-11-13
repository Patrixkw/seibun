# AI驱动的本地短文生成器 - 产品设计文档

## 1. 产品概述

### 1.1 产品定位
一款本地运行的AI写作助手，支持从信源收集到最终发布的全流程内容创作，并通过数据跟踪和提示词优化形成闭环。

### 1.2 核心价值
- **网状知识管理**：信源、选题、初稿、成文的多对多关系管理
- **AI协作创作**：多模型协同完成头脑风暴、写作、评估
- **效果驱动优化**：基于发布数据迭代生成策略
- **本地优先**：数据完全本地存储，支持云端模型和本地模型

### 1.3 工作流阶段
```
信源 → 选题 → 初稿 → 评估与深化 → 结构调整 → 成文 → 发布跟踪 → 策略优化
  ↓       ↓       ↓                                  ↓            ↓
多对多  一对多  一对多                            数据录入    提示词迭代
```

---

## 2. 技术架构

### 2.1 技术栈

**前端框架**
- Electron + React
- 状态管理：Zustand
- 画布渲染：React Flow / Konva.js

**编辑器**
- Tiptap（Markdown + 富文本混合）

**数据存储**
- SQLite（关系数据、历史记录）
- 本地文件系统（画布快照、导出文件）

**AI调用层**
- 抽象适配器设计，支持：
  - 云端API：OpenAI (GPT-4)、Anthropic (Claude)、Google (Gemini)
  - 国内API：DeepSeek、智谱 (GLM)、Moonshot (Kimi)、硅基流动
  - 本地模型：Ollama（仅用于生成，不参与评估）

### 2.2 核心模块

```
src/
├── modules/
│   ├── canvas/          # 画布系统
│   ├── editor/          # 富文本编辑器
│   ├── ai/              # AI调用层
│   ├── brainstorm/      # 头脑风暴引擎
│   ├── evaluation/      # 多模型评估系统
│   ├── analytics/       # 发布数据分析
│   └── prompt/          # 提示词管理系统
├── database/
│   └── schema.sql       # 数据库表结构
└── storage/
    └── projects/        # 项目目录
```

### 2.3 数据库设计

**核心表结构**
```sql
-- 项目
CREATE TABLE projects (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  created_at TIMESTAMP,
  updated_at TIMESTAMP
);

-- 信源（纯文本，数据库直接存储）
CREATE TABLE sources (
  id INTEGER PRIMARY KEY,
  project_id INTEGER,
  title TEXT,              -- 用户自定义标题或自动生成摘要标题
  content TEXT NOT NULL,   -- 完整文本内容
  created_at TIMESTAMP,
  updated_at TIMESTAMP,
  canvas_position JSON     -- {x, y}
);

-- 选题
CREATE TABLE topics (
  id INTEGER PRIMARY KEY,
  project_id INTEGER,
  title TEXT NOT NULL,
  description TEXT,
  core_value TEXT,      -- 核心价值点
  value_score INTEGER,
  depth_score INTEGER,
  material_completeness INTEGER,
  created_at TIMESTAMP,
  canvas_position JSON
);

-- 信源-选题关联（多对多）
CREATE TABLE source_topic_relations (
  source_id INTEGER,
  topic_id INTEGER,
  PRIMARY KEY (source_id, topic_id)
);

-- 初稿
CREATE TABLE drafts (
  id INTEGER PRIMARY KEY,
  topic_id INTEGER,
  content TEXT NOT NULL,
  text_type TEXT,          -- 商业洞察/学术科普等
  prompt_version TEXT,     -- 使用的提示词版本
  ab_test_group TEXT,      -- A/B测试分组标识 (A/B/null)
  ab_test_id TEXT,         -- 同一测试的drafts共享此ID
  created_at TIMESTAMP,
  updated_at TIMESTAMP,
  canvas_position JSON
);

-- 初稿版本表（用于版本管理）
CREATE TABLE draft_versions (
  id INTEGER PRIMARY KEY,
  draft_id INTEGER,
  content TEXT NOT NULL,
  version_number INTEGER,  -- 1, 2, 3...
  created_at TIMESTAMP,
  change_summary TEXT      -- 用户或AI生成的变更说明
);

-- 成文
CREATE TABLE articles (
  id INTEGER PRIMARY KEY,
  draft_id INTEGER,
  content TEXT NOT NULL,
  finalized_at TIMESTAMP,  -- 确认成文时间
  published_at TIMESTAMP,  -- 实际发布时间（录入数据时填写）
  canvas_position JSON
);

-- 评估历史
CREATE TABLE evaluation_history (
  id INTEGER PRIMARY KEY,
  draft_id INTEGER,
  draft_version_id INTEGER,  -- 关联到具体版本
  model_name TEXT,
  evaluation_result JSON,    -- 详细评估结果
  evaluated_at TIMESTAMP
);

-- 发布数据
CREATE TABLE publish_data (
  id INTEGER PRIMARY KEY,
  article_id INTEGER,
  platform TEXT,
  publish_time TIMESTAMP,
  data_snapshot JSON,  -- 数据快照
  snapshot_time TIMESTAMP,
  is_24h_data BOOLEAN
);

-- 提示词模板
CREATE TABLE prompt_templates (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  version TEXT,
  domain TEXT,          -- 领域（商业洞察/学术科普等）
  subtype TEXT,         -- 子类型
  content TEXT NOT NULL,
  parent_version_id INTEGER,  -- 基于哪个版本优化
  source_article_id INTEGER,  -- 来源文章
  created_at TIMESTAMP,
  performance_data JSON  -- 使用该模板的文章平均数据
);

-- 提示词变更历史
CREATE TABLE prompt_history (
  id INTEGER PRIMARY KEY,
  template_id INTEGER,
  changes TEXT,         -- 变更说明
  diff TEXT,            -- 完整diff
  created_at TIMESTAMP
);

-- 操作历史
CREATE TABLE operation_history (
  id INTEGER PRIMARY KEY,
  project_id INTEGER,
  action TEXT,          -- 操作类型
  details JSON,
  created_at TIMESTAMP
);
```

---

## 3. 核心功能设计

### 3.1 画布系统（网状关系管理）

#### 3.1.1 交互模式
- **无限画布**：可平移、缩放
- **卡片节点**：信源、选题、初稿、成文
- **连接线**：表示关系，根据类型使用不同样式
  - 实线：正向衍生（信源→选题→初稿→成文）
  - 虚线：横向引用/补充素材

#### 3.1.2 卡片操作
**右键菜单**
```
┌─────────────────────┐
│ 🤖 AI生成下游内容   │
│ 🔍 AI评估           │
│ 🔗 链接到...        │
│ 📊 查看完整链路     │
│ ✏️  编辑             │
│ 🗑️  删除            │
└─────────────────────┘
```

**AI生成下游内容**
- 从信源生成选题（头脑风暴）
- 从选题生成初稿
- 自动创建卡片并建立连接线
- 新卡片自动排列在父卡片右侧，支持手动调整

**手动建立链接**
- 方式A：拖拽连线（从卡片边缘拖到目标）
- 方式B：选择器（右键"链接到..." → 搜索目标卡片）

**删除链接**
- 右键连接线 → "删除此链接"
- 或在卡片详情面板中删除关联

#### 3.1.3 关联可视化
**选中卡片时**
- 顶部浮层显示完整链路：`信源A → 选题1 → 初稿1.1 → [当前]`
- 如有多条链路，显示汇总：`↑ 2个信源 · 1个选题`，点击展开
- 画布上仅高亮直接连接的节点
- 其他无关节点半透明

#### 3.1.4 项目历史
- 自动记录所有操作：创建、编辑、链接、AI生成
- 保存到 `.history.md`

---

### 3.2 富文本编辑器

#### 3.2.1 编辑器类型
- **基于Tiptap**：Markdown混合富文本
- 支持Markdown语法（标题、粗体、列表、引用、链接、图片）
- **双链语法**：`[[卡片名]]`
  - 首次点击：弹出预览浮窗（显示卡片内容摘要）
  - 再次点击：画布平移并高亮目标卡片

#### 3.2.2 展示模式
**侧边面板模式**（默认）
```
┌────────────────┬──────────────────────┐
│   画布区域     │   编辑面板           │
│   (70%)        │   (30%)              │
│                │   [富文本编辑器]     │
│   [卡片网络]   │   [AI辅助工具栏]     │
│                │                      │
└────────────────┴──────────────────────┘
```
- 单击卡片：右侧展开编辑面板
- 可调整面板宽度

**全屏编辑模式**
- 双击卡片或快捷键触发
- 顶部面包屑导航：`画布 > 选题1 > [返回]`
- 专注写作，无干扰

#### 3.2.3 AI辅助编辑

**选中文字右键操作**
```
┌──────────────────┐
│ 🤖 让AI改写      │
│ 📝 让AI扩写      │
│ ✂️  让AI精简      │
│ 🌐 让AI翻译      │
│ 💡 让AI解释      │
└──────────────────┘
```

**段落级AI助手**
- 每个段落前悬浮按钮 `[AI]`
- 点击展开：续写下一段/改写本段风格/添加案例

**AI内联生成**
- 类似Notion AI的体验
- 用户输入过程中，AI自动建议补全

**AI内容视觉区分**
- AI生成内容：浅蓝色背景 + 边框
- 用户确认后：移除背景，变为正常文本

---

### 3.3 头脑风暴（选题生成）

#### 3.3.1 触发方式
**从信源生成**
```
右键信源卡片 → "AI生成下游内容"
→ 弹出选择：
  ☑ 信源A
  ☐ 信源B
  选择文本类型：◉ 商业洞察  ○ 学术科普
  [快捷模式] [引导模式]
```

**快捷模式**：直接流式生成选题
**引导模式**：分步设置受众/调性后生成

#### 3.3.2 生成过程界面
```
┌─────────────────────────────────────┐
│  🧠 正在分析信源内容...             │
│  ▓▓▓▓▓▓░░░░░░░░ 60%                │
│                                     │
│  ✓ 已识别：3个核心观点              │
│  ✓ 已提取：2个数据支撑              │
│  ⏳ 正在匹配人性钩子...             │
└─────────────────────────────────────┘
```

流式生成结果：
```
┌─────────────────────────────────────┐
│  💡 生成的选题方向（默认3个）       │
├─────────────────────────────────────┤
│  ✅ 选题1：AI商业化的三个陷阱       │
│     核心价值：揭示当前热门赛道的    │
│     底层风险，帮助创业者避坑        │
│                                     │
│     价值★★★★☆ 深度★★★☆☆        │
│     素材完备度：85%                 │
│     💡 建议：补充2023-2024行业报告  │
│                                     │
│     [创建卡片] [查看详情]           │
│                                     │
│  ✅ 选题2：...                      │
│  ✅ 选题3：...                      │
│                                     │
│  [生成更多3个] [全部创建]           │
└─────────────────────────────────────┘
```

#### 3.3.3 评估维度
- **价值得分**：契合热点、观点新颖度
- **深度得分**：可深入挖掘的点
- **素材完备度**：核心论点、支撑案例、数据是否充足
- **建议**：需要补充的信息

#### 3.3.4 手动创建选题
- 画布右键 → "手动创建选题"
- 输入标题 + 可选关联信源

---

### 3.4 初稿生成

#### 3.4.1 多模型并行生成（核心创新）

**触发方式**
```
右键选题卡片 → "AI生成下游内容"
→ 弹出多模型生成对话框
```

**多模型生成对话框**
```
┌─────────────────────────────────────────────────┐
│  💡 生成初稿 - "AI商业化的三个陷阱"             │
├─────────────────────────────────────────────────┤
│  文本类型: [商业洞察 ▼]                         │
│  提示词版本: [金句强化版 v2.0 ▼]               │
│                                                 │
│  📦 选择生成模型 (可多选)                       │
│  ┌────────────────────────────────────────────┐│
│  │ ☑ Claude 3.5 Sonnet (Anthropic)           ││
│  │   速度: ⚡⚡⚡ 成本: $$ 质量: ⭐⭐⭐⭐⭐   ││
│  │                                            ││
│  │ ☑ GPT-4 Turbo (OpenAI)                    ││
│  │   速度: ⚡⚡ 成本: $$$ 质量: ⭐⭐⭐⭐⭐  ││
│  │                                            ││
│  │ ☐ DeepSeek V3                             ││
│  │   速度: ⚡⚡⚡⚡ 成本: $ 质量: ⭐⭐⭐⭐   ││
│  │                                            ││
│  │ ☐ Kimi (Moonshot)                         ││
│  │   速度: ⚡⚡⚡ 成本: $$ 质量: ⭐⭐⭐⭐   ││
│  │                                            ││
│  │ ☐ 硅基流动 (SiliconFlow)                  ││
│  │   速度: ⚡⚡⚡⚡ 成本: $ 质量: ⭐⭐⭐    ││
│  └────────────────────────────────────────────┘│
│                                                 │
│  已选择: 2个模型                                │
│  预计生成时间: 20-30秒                          │
│  预计成本: ~$0.15                               │
│                                                 │
│  [取消] [开始生成 (2个)]                        │
└─────────────────────────────────────────────────┘
```

**生成流程**
1. 点击"开始生成"后，对话框立即关闭
2. 画布上创建堆叠节点，显示 `×2` 角标和生成状态
3. 并行调用2个API，节点显示进度：`🔄 生成中 (1/2完成)`
4. 全部完成后，节点显示：`✅ 已生成 (2个版本)`

#### 3.4.2 堆叠节点设计

**画布上的堆叠节点**
```
[选题：AI商业化陷阱] ──→ [初稿 ×3]
                          ┌────────┐
                          │ Claude │
                          │ GPT-4  │  ← 堆叠指示器
                          │DeepSeek│
                          └────────┘
                          ⭐ 已采用：Claude
```

**节点特征**
- 右上角数字角标：`×3` 表示包含3个版本
- 底部标签：`⭐ Claude` 表示已采用的版本
- 堆叠层级视觉：使用阴影和错位效果呈现3D堆叠感

#### 3.4.3 横向浏览与采用机制

**单击堆叠节点** → 展开横向浏览面板

```
┌────────────────────────────────────────────────────────┐
│  初稿堆栈 - AI商业化陷阱 (3个版本)               [✕关闭]│
├────────────────────────────────────────────────────────┤
│                                                        │
│  ← [Claude 3.5] → ┊ [GPT-4 Turbo] ┊ [DeepSeek V3]     │
│  ⭐ 已采用          ☐ 未采用        ☐ 未采用          │
│                                                        │
│  ┌──────────────────────────────────────────────────┐ │
│  │  # AI商业化的三个致命陷阱                        │ │
│  │                                                  │ │
│  │  很多人以为AI创业的门槛低了，其实恰恰相反。     │ │
│  │  用大学生的知识解小学题，看似简单，实则...     │ │
│  │  【用户可高亮精彩段落】                         │ │
│  │                                                  │ │
│  │  ## 陷阱一：过度依赖Prompt工程                  │ │
│  │  ...                                             │ │
│  └──────────────────────────────────────────────────┘ │
│                                                        │
│  [💡 高亮段落 (2)] [⭐ 采用此版本] [🗑️ 删除]        │
│                                                        │
│  统计信息:                                             │
│  字数: 2,150 | 金句: 5个 | 段落: 8个                   │
│  生成时间: 2025-10-26 10:30 | 模型: Claude 3.5        │
└────────────────────────────────────────────────────────┘
```

**横向切换方式**
- 点击顶部Tab标签切换
- 键盘左右方向键
- 触摸滑动手势（支持触摸屏）
- 按生成时间顺序排列（最早的在左侧）

**采用机制**
- 点击 `[⭐ 采用此版本]` 设置主初稿
- 只有已采用的初稿可以"确认成文"
- 未采用的初稿保留作为参考素材
- 可随时切换采用的版本

#### 3.4.4 段落高亮系统

**高亮操作**
- 选中文本 → 右键菜单 → `[💡 标记为精彩段落]`
- 快捷键：`Cmd/Ctrl + H`

**高亮样式**
- 金色渐变高亮背景
- 左侧彩色边框
- 右侧 ⭐ 图标标识

**高亮管理**
```
💡 高亮段落 (2)  [展开列表 ▼]

┌────────────────────────────────────────────┐
│ 1. "用大学生的知识解小学题，看似简单..."   │
│    来源: Claude 3.5 | 第2段                │
│    [取消高亮] [复制]                        │
│                                            │
│ 2. "真正的门槛在于理解用户的真实需求..."   │
│    来源: GPT-4 Turbo | 第5段               │
│    [取消高亮] [复制]                        │
└────────────────────────────────────────────┘
```

**用途**
- 标记不同模型生成的精彩段落
- 在编辑成文时作为参考素材
- 跨稿融合多版本优点

#### 3.4.5 成文编辑参考条（核心创新）

**参考条布局**
```
┌────────────────────────────────────────────────────────┐
│  成文编辑器 - AI商业化陷阱                       [保存] │
├────────────────────────────────────────────────────────┤
│  📌 参考段落 (来自同链路初稿)                  [收起▲] │
│  ┌───────────┬───────────┬───────────┬──────────┐      │
│  │ ⭐ Claude  │ GPT-4     │ GPT-4     │DeepSeek  │      │
│  ├───────────┼───────────┼───────────┼──────────┤      │
│  │用大学生的 │真正的门槛 │数据显示，│创业者最容│      │
│  │知识解小学 │在于理解用 │85%的AI公 │易犯的错误│      │
│  │题，看似简 │户的真实需 │司在...    │是盲目跟风│      │
│  │单...      │求...      │           │...       │      │
│  │[插入]     │[插入]     │[插入]     │[插入]    │      │
│  └───────────┴───────────┴───────────┴──────────┘      │
│                                                        │
│  ─────────────────────────────────────────────────────│
│                                                        │
│  [主编辑区]                                            │
│  # AI商业化的三个致命陷阱                              │
│                                                        │
│  |← 光标位置                                           │
│  很多人以为AI创业的门槛低了...                         │
│  ...                                                   │
│                                                        │
└────────────────────────────────────────────────────────┘
```

**参考条功能**
- 自动展示同链路初稿的所有高亮段落
- 左上角标签显示来源模型（Claude/GPT-4/DeepSeek）
- 已采用模型的段落带 ⭐ 标识
- 支持折叠/展开（默认展开）

**插入操作**
1. **直接插入**：点击 `[插入]` → 段落插入到光标位置
2. **拖拽插入**：拖拽段落卡片到编辑器中
3. **参考模式**：不插入，仅作为对照参考

**段落来源追踪**
插入后的段落带有灰色来源标注：
```
很多人以为AI创业门槛低了，用大学生的知识解小学题，看似简单...
                                    ↑ 📌 来自Claude初稿
```

#### 3.4.6 数据库设计

**drafts表新增字段**
```sql
ALTER TABLE drafts ADD COLUMN is_adopted BOOLEAN DEFAULT FALSE;
ALTER TABLE drafts ADD COLUMN generation_order INTEGER DEFAULT 0;
ALTER TABLE drafts ADD COLUMN model_provider TEXT; -- 'anthropic', 'openai', 'deepseek', 'siliconflow'
ALTER TABLE drafts ADD COLUMN model_name TEXT;     -- 'claude-3-5-sonnet', 'gpt-4-turbo'
```

**highlighted_paragraphs表（新建）**
```sql
CREATE TABLE highlighted_paragraphs (
  id INTEGER PRIMARY KEY,
  draft_id INTEGER NOT NULL,
  paragraph_index INTEGER,      -- 段落在原文中的位置
  content TEXT NOT NULL,         -- 段落文本内容
  start_offset INTEGER,          -- 起始字符位置
  end_offset INTEGER,            -- 结束字符位置
  created_at TIMESTAMP,
  FOREIGN KEY (draft_id) REFERENCES drafts(id) ON DELETE CASCADE
);
```

**article_references表（新建）**
```sql
CREATE TABLE article_references (
  id INTEGER PRIMARY KEY,
  article_id INTEGER NOT NULL,
  source_draft_id INTEGER NOT NULL,    -- 参考来自哪个初稿
  source_paragraph_id INTEGER NOT NULL, -- 参考哪个高亮段落
  inserted_position INTEGER,            -- 插入到成文的位置（字符偏移）
  is_inserted BOOLEAN DEFAULT FALSE,    -- 是否已插入（或仅作参考）
  created_at TIMESTAMP,
  FOREIGN KEY (article_id) REFERENCES articles(id) ON DELETE CASCADE,
  FOREIGN KEY (source_draft_id) REFERENCES drafts(id) ON DELETE CASCADE,
  FOREIGN KEY (source_paragraph_id) REFERENCES highlighted_paragraphs(id)
);
```

#### 3.4.7 完整创作流程示例

```
1. 用户右键选题 → "生成初稿"
2. 勾选3个模型：Claude / GPT-4 / DeepSeek
3. 点击"开始生成 (3个)" → 对话框关闭
4. 画布上创建堆叠节点，显示 ×3 角标
5. 3个模型并行生成，节点显示进度

6. 全部完成后，用户点击堆叠节点 → 展开浏览面板
7. 横向切换查看3个版本
8. 在Claude版本中高亮2个精彩段落
9. 在GPT-4版本中高亮1个精彩段落
10. 点击"⭐ 采用Claude版本" → 关闭面板

11. 右键堆叠节点 → "确认成文"
12. 创建成文节点，进入成文编辑器

13. 编辑器顶部自动显示参考条，展示3个高亮段落
14. 用户点击"插入"，将GPT-4的段落插入到正文中
15. 用户参考Claude的段落，手动改写融合

16. 编辑完成 → 保存 → 发布跟踪
```

#### 3.4.8 优势总结

✅ **画布简洁**：多个初稿堆叠显示，不占用额外空间
✅ **灵活对比**：横向切换浏览，快速对比不同模型风格
✅ **版本保留**：采用某版本后，其他版本仍保留可参考
✅ **精华提取**：高亮机制让用户标注各版本精彩部分
✅ **跨稿参考**：参考条让编辑时可方便融合多版本优点
✅ **追溯来源**：清晰标记每个段落来自哪个模型

---

### 3.5 多模型评估

#### 3.5.1 模型配置
**支持的AI服务**
- 国际：OpenAI (GPT-4)、Anthropic (Claude)、Google (Gemini)
- 国内：DeepSeek、智谱 (GLM)、Moonshot (Kimi)、硅基流动
- 本地：Ollama（仅用于生成，不参与评估）

**默认配置**
- 主生成模型：1个（用户选择）
- 评估模型：2个（默认Claude + GPT-4，可自定义）

#### 3.5.2 评估维度
1. **内容质量**：论点清晰度、逻辑连贯性、信息准确性
2. **风格适配度**：是否符合目标风格、金句质量/通俗度、叙事节奏
3. **素材使用**：信源利用率、数据/案例是否充分、是否冗余
4. **待优化点**：结构调整建议、需补充的信息、可删减部分

#### 3.5.3 评估结果展示
**分模型详细报告**
```
┌─────────────────────────────────────────┐
│  📊 评估报告 (2/2完成)                  │
├─────────────────────────────────────────┤
│  [Claude 3.5 Sonnet] 综合评分: 83/100  │
│  ▼ 展开详情                             │
│    ✅ 优点：                            │
│      - 金句"用大学生的知识解小学题"极佳│
│      - 开篇钩子吸引力强                │
│    ⚠️ 待优化：                          │
│      - 第3段论证单薄，建议补充案例      │
│      - 信源A的核心数据未充分利用        │
│    💡 建议补充的信息：                  │
│      - 行业对比数据                     │
│      - 失败案例作为反衬                │
├─────────────────────────────────────────┤
│  [GPT-4 Turbo] 综合评分: 80/100        │
│  ▶ 收起                                 │
│                                         │
│  💡 共识建议（两模型都提到）：          │
│    1. ⚠️ 第三段论证薄弱，需补充案例    │
│    2. ✅ 开篇和结尾质量高               │
└─────────────────────────────────────────┘

[一键优化] [选择性应用] [忽略评估]
```

#### 3.5.4 评估后操作

**一键优化**
- AI根据所有评估意见自动优化文章
- 修改位置标注浅蓝色背景
- 用户逐条确认或撤销

**选择性应用**
- 用户勾选某个模型的某条建议
- AI仅应用选中的建议

**手动补充素材**
- 在编辑器中直接添加
- 或新建信源卡片关联到当前初稿
- AI检测到新素材后自动重新生成相关段落

#### 3.5.5 评估历史与版本管理

**初稿版本管理**
```
初稿编辑器顶部：
  版本：v3 (当前)  [查看历史版本]
  最后评估：v2 (2天前)  [重新评估当前版本]
```

**版本列表**
```
初稿1.1 版本历史：
  ├─ v1 (初始生成) - 2025-10-23 10:00
  │   └ 评估记录：Claude 83分, GPT-4 80分
  ├─ v2 (优化后) - 2025-10-23 14:30
  │   └ 变更：补充案例、调整结构
  │   └ 评估记录：Claude 88分
  └─ v3 (当前) - 2025-10-23 16:00
      └ 变更：增加金句、精简第3段
```

**评估历史**
- 每次评估关联到具体版本
- 支持查看历史评估，对比改进轨迹
- 在初稿卡片上显示 `[v3] [评估 x3次]`

---

### 3.6 成文与导出

#### 3.6.1 成文确认

**确认成文流程**
```
初稿卡片右键 → "确认成文"

→ 在画布上创建新的"成文"卡片
→ 自动连接：初稿 → 成文
→ 初稿卡片保留（视觉变灰，标记为"已成文"）
→ 解锁"导出"和"发布跟踪"功能
```

**成文与初稿的关系**
- 初稿 → 成文：创建新节点（一对一关系）
- 成文卡片可继续编辑（轻微修正）
- 数据库：articles表记录关联draft_id
- 画布：两个独立节点，用连接线表示关系

**成文后的编辑限制**
- 允许：修正错别字、调整标点、微调表述
- 警告：大幅改动（超过5%字数）建议创建新版本
- 发布数据关联到成文时的内容快照

#### 3.6.2 导出格式
**支持格式**
- Markdown (.md)
- PDF

**导出配置**
```
右键成文卡片 → "导出"
→ 选择格式：[Markdown ▼]
→ 双链处理：自动转为脚注引用
→ [导出]
```

**双链转脚注示例**
```markdown
原文：这个观点来自[[信源A]]

导出后：
这个观点来自信源A[^1]

[^1]: 信源A - AI技术论文摘要...
```

#### 3.6.3 批量导出
- 画布多选卡片 → 右键"批量导出"
- 生成压缩包，包含多个文件

---

### 3.7 发布成绩跟踪

#### 3.7.1 数据录入
```
右键成文卡片 → "发布跟踪"

┌─────────────────────────────────────────────────┐
│  📊 发布数据跟踪 - "AI商业化的三个陷阱"         │
├─────────────────────────────────────────────────┤
│  发布平台：[微信公众号 ▼]  (预设平台选择)     │
│  发布时间：[2025-10-23 10:00]                   │
│                                                 │
│  ┌─────────────────────────────────────────┐   │
│  │  📈 24小时数据                          │   │
│  ├─────────────────────────────────────────┤   │
│  │  曝光量：        [_______]              │   │
│  │  观看数：        [_______]              │   │
│  │  封面点击率：    [_______] %            │   │
│  │  点赞数：        [_______]              │   │
│  │  评论数：        [_______]              │   │
│  │  收藏数：        [_______]              │   │
│  │  涨粉数：        [_______]              │   │
│  │  分享数：        [_______]              │   │
│  │  人均观看时长：  [_______] 秒           │   │
│  └─────────────────────────────────────────┘   │
│                                                 │
│  ┌─────────────────────────────────────────┐   │
│  │  📈 最新数据（持续更新）                │   │
│  ├─────────────────────────────────────────┤   │
│  │  更新时间：[2025-10-25 18:00]           │   │
│  │  累计曝光：      [_______]              │   │
│  │  累计观看：      [_______]              │   │
│  │  ... (同上9个指标)                      │   │
│  └─────────────────────────────────────────┘   │
│                                                 │
│  [保存数据] [AI诊断] [查看历史]                │
└─────────────────────────────────────────────────┘
```

**预设平台**
- 微信公众号
- 知乎
- 小红书
- 今日头条
- B站
- 自定义

#### 3.7.2 AI诊断
基于当前数据 + 文章内容分析问题

```
┌─────────────────────────────────────────────────┐
│  🤖 AI内容诊断报告                              │
├─────────────────────────────────────────────────┤
│  📊 数据综合分析                                │
│                                                 │
│  ✅ 表现优秀的指标：                            │
│    • 封面点击率 8.5% (远超预期)                │
│    • 收藏率 12% (高于同类内容)                  │
│                                                 │
│  ⚠️  表现不佳的指标：                           │
│    • 完读率 35% (预期 50%+)                    │
│    • 分享率 2% (低于预期)                       │
│    • 涨粉转化率 0.8% (可提升)                  │
├─────────────────────────────────────────────────┤
│  🔍 内容问题诊断                                │
│                                                 │
│  1. 标题与封面：吸引力强 ✓                     │
│     - 数据佐证：高点击率说明钩子有效           │
│                                                 │
│  2. 内容中段流失严重：                          │
│     - 推测：第3-5段论述过长，缺少小标题        │
│     - 建议：增加段落间的"呼吸感"               │
│                                                 │
│  3. 传播性不足：                                │
│     - 推测：缺少"可摘抄"的金句                 │
│     - 建议：在关键论点处提炼1-2个短句          │
│                                                 │
│  4. 涨粉动作缺失：                              │
│     - 推测：结尾未引导关注                      │
│     - 建议：增加价值承诺（如"下期讲..."）      │
├─────────────────────────────────────────────────┤
│  💡 具体优化方案                                │
│                                                 │
│  针对完读率低：                                 │
│  [一键生成短版本] - 压缩至1500字              │
│  [重组段落结构] - AI优化阅读节奏               │
│                                                 │
│  针对传播性不足：                               │
│  [提炼5个金句] - 可作为配图文案                │
│  [生成社交切片] - 适合朋友圈/小红书            │
└─────────────────────────────────────────────────┘
```

#### 3.7.3 总结结论
```
┌─────────────────────────────────────────────────┐
│  📋 本次发布总结                                │
├─────────────────────────────────────────────────┤
│  核心发现：                                     │
│  1. 标题/封面吸引力强，但内容中段留存弱        │
│  2. 读者对"案例"部分反馈好，对"理论"部分流失  │
│  3. 缺少传播钩子，导致自然扩散不足              │
│                                                 │
│  下次创作建议：                                 │
│  • 保持强钩子开篇                               │
│  • 案例与理论穿插，避免大段理论堆砌            │
│  • 每500字设置一个"可摘抄金句"                 │
│                                                 │
│  [保存至项目知识库] [应用到下次创作]           │
└─────────────────────────────────────────────────┘
```

保存位置：`insights/文章名_发布总结.md`

---

### 3.8 提示词迭代优化系统

#### 3.8.1 提示词模板结构
```json
{
  "id": "prompt_001",
  "name": "商业洞察·金句强化版",
  "version": "v2.0",
  "domain": "商业分析",
  "subtype": "深度洞察",
  "prompt": "完整的提示词内容...",
  "parentVersionId": "prompt_base_001",
  "sourceArticleId": "article_123",
  "createdAt": "2025-10-23T14:30:00Z",
  "performance": {
    "usageCount": 5,
    "avgReadRate": 62,
    "avgShareRate": 6.8,
    "avgCollectRate": 12
  }
}
```

#### 3.8.2 领域管理（Domain/Subtype）
**系统内置领域**
- 商业分析
  - 深度洞察
  - 快速解读
  - 行业报告
- 学术科普
  - 技术科普
  - 论文解读

**用户自定义领域**
```
设置 → 提示词管理 → 领域管理

┌─────────────────────────────────────────┐
│  🎯 文案类型（Domain）管理              │
├─────────────────────────────────────────┤
│  📂 商业分析 (系统内置)                 │
│    ├─ 深度洞察                          │
│    ├─ 快速解读                          │
│    └─ [+ 新建子类型]                    │
│                                         │
│  📂 学术科普 (系统内置)                 │
│  📂 产品发布稿 (用户创建)               │
│  📂 行业报告解读 (用户创建)             │
│                                         │
│  [+ 新建领域]                           │
└─────────────────────────────────────────┘
```

用户可以：
- 新建领域和子类型
- 重命名/删除自定义领域
- 为每个领域设置默认提示词

#### 3.8.3 提示词库界面
```
┌─────────────────────────────────────────────────┐
│  🧪 提示词实验室                                │
├─────────────────────────────────────────────────┤
│  📚 我的提示词模板库                            │
│                                                 │
│  ├─ 📂 商业分析                                 │
│  │   ├─ 基础版 v1.0 (系统默认)                 │
│  │   │   使用次数：12  平均完读率：48%         │
│  │   │                                          │
│  │   ├─ 金句强化版 v2.0 ⭐                     │
│  │   │   来源：基于"AI商业化陷阱"优化          │
│  │   │   使用次数：5   平均完读率：62%         │
│  │   │   [查看详情] [设为默认] [编辑]          │
│  │   │   [A/B测试]                              │
│  │   │                                          │
│  │   └─ [+ 新建变体]                            │
│  │                                              │
│  ├─ 📂 学术科普                                 │
│  │   ├─ 基础版 v1.0 (系统默认)                 │
│  │   └─ 故事化版 v1.1                           │
│  │                                              │
│  └─ 📂 产品发布稿 (用户创建)                    │
│      └─ 基础版 v1.0                             │
│                                                 │
│  [+ 从成功案例生成新模板]                      │
│  [导入模板包] [导出选中模板]                   │
└─────────────────────────────────────────────────┘
```

#### 3.8.3.1 提示词性能详情页面

点击"查看详情"后，显示完整性能分析：

```
┌─────────────────────────────────────────────────┐
│  📊 提示词性能分析                              │
│  商业洞察·金句强化版 v2.0                      │
├─────────────────────────────────────────────────┤
│  📈 整体表现                                    │
│  ├─ 使用次数：5篇                               │
│  ├─ 平均完读率：62% (↑14% vs v1.0)            │
│  ├─ 平均分享率：6.8%                           │
│  ├─ 平均收藏率：14%                            │
│  └─ 平均涨粉数：12人/篇                        │
│                                                 │
│  📚 使用此提示词的文章                          │
│  ┌─────────────────────────────────────────┐   │
│  │ 文章标题         发布时间    完读率     │   │
│  ├─────────────────────────────────────────┤   │
│  │ AI商业化陷阱     10-23      65% ⭐     │   │
│  │ 创业三定律       10-25      58%        │   │
│  │ 技术突破路径     10-28      67% ⭐     │   │
│  │ ...                                     │   │
│  └─────────────────────────────────────────┘   │
│                                                 │
│  💡 洞察（AI自动生成）                         │
│  • 该提示词在"技术类"话题表现最佳              │
│  • 1500-2000字长度效果最好                     │
│  • 周末发布完读率平均高8%                      │
│                                                 │
│  [导出报告] [对比其他版本]                     │
└─────────────────────────────────────────────────┘
```

**性能数据更新逻辑**
```typescript
// 用户录入发布数据后自动触发
async function onPublishDataSaved(articleId: string) {
  const article = await db.articles.findById(articleId);
  const draft = await db.drafts.findById(article.draftId);
  const promptTemplateId = draft.promptVersion;

  // 更新提示词性能数据
  await updatePromptPerformance(promptTemplateId);
}

async function updatePromptPerformance(templateId: string) {
  // 找到所有使用该提示词的文章
  const drafts = await db.drafts.findByPromptVersion(templateId);
  const articles = await db.articles.findByDraftIds(drafts.map(d => d.id));

  // 找到有发布数据的文章
  const publishDataList = await db.publishData.findByArticleIds(
    articles.map(a => a.id)
  );

  // 计算平均值
  const performance = {
    usageCount: articles.length,
    avgReadRate: average(publishDataList.map(d => d.readRate)),
    avgShareRate: average(publishDataList.map(d => d.shareRate)),
    avgCollectRate: average(publishDataList.map(d => d.collectRate)),
    avgNewFollowers: average(publishDataList.map(d => d.newFollowers))
  };

  // 更新提示词模板
  await db.promptTemplates.update(templateId, {
    performance_data: JSON.stringify(performance)
  });
}
```

#### 3.8.4 从成功案例生成提示词

**触发方式**
```
右键成文卡片 → "总结生成策略"

或

提示词实验室 → "从成功案例生成新模板"
→ 选择一篇高表现文章
```

**生成流程**

**第1步：链路分析**
```
┌─────────────────────────────────────────────────┐
│  🔍 链路分析中...                               │
│                                                 │
│  ✓ 信源分析：包含3个案例，2组数据对比          │
│  ✓ 选题特征：人性钩子（痛点导向）              │
│  ✓ 初稿特征：                                   │
│    - 段落长度：平均120字                        │
│    - 金句密度：每400字1个                       │
│    - 小标题风格：设问式                         │
│  ✓ 发布效果：完读率65%，分享率8%               │
│                                                 │
│  已识别成功要素...                              │
└─────────────────────────────────────────────────┘
```

**第2步：生成优化提示词**
```
┌─────────────────────────────────────────────────┐
│  📝 生成的优化提示词                            │
├─────────────────────────────────────────────────┤
│  基于："商业洞察·基础版 v1.0"                  │
│  增强以下要素：                                 │
│                                                 │
│  1. 开篇钩子强化：                              │
│     新增："必须用一个反常识观点或痛点场景      │
│           开篇，字数控制在80字内"               │
│                                                 │
│  2. 案例密度提升：                              │
│     修改："每个核心论点必须配1个真实案例       │
│           （公司名+具体数据）"                  │
│                                                 │
│  3. 金句系统化：                                │
│     新增："每400-500字提炼1个12字以内的金句    │
│           用加粗格式突出"                       │
│                                                 │
│  4. 小标题风格：                                │
│     修改："从陈述式改为设问式（如'为什么...'）"│
│                                                 │
│  [查看完整提示词] [对比原版本]                  │
│  [手动编辑]                                     │
│                                                 │
│  保存为新模板：                                 │
│  领域：[商业分析 ▼]                             │
│  子类型：[深度洞察 ▼]                           │
│  版本号：[v2.0]                                 │
│  [保存] [取消]                                  │
└─────────────────────────────────────────────────┘
```

#### 3.8.5 提示词A/B测试（模拟对比）

**触发方式**
```
提示词库 → 选择两个版本 → [A/B测试]
```

**测试流程**
```
第1步：配置测试
┌─────────────────────────────────────────────────┐
│  🧪 提示词A/B模拟测试                           │
├─────────────────────────────────────────────────┤
│  版本A：商业洞察·基础版 v1.0                   │
│  版本B：商业洞察·金句强化版 v2.0               │
│                                                 │
│  选择测试信源：                                 │
│  ☑ 信源A：AI技术论文                           │
│  ☐ 信源B：商业访谈                             │
│                                                 │
│  选题方向（可选指定，或让AI自由生成）：        │
│  [技术突破的商业化路径]                        │
│                                                 │
│  [开始并行生成]                                 │
└─────────────────────────────────────────────────┘

第2步：并行生成
- AI使用v1.0生成初稿A
- AI使用v2.0生成初稿B

第3步：结果对比
┌─────────────────────────────────────────────────┐
│  📊 生成结果对比                                │
├──────────────────────┬──────────────────────────┤
│  版本A: v1.0         │  版本B: v2.0             │
├──────────────────────┼──────────────────────────┤
│  字数：1800          │  字数：1650              │
│  金句数量：3         │  金句数量：5             │
│  段落数：7           │  段落数：6               │
│  小标题风格：陈述式  │  小标题风格：设问式      │
│                      │                          │
│  [查看完整内容]      │  [查看完整内容]          │
│  [选择此版本]        │  [选择此版本] ⭐推荐    │
└──────────────────────┴──────────────────────────┘

💡 AI初步评估：
  v2.0版本在金句密度和可读性上优于v1.0，
  但v1.0的论证深度更强。建议根据目标平台选择：
  - 追求传播：选v2.0
  - 追求深度：选v1.0

[保存两个版本到画布] [仅保存推荐版本]
```

#### 3.8.6 提示词版本历史
```
商业洞察·基础版 版本历史：
  ├─ v1.0 (系统默认) - 2025-10-01
  ├─ v1.1 (基于"AI陷阱"优化) - 2025-10-23
  │   └ 改进：增加金句密度要求
  ├─ v2.0 (基于"创业三定律"优化) - 2025-11-05
  │   └ 改进：强化案例数据要求 + 设问式小标题
  └─ ...

[查看任意版本] [对比两个版本] [回滚到历史版本]
```

**版本对比界面**
```
┌─────────────────────────────────────────────────┐
│  📊 提示词版本对比                              │
├──────────────────────┬──────────────────────────┤
│  v1.0 基础版         │  v2.0 金句强化版         │
├──────────────────────┼──────────────────────────┤
│  使用次数：12        │  使用次数：5             │
│  平均完读率：48%     │  平均完读率：62% (+29%) │
│  平均分享率：3.2%    │  平均分享率：6.8% (+113%)│
│  平均收藏率：8%      │  平均收藏率：14% (+75%) │
│                      │                          │
│  [查看完整内容]      │  [查看完整内容]          │
│  [查看Diff]          │                          │
└──────────────────────┴──────────────────────────┘

💡 结论：v2.0在所有核心指标上显著优于v1.0
建议设为默认模板

[设v2.0为默认] [继续优化v2.0]
```

#### 3.8.7 提示词导入导出

**导出格式**
```json
// prompt_template_package.json
{
  "packageName": "商业分析高级提示词包",
  "author": "用户名",
  "version": "1.0",
  "domain": "商业分析",
  "description": "基于50+篇高表现文章优化的商业分析提示词",
  "templates": [
    {
      "name": "金句强化版",
      "version": "v2.0",
      "subtype": "深度洞察",
      "prompt": "...",
      "performance": {...}
    },
    {
      "name": "快速解读版",
      "version": "v1.5",
      "subtype": "快速解读",
      "prompt": "...",
      "performance": {...}
    }
  ]
}
```

**导入流程**
```
提示词实验室 → [导入模板包]
→ 选择文件：prompt_template_package.json

┌─────────────────────────────────────────────────┐
│  📥 导入提示词模板包                            │
├─────────────────────────────────────────────────┤
│  包名称：商业分析高级提示词包                  │
│  作者：张三                                     │
│  包含模板：2个                                  │
│                                                 │
│  ☑ 金句强化版 v2.0 (深度洞察)                  │
│  ☑ 快速解读版 v1.5 (快速解读)                  │
│                                                 │
│  导入到领域：[商业分析 ▼]                      │
│                                                 │
│  ⚠️  检测到冲突：                               │
│  "金句强化版 v2.0"已存在，是否覆盖？          │
│  ○ 覆盖  ◉ 重命名为"金句强化版 v2.0 (导入)"  │
│                                                 │
│  [确认导入] [取消]                              │
└─────────────────────────────────────────────────┘
```

#### 3.8.8 提示词变更记录持久化
保存在：`prompts/prompt_history.md`

```markdown
# 提示词迭代历史

## 2025-10-23 商业洞察 v1.0 → v1.1
- **来源案例**：AI商业化的三个陷阱 (article_id: 123)
- **性能提升**：完读率 +14% (48% → 62%)
- **核心改动**：
  1. 增加金句密度要求（每400字1个）
  2. 小标题改为设问式
  3. 开篇钩子字数限制（80字内）
- **完整Diff**：
  ```diff
  - 文章需包含金句，用加粗格式突出
  + 每400-500字提炼1个12字以内的金句，用加粗格式突出

  - 小标题简洁明确
  + 小标题采用设问式（如"为什么..."、"如何..."）

  + 开篇必须用反常识观点或痛点场景，字数控制在80字内
  ```

## 2025-11-05 商业洞察 v1.1 → v2.0
- ...
```

---

## 4. 技术实现细节

### 4.1 AI模型配置与管理

#### 4.1.1 配置文件结构
```json
// ~/.ai-writer/config.json
{
  "models": {
    "generation": {
      "provider": "anthropic",
      "model": "claude-3-5-sonnet-20241022",
      "apiKey": "encrypted_key_here"
    },
    "evaluation": [
      {
        "provider": "anthropic",
        "model": "claude-3-5-sonnet-20241022",
        "apiKey": "encrypted_key_here",
        "enabled": true
      },
      {
        "provider": "openai",
        "model": "gpt-4-turbo",
        "apiKey": "encrypted_key_here",
        "enabled": true
      }
    ],
    "ollama": {
      "baseUrl": "http://localhost:11434",
      "models": ["llama3.1:8b", "qwen2.5:14b"]
    }
  }
}
```

#### 4.1.2 API Key管理界面
```
设置 → AI模型配置

┌─────────────────────────────────────────┐
│  🔑 API密钥管理                         │
├─────────────────────────────────────────┤
│  OpenAI                                 │
│  API Key: sk-...abc (已配置)           │
│  [显示] [编辑] [测试连接]              │
│  ────────────────────────────────────  │
│  Anthropic                              │
│  API Key: sk-ant-...xyz (已配置)       │
│  [显示] [编辑] [测试连接]              │
│  ────────────────────────────────────  │
│  DeepSeek                               │
│  [未配置]  [添加API Key]               │
│  ────────────────────────────────────  │
│  智谱 GLM                               │
│  [未配置]  [添加API Key]               │
│  ────────────────────────────────────  │
│                                         │
│  🖥️  本地模型 (Ollama)                 │
│  服务地址: [http://localhost:11434]    │
│  [检测可用模型]                         │
│  ✓ 已检测到: llama3.1:8b               │
│  ✓ 已检测到: qwen2.5:14b               │
└─────────────────────────────────────────┘
```

**API Key加密存储**
```typescript
// src/services/config/encryption.ts
import { safeStorage } from 'electron';

function encryptApiKey(key: string): string {
  if (safeStorage.isEncryptionAvailable()) {
    const buffer = safeStorage.encryptString(key);
    return buffer.toString('base64');
  }
  return key; // fallback（不推荐）
}

function decryptApiKey(encrypted: string): string {
  if (safeStorage.isEncryptionAvailable()) {
    const buffer = Buffer.from(encrypted, 'base64');
    return safeStorage.decryptString(buffer);
  }
  return encrypted;
}
```

### 4.2 默认提示词初始化

#### 4.2.1 内置提示词文件
```
src/assets/default_prompts/
  ├── 商业洞察.txt
  └── 学术论文.txt
```

#### 4.2.2 首次启动初始化流程
```typescript
// src/services/prompt/init.ts

async function initializeDefaultPrompts() {
  // 检查数据库中是否已有提示词
  const existing = await db.promptTemplates.count();
  if (existing > 0) {
    return; // 已初始化，跳过
  }

  // 读取内置提示词文件
  const businessPrompt = await fs.readFile(
    path.join(__dirname, '../assets/default_prompts/商业洞察.txt'),
    'utf-8'
  );
  const academicPrompt = await fs.readFile(
    path.join(__dirname, '../assets/default_prompts/学术论文.txt'),
    'utf-8'
  );

  // 插入数据库
  await db.promptTemplates.createMany([
    {
      name: '商业洞察·基础版',
      version: 'v1.0',
      domain: '商业分析',
      subtype: '深度洞察',
      content: businessPrompt,
      parent_version_id: null,
      source_article_id: null,
      created_at: new Date(),
      performance_data: JSON.stringify({
        usageCount: 0,
        avgReadRate: 0,
        avgShareRate: 0,
        avgCollectRate: 0
      })
    },
    {
      name: '学术科普·基础版',
      version: 'v1.0',
      domain: '学术科普',
      subtype: '论文解读',
      content: academicPrompt,
      parent_version_id: null,
      source_article_id: null,
      created_at: new Date(),
      performance_data: JSON.stringify({
        usageCount: 0,
        avgReadRate: 0,
        avgShareRate: 0,
        avgCollectRate: 0
      })
    }
  ]);

  console.log('✓ 默认提示词已初始化');
}

// 在应用启动时调用
app.on('ready', async () => {
  await initializeDatabase();
  await initializeDefaultPrompts(); // 初始化提示词
  createWindow();
});
```

### 4.3 AI调用抽象层

```typescript
// src/modules/ai/adapter.ts

interface AIAdapter {
  generate(prompt: string, options: GenerateOptions): Promise<string>;
  stream(prompt: string, callback: (chunk: string) => void): Promise<void>;
}

class OpenAIAdapter implements AIAdapter {
  // 实现...
}

class AnthropicAdapter implements AIAdapter {
  // 实现...
}

class OllamaAdapter implements AIAdapter {
  // 实现...
}

// 统一调用入口
class AIService {
  private adapters: Map<string, AIAdapter>;

  async generate(modelName: string, prompt: string): Promise<string> {
    const adapter = this.adapters.get(modelName);
    return adapter.generate(prompt);
  }
}
```

### 4.2 画布状态管理

```typescript
// src/modules/canvas/store.ts

interface CanvasState {
  nodes: Node[];  // 卡片节点
  edges: Edge[];  // 连接线
  viewport: { x: number; y: number; zoom: number };
}

interface Node {
  id: string;
  type: 'source' | 'topic' | 'draft' | 'article';
  position: { x: number; y: number };
  data: any;
}

interface Edge {
  id: string;
  source: string;
  target: string;
  type: 'solid' | 'dashed';  // 实线/虚线
}
```

### 4.4 双链解析与交互

#### 4.4.1 双链解析
```typescript
// src/modules/editor/backlink.ts

function parseBidirectionalLinks(content: string): {
  text: string;
  links: Array<{ name: string; position: number }>;
} {
  const regex = /\[\[([^\]]+)\]\]/g;
  const links = [];
  let match;

  while ((match = regex.exec(content)) !== null) {
    links.push({
      name: match[1],
      position: match.index
    });
  }

  return { text: content, links };
}
```

#### 4.4.2 双链点击交互（浮窗方案）
```typescript
// src/modules/editor/backlink-handler.ts

interface BacklinkState {
  lastClickedLink: string | null;
  lastClickTime: number;
}

const backlinkState: BacklinkState = {
  lastClickedLink: null,
  lastClickTime: 0
};

async function handleBacklinkClick(linkName: string, event: MouseEvent) {
  const now = Date.now();
  const isDoubleClick =
    backlinkState.lastClickedLink === linkName &&
    now - backlinkState.lastClickTime < 500; // 500ms内视为双击

  if (isDoubleClick) {
    // 第二次点击：跳转到画布
    const node = await findNodeByTitle(linkName);
    if (node) {
      navigateToCanvasNode(node.id);
      hidePreviewPopover();
    }
  } else {
    // 首次点击：显示预览浮窗
    const node = await findNodeByTitle(linkName);
    if (node) {
      showPreviewPopover(node, event.clientX, event.clientY);
    }
  }

  backlinkState.lastClickedLink = linkName;
  backlinkState.lastClickTime = now;
}

function showPreviewPopover(node: Node, x: number, y: number) {
  const popover = document.createElement('div');
  popover.className = 'backlink-preview-popover';
  popover.style.left = `${x}px`;
  popover.style.top = `${y + 20}px`;

  const content = node.data.content;
  const preview = content.length > 200
    ? content.substring(0, 200) + '...'
    : content;

  popover.innerHTML = `
    <div class="popover-header">
      <strong>${node.data.title}</strong>
      <span class="popover-type">${node.type}</span>
    </div>
    <div class="popover-content">${preview}</div>
    <div class="popover-footer">
      <small>再次点击跳转到卡片</small>
    </div>
  `;

  document.body.appendChild(popover);

  // 点击外部关闭
  setTimeout(() => {
    document.addEventListener('click', (e) => {
      if (!popover.contains(e.target as Node)) {
        popover.remove();
      }
    }, { once: true });
  }, 100);
}

function navigateToCanvasNode(nodeId: string) {
  // 触发画布平移和高亮
  canvasStore.focusNode(nodeId);
}
```

#### 4.4.3 导出时转为脚注
```typescript
// 导出时转为脚注
function convertToFootnotes(content: string, nodes: Node[]): string {
  const { text, links } = parseBidirectionalLinks(content);
  let result = text;
  let footnotes = [];

  links.forEach((link, index) => {
    const node = nodes.find(n => n.data.title === link.name);
    if (node) {
      const footnoteRef = `[^${index + 1}]`;
      result = result.replace(`[[${link.name}]]`, `${link.name}${footnoteRef}`);
      footnotes.push(`[^${index + 1}]: ${link.name} - ${node.data.content.substring(0, 100)}...`);
    }
  });

  return result + '\n\n' + footnotes.join('\n');
}
```

### 4.4 提示词模拟对比实现

```typescript
// src/modules/prompt/ab-test.ts

async function abTestPrompts(
  promptA: PromptTemplate,
  promptB: PromptTemplate,
  sourceContent: string,
  topic: string
): Promise<ABTestResult> {
  // 并行生成
  const [draftA, draftB] = await Promise.all([
    aiService.generate(promptA.content, { source: sourceContent, topic }),
    aiService.generate(promptB.content, { source: sourceContent, topic })
  ]);

  // 分析对比
  const analysis = await aiService.generate(
    `比较以下两份初稿的质量：
    初稿A: ${draftA}
    初稿B: ${draftB}

    从以下维度评分：金句密度、可读性、论证深度、传播性
    并给出推荐建议。`
  );

  return {
    draftA: { content: draftA, metrics: extractMetrics(draftA) },
    draftB: { content: draftB, metrics: extractMetrics(draftB) },
    analysis
  };
}

function extractMetrics(draft: string) {
  return {
    wordCount: draft.length,
    goldSentenceCount: (draft.match(/\*\*(.*?)\*\*/g) || []).length,
    paragraphCount: draft.split('\n\n').length,
    headingStyle: detectHeadingStyle(draft)
  };
}
```

---

## 5. 项目文件结构

```
project_name/
├── .canvas.json           # 画布状态（节点位置、连接关系）
├── .history.md            # 操作历史
├── project.db             # SQLite数据库（存储所有信源、选题、初稿、成文）
├── insights/              # 发布总结
│   └── article_001_发布总结.md
├── evaluations/           # 评估历史
│   └── draft_001_eval_20251023.json
└── exports/               # 导出文件
    └── article_001.pdf
```

**说明**：信源、选题、初稿、成文的内容全部存储在 `project.db` 数据库中，不再使用独立文件。

全局配置：
```
~/.ai-writer/
├── config.json            # 应用配置
├── models.json            # AI模型配置
├── prompts/               # 提示词模板库
│   ├── 商业洞察_基础版_v1.0.json
│   ├── 商业洞察_金句强化版_v2.0.json
│   ├── 学术科普_基础版_v1.0.json
│   └── prompt_history.md
└── domains.json           # 用户自定义领域配置
```

---

## 6. 开发路线图

### Phase 1: MVP (核心功能)
- [ ] 画布系统（卡片、连接线、拖拽）
- [ ] 基础编辑器（Markdown + 双链）
- [ ] 信源 → 选题 → 初稿的AI生成流程
- [ ] 单模型评估
- [ ] 基础导出（Markdown）
- [ ] 数据库设计与实现

### Phase 2: 多模型与优化
- [ ] 多模型并行评估
- [ ] 一键优化 + 选择性应用
- [ ] 评估历史记录
- [ ] 提示词基础管理（查看、编辑）
- [ ] PDF导出

### Phase 3: 数据闭环
- [ ] 发布数据录入
- [ ] AI诊断功能
- [ ] 发布总结生成
- [ ] 从成功案例生成提示词
- [ ] 提示词版本管理

### Phase 4: 高级功能
- [ ] 提示词A/B测试（模拟对比）
- [ ] 提示词导入导出
- [ ] 用户自定义Domain/Subtype
- [ ] 提示词效果统计与对比
- [ ] 全局搜索与过滤

### Phase 5: 体验优化
- [ ] 快捷键系统
- [ ] 主题切换（暗色模式）
- [ ] 性能优化（大项目加载）
- [ ] 撤销/重做系统
- [ ] 画布视图优化（缩略图、小地图）

---

## 7. 技术挑战与解决方案

### 7.1 大模型调用成本控制
**问题**：频繁调用多个大模型评估会产生高额费用

**解决方案**：
1. 用户可自定义评估模型数量（默认2个）
2. 支持本地模型（Ollama）用于生成，降低成本
3. 评估结果缓存（相同内容不重复评估）
4. 提供"快速评估"模式（仅用单模型）

### 7.2 长文本处理
**问题**：信源和初稿可能很长，超过模型token限制

**解决方案**：
1. 分段处理：将长文本拆分为多个chunk
2. 摘要模式：先生成摘要，再基于摘要生成
3. 提示用户优化信源（提取核心内容）

### 7.3 画布性能优化
**问题**：项目包含大量卡片时，画布渲染卡顿

**解决方案**：
1. 虚拟滚动（仅渲染可见区域的卡片）
2. 节点懒加载（点击展开详细内容）
3. 连接线简化（距离远时用简化样式）

### 7.4 数据一致性
**问题**：画布状态与数据库数据可能不同步

**解决方案**：
1. 单向数据流：数据库为唯一数据源
2. 乐观更新：UI立即响应，后台异步保存
3. 冲突检测：保存失败时提示用户

---

## 8. 未来扩展方向

### 8.1 协作功能
- 多人同时编辑（实时协作）
- 评论与批注系统
- 版本对比与合并

### 8.2 智能推荐
- 基于历史数据推荐最优提示词
- 自动识别相似信源（去重提醒）
- 热点话题追踪与选题推荐

### 8.3 平台集成
- 直接发布到公众号、知乎等平台
- 自动抓取发布数据（API集成）
- 数据看板（多篇文章效果对比）

### 8.4 知识图谱
- 跨项目的信源复用
- 选题标签与分类
- 知识库搜索与推荐

---

## 9. 总结

本产品设计文档定义了一个完整的AI驱动内容创作工具，核心特点：

1. **网状知识管理**：突破线性创作流程，支持灵活的多对多关系
2. **AI深度集成**：从头脑风暴、写作到评估、优化的全流程AI协作
3. **数据驱动迭代**：通过发布数据分析和提示词优化形成创作闭环
4. **本地优先**：数据安全、支持多种AI模型、离线可用

通过提示词A/B测试、领域自定义、效果追踪等创新功能，本工具不仅是一个写作助手，更是一个自我进化的内容创作系统。

---

**文档版本**：v1.2
**最后更新**：2025-10-25
**维护者**：产品设计团队

---

## 附录：复盘修正记录

### v1.0 → v1.1 主要修正

1. **信源存储方式**：从文件系统改为纯数据库存储
2. **成文状态**：明确为创建新卡片（非状态转换）
3. **API Key管理**：补充完整的配置界面和加密方案
4. **初稿版本管理**：新增draft_versions表，支持版本历史
5. **双链交互**：明确为浮窗预览方案（首次点击浮窗，再次点击跳转）
6. **提示词性能展示**：补充详细的性能分析页面
7. **默认提示词初始化**：明确首次启动的初始化流程
8. **删除链接交互**：补充右键删除连接线功能
9. **评估历史关联**：评估记录关联到draft_version_id
10. **发布时间区分**：区分finalized_at和published_at
11. **A/B测试标识**：drafts表增加ab_test_group和ab_test_id字段

### v1.2 → v1.3 主要更新（2025-10-27）

#### 1. 版本管理系统重构

**1.1 语义化版本规则**
- **初稿版本**：从v1.0开始，保存时小版本递增（v1.0 → v1.1）
- **成文版本**：首次定稿从v1.0开始，再次定稿大版本递增（v1.0 → v2.0）
- **版本关系**：初稿和成文各自维护版本号，初稿定稿时成文大版本+1

**1.2 版本更新逻辑**
- **初稿保存**：小版本+0.1，创建版本历史记录
- **初稿定稿**：首次创建成文v1.0，再次定稿更新成文大版本
- **成文保存**：小版本+0.1，同步更新初稿内容和版本
- **成文定稿**：大版本+1.0，同步更新初稿版本

**1.3 数据库优化**
```sql
-- 添加语义化版本字段
ALTER TABLE drafts ADD COLUMN version TEXT DEFAULT '1.0';
ALTER TABLE articles ADD COLUMN version TEXT DEFAULT '1.0';
ALTER TABLE articles ADD COLUMN title TEXT DEFAULT '';

-- 添加多模型并行生成相关字段
ALTER TABLE drafts ADD COLUMN model_provider TEXT;
ALTER TABLE drafts ADD COLUMN model_name TEXT;
ALTER TABLE drafts ADD COLUMN is_adopted BOOLEAN DEFAULT FALSE;
ALTER TABLE drafts ADD COLUMN generation_order INTEGER DEFAULT 0;
ALTER TABLE drafts ADD COLUMN stack_group_id TEXT;
```

#### 2. 多模型并行生成系统

**2.1 并行生成架构**
- 支持5个主流模型同时生成：Claude、GPT-4、DeepSeek、Kimi、SiliconFlow
- 每个模型独立生成，创建堆叠节点展示
- 支持用户选择多个模型，预估生成时间和成本

**2.2 堆叠节点展示**
```
[选题] ──→ [初稿 ×3]
            ┌────────┐
            │ Claude │
            │ GPT-4  │  ← 堆叠指示器
            │DeepSeek│
            └────────┘
            ⭐ 已采用：Claude
```

**2.3 版本采用机制**
- 用户可横向浏览不同模型生成的版本
- 支持标记精彩段落，跨版本融合优点
- 采用的版本作为主初稿，其他版本保留作参考

#### 3. 语段高亮与参考系统

**3.1 高亮功能**
- 选中文本 → 右键"标记为精彩段落"
- 金色渐变高亮背景，左侧彩色边框
- 支持管理和取消高亮

**3.2 浮动参考条**
- 编辑器顶部显示同链路初稿的所有高亮段落
- 支持折叠/展开，响应式布局
- 点击插入或拖拽到编辑器中

**3.3 参考管理**
```
📌 参考段落 (3) [收起▲]
┌──────────┬──────────┬──────────┐
│ ⭐ Claude │ GPT-4     │DeepSeek  │
├──────────┼──────────┼──────────┤
│精彩内容1 │精彩内容2  │精彩内容3 │
│[插入]    │[插入]     │[插入]    │
└──────────┴──────────┴──────────┘
```

#### 4. 设置界面重构

**4.1 Tab式布局**
- 🔑 API密钥管理
- 🧪 提示词模板管理
- 🎨 界面设置

**4.2 配置功能增强**
- 主题切换：明亮/黑夜模式
- 轨迹流动配置：支持多个模型ID
- 模型选择：主生成模型和评估模型配置

#### 5. 高亮语段数据管理

**5.1 新增数据表**
```sql
-- 高亮语段表
CREATE TABLE highlighted_paragraphs (
  id INTEGER PRIMARY KEY,
  draft_id INTEGER NOT NULL,
  paragraph_index INTEGER,
  content TEXT NOT NULL,
  start_offset INTEGER,
  end_offset INTEGER,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (draft_id) REFERENCES drafts(id) ON DELETE CASCADE
);

-- 成文引用表
CREATE TABLE article_references (
  id INTEGER PRIMARY KEY,
  article_id INTEGER NOT NULL,
  source_draft_id INTEGER NOT NULL,
  source_paragraph_id INTEGER NOT NULL,
  inserted_position INTEGER,
  is_inserted BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (article_id) REFERENCES articles(id) ON DELETE CASCADE,
  FOREIGN KEY (source_draft_id) REFERENCES drafts(id) ON DELETE CASCADE,
  FOREIGN KEY (source_paragraph_id) REFERENCES highlighted_paragraphs(id)
);
```

### v1.1 → v1.2 主要更新（2025-10-25）

#### 1. 画布交互体验优化

**1.1 AI生成状态可视化**
- 点击"生成下游内容"后立即关闭对话框，在画布上创建占位节点
- 节点显示生成状态（生成中🔄 / 成功✅ / 失败❌）
- 生成失败显示浅红色节点，展示错误信息
- 后台异步生成，完成后实时更新节点内容

```
生成流程：
用户点击"AI生成" → 创建占位节点 → 关闭对话框
                        ↓
                  后台异步生成
                        ↓
        成功：更新节点内容（淡入动画）
        失败：显示错误节点（浅红色背景）
```

**1.2 节点编辑交互**
- **单击节点**：节点高亮选中（边框高亮，显示操作按钮）
- **双击节点**：进入编辑状态，复用对应的编辑组件
  - 信源/选题：模态对话框编辑
  - 初稿/成文：全屏编辑器（DraftEditor / ArticleView）

**1.3 自动排版**
- 提供"自动排列"按钮，使用Dagre分层布局算法
- 自动最小化连线交叉，优化视觉效果
- 保留手动拖拽功能，用户自定义位置优先级更高

#### 2. 版本管理机制调整

**2.1 版本号规则**
```
初稿 v1.0 (首次创建)
  ↓ 编辑保存（小修改）
初稿 v1.1
  ↓ 点击"定稿"
成文 v1.0 (首次定稿)
  ↓ 编辑成文
初稿 v1.1 (更新原初稿，不创建新版本)
  ↓ 再次点击"定稿"
成文 v2.0 (大版本更新)
```

**2.2 版本更新逻辑**
- **初稿点"保存"**：小版本更新（+0.1），创建新的draft_version记录
- **初稿点"定稿"**：
  - 首次定稿：创建成文v1.0
  - 再次定稿：成文大版本+1（v2.0, v3.0...）
- **成文点"保存"**：小版本更新（+0.1），同步更新初稿和成文版本
- **成文点"定稿"**：大版本更新（+1.0），同步更新初稿和成文版本
- 所有版本变更都记录在draft_versions表中，初稿和成文保持相同版本号

**2.3 数据库更新**
```sql
-- drafts表新增version字段
ALTER TABLE drafts ADD COLUMN version TEXT DEFAULT '1.0';

-- articles表新增version字段
ALTER TABLE articles ADD COLUMN version TEXT DEFAULT '1.0';
```

#### 3. Tab页重组

**3.1 新的Tab顺序**
```
原顺序: 信源 | 选题 | 初稿 | 画布
新顺序: 画布 | 信源 | 选题 | 初稿 | 成文
```

**3.2 成文Tab设计**
- **定位**：专注于文章发布数据跟踪和效果分析
- **核心功能**：
  1. 成文列表展示（卡片视图）
  2. 查看/编辑成文内容
  3. 发布数据录入（已实现）
  4. AI诊断分析（已实现）
  5. 导出功能（Markdown/HTML/PDF）
- **限制**：
  - 不支持直接新建成文
  - 只能通过初稿"定稿"创建
  - 编辑成文会同步更新对应初稿

**3.3 成文卡片设计**
```
┌──────────────────────┐
│ AI商业化的三大陷阱    │
│ 2,100字 | v2.0       │
│ 基于: 初稿#42         │
│ ─────────────────────│
│ 📊 发布数据           │
│ • 平台: 知乎          │
│ • 观看: 15.2K        │
│ • 完读率: 68%        │
│ ─────────────────────│
│ [编辑] [数据] [诊断] │
└──────────────────────┘
```

#### 4. 表格视图支持

**4.1 技术选型**
- 使用 **TanStack Table v8** 实现
- 轻量、无样式、完全可定制
- 支持虚拟滚动，性能优秀

**4.2 表格功能清单**
- ✅ **排序**：点击列头排序（升序/降序/取消）
- ✅ **过滤/搜索**：全局搜索 + 列级过滤
- ✅ **多选批量操作**：Checkbox选择，批量删除/导出
- ✅ **单元格内联编辑**：双击单元格快速编辑（标题、标签等）
- ✅ **导出CSV/Excel**：导出当前筛选/排序后的数据
- ✅ **自定义列**：显示/隐藏列，调整列宽，拖拽排序

**4.3 视图切换**
```
┌─────────────────────────────────┐
│ [卡片视图] [表格视图]  🔍搜索框 │
├─────────────────────────────────┤
│ 表格视图示例（信源）:            │
├──┬─────────┬────────┬──────┬────┤
│☐ │ 标题     │ 作者   │ 日期 │操作│
├──┼─────────┼────────┼──────┼────┤
│☐ │AI商业化  │ 张三   │10-20 │... │
│☐ │创业三定律│ 李四   │10-18 │... │
└──┴─────────┴────────┴──────┴────┘
```

**4.4 各Tab表格列定义**

**信源表格**
- 标题 | 内容预览 | 作者 | 发布时间 | 创建日期 | 关联选题数 | 操作

**选题表格**
- 标题 | 描述 | 价值评分 | 深度评分 | 素材完整度 | 关联信源数 | 创建日期 | 操作

**初稿表格**
- 标题 | 字数 | 版本 | 状态 | 关联选题 | 使用提示词 | 创建日期 | 操作

**成文表格**
- 标题 | 字数 | 版本 | 发布平台 | 观看数 | 完读率 | 定稿日期 | 操作

#### 5. 实现优先级

**Phase 6: 体验升级（当前）**
1. ✅ 画布AI生成状态可视化
2. ✅ 画布节点单击/双击交互
3. ✅ Dagre自动排版
4. ✅ 版本管理优化
5. ✅ Tab页重组 + 成文Tab
6. ✅ 表格视图支持（TanStack Table）

**实施顺序**
```
Step 1: 画布生成状态优化
  - 创建占位节点逻辑
  - 异步生成 + 状态更新
  - 错误处理 + 失败节点

Step 2: 节点交互
  - 单击选中高亮
  - 双击编辑复用组件

Step 3: 自动排版
  - 集成dagre库
  - 实现布局算法

Step 4: 版本管理
  - 数据库添加version字段
  - 更新保存/定稿逻辑

Step 5: 成文Tab
  - 创建ArticleList组件
  - 集成已有功能

Step 6: 表格视图
  - 集成TanStack Table
  - 实现4个Tab的表格视图
  - 添加视图切换按钮
```

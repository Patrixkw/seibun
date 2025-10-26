-- AI驱动的本地短文生成器 - 数据库Schema
-- SQLite 数据库结构
-- 版本: v1.1

-- 项目表
CREATE TABLE IF NOT EXISTS projects (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 信源表（纯文本，数据库直接存储）
CREATE TABLE IF NOT EXISTS sources (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  project_id INTEGER NOT NULL,
  title TEXT,
  content TEXT NOT NULL,
  source_type TEXT,
  url TEXT,
  author TEXT,
  publish_time TEXT,
  tags TEXT,
  canvas_x REAL,
  canvas_y REAL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
);

-- 选题表
CREATE TABLE IF NOT EXISTS topics (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  project_id INTEGER NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  status TEXT DEFAULT 'idea',
  priority INTEGER,
  canvas_x REAL,
  canvas_y REAL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
);

-- 信源-选题关联表（多对多）
CREATE TABLE IF NOT EXISTS source_topic_relations (
  source_id INTEGER NOT NULL,
  topic_id INTEGER NOT NULL,
  PRIMARY KEY (source_id, topic_id),
  FOREIGN KEY (source_id) REFERENCES sources(id) ON DELETE CASCADE,
  FOREIGN KEY (topic_id) REFERENCES topics(id) ON DELETE CASCADE
);

-- 初稿表
CREATE TABLE IF NOT EXISTS drafts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  topic_id INTEGER NOT NULL,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  status TEXT DEFAULT 'draft',
  current_version INTEGER DEFAULT 1,
  ab_test_group TEXT,
  ab_test_id TEXT,
  canvas_x REAL,
  canvas_y REAL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (topic_id) REFERENCES topics(id) ON DELETE CASCADE
);

-- 初稿版本表
CREATE TABLE IF NOT EXISTS draft_versions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  draft_id INTEGER NOT NULL,
  content TEXT NOT NULL,
  version_number INTEGER NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  change_summary TEXT,
  FOREIGN KEY (draft_id) REFERENCES drafts(id) ON DELETE CASCADE
);

-- 成文表
CREATE TABLE IF NOT EXISTS articles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  draft_id INTEGER NOT NULL,
  content TEXT NOT NULL,
  finalized_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  published_at TIMESTAMP,
  canvas_position TEXT,  -- JSON: {x, y}
  FOREIGN KEY (draft_id) REFERENCES drafts(id) ON DELETE CASCADE
);

-- 评估历史表
CREATE TABLE IF NOT EXISTS evaluation_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  draft_id INTEGER NOT NULL,
  draft_version_id INTEGER,
  model_name TEXT NOT NULL,
  evaluation_result TEXT,  -- JSON
  evaluated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (draft_id) REFERENCES drafts(id) ON DELETE CASCADE,
  FOREIGN KEY (draft_version_id) REFERENCES draft_versions(id) ON DELETE SET NULL
);

-- 发布数据表
CREATE TABLE IF NOT EXISTS publish_data (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  article_id INTEGER NOT NULL,
  platform TEXT,
  publish_time TIMESTAMP,
  data_snapshot TEXT,  -- JSON
  snapshot_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  is_24h_data BOOLEAN DEFAULT 0,
  FOREIGN KEY (article_id) REFERENCES articles(id) ON DELETE CASCADE
);

-- 提示词模板表
CREATE TABLE IF NOT EXISTS prompt_templates (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  version TEXT,
  domain TEXT,
  subtype TEXT,
  content TEXT NOT NULL,
  parent_version_id INTEGER,
  source_article_id INTEGER,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  performance_data TEXT,  -- JSON
  FOREIGN KEY (parent_version_id) REFERENCES prompt_templates(id) ON DELETE SET NULL,
  FOREIGN KEY (source_article_id) REFERENCES articles(id) ON DELETE SET NULL
);

-- 提示词变更历史表
CREATE TABLE IF NOT EXISTS prompt_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  template_id INTEGER NOT NULL,
  changes TEXT,
  diff TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (template_id) REFERENCES prompt_templates(id) ON DELETE CASCADE
);

-- 操作历史表
CREATE TABLE IF NOT EXISTS operation_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  project_id INTEGER NOT NULL,
  action TEXT NOT NULL,
  details TEXT,  -- JSON
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
);

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_sources_project ON sources(project_id);
CREATE INDEX IF NOT EXISTS idx_topics_project ON topics(project_id);
CREATE INDEX IF NOT EXISTS idx_drafts_topic ON drafts(topic_id);
CREATE INDEX IF NOT EXISTS idx_articles_draft ON articles(draft_id);
CREATE INDEX IF NOT EXISTS idx_evaluation_draft ON evaluation_history(draft_id);
CREATE INDEX IF NOT EXISTS idx_publish_article ON publish_data(article_id);
CREATE INDEX IF NOT EXISTS idx_prompt_templates_domain ON prompt_templates(domain);

/**
 * 数据库模块
 * 使用 better-sqlite3 管理 SQLite 数据库
 */

import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import { app } from 'electron';
import { migrateDatabase } from './migrate';

let db: Database.Database | null = null;

/**
 * 获取用户数据目录
 */
function getUserDataPath(): string {
  return app.getPath('userData');
}

/**
 * 初始化数据库
 */
export function initDatabase(): Database.Database {
  if (db) {
    return db;
  }

  const userDataPath = getUserDataPath();
  const dbPath = path.join(userDataPath, 'ai-writer.db');

  // 确保目录存在
  if (!fs.existsSync(userDataPath)) {
    fs.mkdirSync(userDataPath, { recursive: true });
  }

  // 创建数据库连接
  db = new Database(dbPath);

  // 启用外键约束
  db.pragma('foreign_keys = ON');

  // 执行schema初始化
  executeSchemaMigration(db);

  // 执行数据库迁移
  migrateDatabase(db);

  console.log('✓ 数据库已初始化:', dbPath);

  return db;
}

/**
 * 执行数据库schema创建
 */
function executeSchemaMigration(database: Database.Database) {
  const schema = `
    -- 项目表
    CREATE TABLE IF NOT EXISTS projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    -- 信源表
    CREATE TABLE IF NOT EXISTS sources (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER NOT NULL,
      title TEXT,
      content TEXT NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      canvas_position TEXT,
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
    );

    -- 选题表
    CREATE TABLE IF NOT EXISTS topics (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      description TEXT,
      core_value TEXT,
      value_score INTEGER,
      depth_score INTEGER,
      material_completeness INTEGER,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      canvas_position TEXT,
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
    );

    -- 信源-选题关联表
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
      content TEXT NOT NULL,
      text_type TEXT,
      prompt_version TEXT,
      ab_test_group TEXT,
      ab_test_id TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      canvas_position TEXT,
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
      canvas_position TEXT,
      FOREIGN KEY (draft_id) REFERENCES drafts(id) ON DELETE CASCADE
    );

    -- 评估历史表
    CREATE TABLE IF NOT EXISTS evaluation_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      draft_id INTEGER NOT NULL,
      draft_version_id INTEGER,
      model_name TEXT NOT NULL,
      evaluation_result TEXT,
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
      data_snapshot TEXT,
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
      performance_data TEXT,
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
      details TEXT,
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
  `;

  // 执行所有SQL语句
  database.exec(schema);

  console.log('✓ 数据库schema已创建');
}

/**
 * 获取数据库实例
 */
export function getDatabase(): Database.Database {
  if (!db) {
    throw new Error('数据库未初始化，请先调用 initDatabase()');
  }
  return db;
}

/**
 * 关闭数据库连接
 */
export function closeDatabase() {
  if (db) {
    db.close();
    db = null;
    console.log('✓ 数据库连接已关闭');
  }
}

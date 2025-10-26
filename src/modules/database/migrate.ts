/**
 * 数据库迁移工具
 */

import { Database } from 'better-sqlite3';

export function migrateDatabase(db: Database) {
  console.log('🔄 开始数据库迁移...');

  try {
    // 检查sources表是否有source_type列
    const sourcesInfo = db.pragma('table_info(sources)') as any[];
    const hasSourceType = sourcesInfo.some((col: any) => col.name === 'source_type');

    if (!hasSourceType) {
      console.log('📝 迁移sources表...');
      db.exec(`
        ALTER TABLE sources ADD COLUMN source_type TEXT;
        ALTER TABLE sources ADD COLUMN url TEXT;
        ALTER TABLE sources ADD COLUMN author TEXT;
        ALTER TABLE sources ADD COLUMN publish_time TEXT;
        ALTER TABLE sources ADD COLUMN tags TEXT;
        ALTER TABLE sources ADD COLUMN canvas_x REAL;
        ALTER TABLE sources ADD COLUMN canvas_y REAL;
      `);
      console.log('✓ sources表迁移完成');
    }

    // 检查topics表
    const topicsInfo = db.pragma('table_info(topics)') as any[];
    const hasStatus = topicsInfo.some((col: any) => col.name === 'status');

    if (!hasStatus) {
      console.log('📝 迁移topics表...');
      db.exec(`
        ALTER TABLE topics ADD COLUMN status TEXT DEFAULT 'idea';
        ALTER TABLE topics ADD COLUMN priority INTEGER;
        ALTER TABLE topics ADD COLUMN canvas_x REAL;
        ALTER TABLE topics ADD COLUMN canvas_y REAL;
        ALTER TABLE topics ADD COLUMN updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;
      `);
      console.log('✓ topics表迁移完成');
    }

    // 检查drafts表
    const draftsInfo = db.pragma('table_info(drafts)') as any[];
    const hasTitle = draftsInfo.some((col: any) => col.name === 'title');

    if (!hasTitle) {
      console.log('📝 迁移drafts表...');
      db.exec(`
        ALTER TABLE drafts ADD COLUMN title TEXT DEFAULT '';
        ALTER TABLE drafts ADD COLUMN status TEXT DEFAULT 'draft';
        ALTER TABLE drafts ADD COLUMN current_version INTEGER DEFAULT 1;
        ALTER TABLE drafts ADD COLUMN canvas_x REAL;
        ALTER TABLE drafts ADD COLUMN canvas_y REAL;
      `);
      console.log('✓ drafts表迁移完成');
    }

    // 添加版本字段迁移
    const hasVersion = draftsInfo.some((col: any) => col.name === 'version');
    if (!hasVersion) {
      console.log('📝 添加语义化版本字段...');
      db.exec(`
        ALTER TABLE drafts ADD COLUMN version TEXT DEFAULT '1.0';
      `);
      // 将现有的 current_version 转换为语义化版本
      db.exec(`
        UPDATE drafts SET version = current_version || '.0' WHERE version IS NULL OR version = '';
      `);
      console.log('✓ drafts版本字段添加完成');
    }

    // 检查articles表是否有version字段
    const articlesInfo = db.pragma('table_info(articles)') as any[];
    const hasArticleVersion = articlesInfo.some((col: any) => col.name === 'version');

    if (!hasArticleVersion) {
      console.log('📝 添加articles版本字段...');
      db.exec(`
        ALTER TABLE articles ADD COLUMN version TEXT DEFAULT '1.0';
      `);
      console.log('✓ articles版本字段添加完成');
    }

    console.log('✅ 数据库迁移完成');
  } catch (error) {
    console.error('❌ 数据库迁移失败:', error);
    throw error;
  }
}

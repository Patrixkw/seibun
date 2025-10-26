/**
 * 发布数据管理模块
 */

import Database from 'better-sqlite3';
import { getDatabase } from '../database';

export interface PublishData {
  id?: number;
  article_id: number;
  platform: string;
  publish_time: string;
  data_snapshot: string; // JSON string
  snapshot_time?: string;
  is_24h_data: boolean;
}

export interface DataSnapshot {
  impressions: number;
  views: number;
  click_rate: number;
  likes: number;
  comments: number;
  favorites: number;
  new_followers: number;
  shares: number;
  avg_watch_time: number; // 秒
}

export class PublishDataManager {
  constructor(private db: Database.Database) {}

  /**
   * 创建发布数据
   */
  create(data: Omit<PublishData, 'id'>): PublishData {
    const stmt = this.db.prepare(`
      INSERT INTO publish_data (
        article_id, platform, publish_time, data_snapshot,
        snapshot_time, is_24h_data
      ) VALUES (?, ?, ?, ?, ?, ?)
    `);

    const info = stmt.run(
      data.article_id,
      data.platform,
      data.publish_time,
      data.data_snapshot,
      data.snapshot_time || new Date().toISOString(),
      data.is_24h_data ? 1 : 0
    );

    return {
      ...data,
      id: Number(info.lastInsertRowid),
    };
  }

  /**
   * 获取文章的所有发布数据
   */
  getByArticle(articleId: number): PublishData[] {
    const stmt = this.db.prepare(`
      SELECT * FROM publish_data
      WHERE article_id = ?
      ORDER BY snapshot_time DESC
    `);

    return stmt.all(articleId) as PublishData[];
  }

  /**
   * 获取24小时数据
   */
  get24hData(articleId: number): PublishData | null {
    const stmt = this.db.prepare(`
      SELECT * FROM publish_data
      WHERE article_id = ? AND is_24h_data = 1
      LIMIT 1
    `);

    return stmt.get(articleId) as PublishData | null;
  }

  /**
   * 获取最新数据
   */
  getLatestData(articleId: number): PublishData | null {
    const stmt = this.db.prepare(`
      SELECT * FROM publish_data
      WHERE article_id = ?
      ORDER BY snapshot_time DESC
      LIMIT 1
    `);

    return stmt.get(articleId) as PublishData | null;
  }

  /**
   * 更新发布数据
   */
  update(id: number, data: Partial<PublishData>): boolean {
    const fields: string[] = [];
    const values: any[] = [];

    if (data.platform !== undefined) {
      fields.push('platform = ?');
      values.push(data.platform);
    }
    if (data.publish_time !== undefined) {
      fields.push('publish_time = ?');
      values.push(data.publish_time);
    }
    if (data.data_snapshot !== undefined) {
      fields.push('data_snapshot = ?');
      values.push(data.data_snapshot);
    }
    if (data.snapshot_time !== undefined) {
      fields.push('snapshot_time = ?');
      values.push(data.snapshot_time);
    }
    if (data.is_24h_data !== undefined) {
      fields.push('is_24h_data = ?');
      values.push(data.is_24h_data ? 1 : 0);
    }

    if (fields.length === 0) {
      return false;
    }

    values.push(id);

    const stmt = this.db.prepare(`
      UPDATE publish_data
      SET ${fields.join(', ')}
      WHERE id = ?
    `);

    const info = stmt.run(...values);
    return info.changes > 0;
  }

  /**
   * 删除发布数据
   */
  delete(id: number): boolean {
    const stmt = this.db.prepare('DELETE FROM publish_data WHERE id = ?');
    const info = stmt.run(id);
    return info.changes > 0;
  }
}

// 导出函数接口（用于IPC调用）
export function createPublishData(data: Omit<PublishData, 'id'>): PublishData {
  const db = getDatabase();
  const manager = new PublishDataManager(db);
  const result = manager.create(data);

  // 自动触发提示词性能更新
  if (data.is_24h_data) {
    try {
      const { updatePromptPerformanceData } = require('../prompts/performance');
      updatePromptPerformanceData(data.article_id);
    } catch (error) {
      console.error('更新提示词性能失败:', error);
    }
  }

  return result;
}

export function getPublishDataByArticle(articleId: number): PublishData[] {
  const db = getDatabase();
  const manager = new PublishDataManager(db);
  return manager.getByArticle(articleId);
}

export function get24hPublishData(articleId: number): PublishData | null {
  const db = getDatabase();
  const manager = new PublishDataManager(db);
  return manager.get24hData(articleId);
}

export function getLatestPublishData(articleId: number): PublishData | null {
  const db = getDatabase();
  const manager = new PublishDataManager(db);
  return manager.getLatestData(articleId);
}

export function updatePublishData(id: number, data: Partial<PublishData>): boolean {
  const db = getDatabase();
  const manager = new PublishDataManager(db);
  return manager.update(id, data);
}

export function deletePublishData(id: number): boolean {
  const db = getDatabase();
  const manager = new PublishDataManager(db);
  return manager.delete(id);
}

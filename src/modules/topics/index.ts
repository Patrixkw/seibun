/**
 * 选题管理模块
 */

import { getDatabase } from '../database';

export interface Topic {
  id: number;
  project_id: number;
  title: string;
  description?: string;
  status: 'idea' | 'selected' | 'dropped';
  priority?: number;
  canvas_x?: number;
  canvas_y?: number;
  created_at: string;
  updated_at: string;
}

export interface CreateTopicParams {
  project_id: number;
  title: string;
  description?: string;
  status?: 'idea' | 'selected' | 'dropped';
  priority?: number;
  canvas_x?: number;
  canvas_y?: number;
}

export interface UpdateTopicParams {
  id: number;
  title?: string;
  description?: string;
  status?: 'idea' | 'selected' | 'dropped';
  priority?: number;
  canvas_x?: number;
  canvas_y?: number;
}

/**
 * 创建选题
 */
export function createTopic(params: CreateTopicParams): Topic {
  const db = getDatabase();
  const now = new Date().toISOString();

  const stmt = db.prepare(`
    INSERT INTO topics (
      project_id, title, description, status, priority,
      canvas_x, canvas_y, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const result = stmt.run(
    params.project_id,
    params.title,
    params.description || null,
    params.status || 'idea',
    params.priority || null,
    params.canvas_x || null,
    params.canvas_y || null,
    now,
    now
  );

  return getTopicById(result.lastInsertRowid as number)!;
}

/**
 * 获取选题
 */
export function getTopicById(id: number): Topic | undefined {
  const db = getDatabase();
  const stmt = db.prepare('SELECT * FROM topics WHERE id = ?');
  return stmt.get(id) as Topic | undefined;
}

/**
 * 获取项目下所有选题
 */
export function getTopicsByProject(projectId: number): Topic[] {
  const db = getDatabase();
  const stmt = db.prepare('SELECT * FROM topics WHERE project_id = ? ORDER BY created_at DESC');
  return stmt.all(projectId) as Topic[];
}

/**
 * 更新选题
 */
export function updateTopic(params: UpdateTopicParams): boolean {
  const db = getDatabase();
  const now = new Date().toISOString();

  const fields: string[] = [];
  const values: any[] = [];

  if (params.title !== undefined) {
    fields.push('title = ?');
    values.push(params.title);
  }
  if (params.description !== undefined) {
    fields.push('description = ?');
    values.push(params.description);
  }
  if (params.status !== undefined) {
    fields.push('status = ?');
    values.push(params.status);
  }
  if (params.priority !== undefined) {
    fields.push('priority = ?');
    values.push(params.priority);
  }
  if (params.canvas_x !== undefined) {
    fields.push('canvas_x = ?');
    values.push(params.canvas_x);
  }
  if (params.canvas_y !== undefined) {
    fields.push('canvas_y = ?');
    values.push(params.canvas_y);
  }

  if (fields.length === 0) return false;

  fields.push('updated_at = ?');
  values.push(now);
  values.push(params.id);

  const stmt = db.prepare(`UPDATE topics SET ${fields.join(', ')} WHERE id = ?`);
  const result = stmt.run(...values);

  return result.changes > 0;
}

/**
 * 删除选题
 */
export function deleteTopic(id: number): boolean {
  const db = getDatabase();
  const stmt = db.prepare('DELETE FROM topics WHERE id = ?');
  const result = stmt.run(id);
  return result.changes > 0;
}

/**
 * 创建信源-选题关联
 */
export function linkSourceToTopic(sourceId: number, topicId: number): void {
  const db = getDatabase();

  // 检查是否已存在
  const existing = db
    .prepare('SELECT * FROM source_topic_relations WHERE source_id = ? AND topic_id = ?')
    .get(sourceId, topicId);

  if (!existing) {
    db.prepare(
      'INSERT INTO source_topic_relations (source_id, topic_id) VALUES (?, ?)'
    ).run(sourceId, topicId);
  }
}

/**
 * 删除信源-选题关联
 */
export function unlinkSourceFromTopic(sourceId: number, topicId: number): boolean {
  const db = getDatabase();
  const stmt = db.prepare(
    'DELETE FROM source_topic_relations WHERE source_id = ? AND topic_id = ?'
  );
  const result = stmt.run(sourceId, topicId);
  return result.changes > 0;
}

/**
 * 获取选题的关联信源
 */
export function getTopicSources(topicId: number): any[] {
  const db = getDatabase();
  const stmt = db.prepare(`
    SELECT s.* FROM sources s
    INNER JOIN source_topic_relations r ON s.id = r.source_id
    WHERE r.topic_id = ?
    ORDER BY s.created_at DESC
  `);
  return stmt.all(topicId);
}

/**
 * 获取信源的关联选题
 */
export function getSourceTopics(sourceId: number): Topic[] {
  const db = getDatabase();
  const stmt = db.prepare(`
    SELECT t.* FROM topics t
    INNER JOIN source_topic_relations r ON t.id = r.topic_id
    WHERE r.source_id = ?
    ORDER BY t.created_at DESC
  `);
  return stmt.all(sourceId) as Topic[];
}

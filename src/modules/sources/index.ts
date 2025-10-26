/**
 * 信源管理模块
 */

import { getDatabase } from '../database';

export interface Source {
  id: number;
  project_id: number;
  title: string;
  content: string;
  source_type?: string;
  url?: string;
  author?: string;
  publish_time?: string;
  tags?: string;
  canvas_x?: number;
  canvas_y?: number;
  created_at: string;
  updated_at: string;
}

export interface CreateSourceParams {
  project_id: number;
  title: string;
  content: string;
  source_type?: string;
  url?: string;
  author?: string;
  publish_time?: string;
  tags?: string;
  canvas_x?: number;
  canvas_y?: number;
}

export interface UpdateSourceParams {
  id: number;
  title?: string;
  content?: string;
  source_type?: string;
  url?: string;
  author?: string;
  publish_time?: string;
  tags?: string;
  canvas_x?: number;
  canvas_y?: number;
}

/**
 * 创建信源
 */
export function createSource(params: CreateSourceParams): Source {
  const db = getDatabase();
  const now = new Date().toISOString();

  const stmt = db.prepare(`
    INSERT INTO sources (
      project_id, title, content, source_type, url, author,
      publish_time, tags, canvas_x, canvas_y, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const result = stmt.run(
    params.project_id,
    params.title,
    params.content,
    params.source_type || null,
    params.url || null,
    params.author || null,
    params.publish_time || null,
    params.tags || null,
    params.canvas_x || null,
    params.canvas_y || null,
    now,
    now
  );

  return getSourceById(result.lastInsertRowid as number)!;
}

/**
 * 获取信源
 */
export function getSourceById(id: number): Source | undefined {
  const db = getDatabase();
  const stmt = db.prepare('SELECT * FROM sources WHERE id = ?');
  return stmt.get(id) as Source | undefined;
}

/**
 * 获取项目下所有信源
 */
export function getSourcesByProject(projectId: number): Source[] {
  const db = getDatabase();
  const stmt = db.prepare('SELECT * FROM sources WHERE project_id = ? ORDER BY created_at DESC');
  return stmt.all(projectId) as Source[];
}

/**
 * 更新信源
 */
export function updateSource(params: UpdateSourceParams): boolean {
  const db = getDatabase();
  const now = new Date().toISOString();

  const fields: string[] = [];
  const values: any[] = [];

  if (params.title !== undefined) {
    fields.push('title = ?');
    values.push(params.title);
  }
  if (params.content !== undefined) {
    fields.push('content = ?');
    values.push(params.content);
  }
  if (params.source_type !== undefined) {
    fields.push('source_type = ?');
    values.push(params.source_type);
  }
  if (params.url !== undefined) {
    fields.push('url = ?');
    values.push(params.url);
  }
  if (params.author !== undefined) {
    fields.push('author = ?');
    values.push(params.author);
  }
  if (params.publish_time !== undefined) {
    fields.push('publish_time = ?');
    values.push(params.publish_time);
  }
  if (params.tags !== undefined) {
    fields.push('tags = ?');
    values.push(params.tags);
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

  const stmt = db.prepare(`UPDATE sources SET ${fields.join(', ')} WHERE id = ?`);
  const result = stmt.run(...values);

  return result.changes > 0;
}

/**
 * 删除信源
 */
export function deleteSource(id: number): boolean {
  const db = getDatabase();
  const stmt = db.prepare('DELETE FROM sources WHERE id = ?');
  const result = stmt.run(id);
  return result.changes > 0;
}

/**
 * 更新信源画布位置
 */
export function updateSourcePosition(id: number, x: number, y: number): boolean {
  return updateSource({ id, canvas_x: x, canvas_y: y });
}

/**
 * 搜索信源
 */
export function searchSources(projectId: number, keyword: string): Source[] {
  const db = getDatabase();
  const stmt = db.prepare(`
    SELECT * FROM sources
    WHERE project_id = ? AND (
      title LIKE ? OR
      content LIKE ? OR
      tags LIKE ? OR
      author LIKE ?
    )
    ORDER BY created_at DESC
  `);

  const pattern = `%${keyword}%`;
  return stmt.all(projectId, pattern, pattern, pattern, pattern) as Source[];
}

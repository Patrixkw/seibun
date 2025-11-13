/**
 * 成文管理模块
 */

import { getDatabase } from '../database';
import { incrementMinor, incrementMajor } from '../utils/version';
import { getDraftById, updateDraft } from '../drafts';

export interface Article {
  id: number;
  draft_id: number;
  title: string;
  content: string;
  version: string; // 语义化版本，与初稿同步
  finalized_at: string;
  published_at?: string;
  canvas_position?: string; // JSON: {x, y}
}

export interface CreateArticleParams {
  draft_id: number;
  content: string;
  finalized_at?: string;
  published_at?: string;
  canvas_x?: number;
  canvas_y?: number;
}

export interface UpdateArticleParams {
  id: number;
  content?: string;
  published_at?: string;
  canvas_x?: number;
  canvas_y?: number;
  incrementVersion?: 'minor' | 'major'; // 'minor' = 保存(+0.1), 'major' = 定稿(+1.0)
  syncWithDraft?: boolean; // 是否同步更新初稿版本
}

/**
 * 创建成文
 */
export function createArticle(params: CreateArticleParams): Article {
  const db = getDatabase();
  const now = new Date().toISOString();

  // 获取初稿版本并递增大版本（定稿）
  const draft = getDraftById(params.draft_id);
  if (!draft) {
    throw new Error('Draft not found');
  }

  const currentVersion = draft.version || '1.0';
  const newVersion = incrementMajor(currentVersion);

  // 更新初稿版本和状态
  updateDraft({
    id: params.draft_id,
    status: 'completed',
    incrementVersion: 'major',
  });

  const canvasPosition =
    params.canvas_x !== undefined && params.canvas_y !== undefined
      ? JSON.stringify({ x: params.canvas_x, y: params.canvas_y })
      : null;

  const stmt = db.prepare(`
    INSERT INTO articles (
      draft_id, content, version, finalized_at, published_at, canvas_position
    ) VALUES (?, ?, ?, ?, ?, ?)
  `);

  const result = stmt.run(
    params.draft_id,
    params.content,
    newVersion,
    params.finalized_at || now,
    params.published_at || null,
    canvasPosition
  );

  const articleId = result.lastInsertRowid as number;
  return getArticleById(articleId)!;
}

/**
 * 获取成文
 */
export function getArticleById(id: number): Article | undefined {
  const db = getDatabase();
  const stmt = db.prepare(`
    SELECT a.*, d.title as title
    FROM articles a
    INNER JOIN drafts d ON a.draft_id = d.id
    WHERE a.id = ?
  `);
  return stmt.get(id) as Article | undefined;
}

/**
 * 获取项目下所有成文
 */
export function getArticlesByProject(projectId: number): Article[] {
  const db = getDatabase();
  const stmt = db.prepare(`
    SELECT a.*, d.title as title FROM articles a
    INNER JOIN drafts d ON a.draft_id = d.id
    INNER JOIN topics t ON d.topic_id = t.id
    WHERE t.project_id = ?
    ORDER BY a.finalized_at DESC
  `);
  return stmt.all(projectId) as Article[];
}

/**
 * 更新成文
 */
export function updateArticle(params: UpdateArticleParams): boolean {
  const db = getDatabase();

  const article = getArticleById(params.id);
  if (!article) return false;

  const fields: string[] = [];
  const values: any[] = [];

  if (params.content !== undefined) {
    fields.push('content = ?');
    values.push(params.content);

    // 更新成文标题
    if (!article.title) {
      const draft = getDraftById(article.draft_id);
      if (draft?.title) {
        fields.push('title = ?');
        values.push(draft.title);
      }
    }
  }
  if (params.published_at !== undefined) {
    fields.push('published_at = ?');
    values.push(params.published_at);
  }

  // 处理语义化版本更新
  if (params.incrementVersion) {
    const currentVersion = article.version || '1.0';
    let newVersion: string;

    if (params.incrementVersion === 'minor') {
      // 保存操作：小版本+1 (1.0 → 1.1)
      newVersion = incrementMinor(currentVersion);
    } else {
      // 定稿操作：大版本+1 (1.5 → 2.0)
      newVersion = incrementMajor(currentVersion);
    }

    fields.push('version = ?');
    values.push(newVersion);

    // 同步更新初稿内容和版本
    if (params.syncWithDraft !== false) {
      if (params.content !== undefined) {
        // 同步内容到初稿
        updateDraft({
          id: article.draft_id,
          content: params.content,
        });
      }

      // 更新初稿版本
      updateDraft({
        id: article.draft_id,
        incrementVersion: params.incrementVersion,
      });
    }
  }

  if (params.canvas_x !== undefined || params.canvas_y !== undefined) {
    const position = article.canvas_position ? JSON.parse(article.canvas_position) : {};
    if (params.canvas_x !== undefined) position.x = params.canvas_x;
    if (params.canvas_y !== undefined) position.y = params.canvas_y;
    fields.push('canvas_position = ?');
    values.push(JSON.stringify(position));
  }

  if (fields.length === 0) return false;

  values.push(params.id);

  const stmt = db.prepare(`UPDATE articles SET ${fields.join(', ')} WHERE id = ?`);
  const result = stmt.run(...values);

  return result.changes > 0;
}

/**
 * 删除成文
 */
export function deleteArticle(id: number): boolean {
  const db = getDatabase();

  // 删除发布数据
  db.prepare('DELETE FROM publish_data WHERE article_id = ?').run(id);

  // 删除成文
  const stmt = db.prepare('DELETE FROM articles WHERE id = ?');
  const result = stmt.run(id);

  return result.changes > 0;
}

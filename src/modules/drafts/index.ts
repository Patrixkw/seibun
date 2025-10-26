/**
 * 初稿管理模块
 */

import { getDatabase } from '../database';
import { incrementMinor, incrementMajor } from '../utils/version';

export interface Draft {
  id: number;
  topic_id: number;
  title: string;
  content: string;
  status: 'draft' | 'reviewing' | 'revising' | 'completed';
  current_version: number;
  version: string; // 语义化版本，如 '1.0', '1.5', '2.0'
  text_type?: string;
  prompt_version?: string;
  ab_test_group?: string;
  ab_test_id?: string;
  canvas_x?: number;
  canvas_y?: number;
  created_at: string;
  updated_at: string;
}

export interface DraftVersion {
  id: number;
  draft_id: number;
  version_number: number;
  content: string;
  change_summary?: string;
  created_at: string;
}

export interface CreateDraftParams {
  topic_id: number;
  title: string;
  content: string;
  status?: 'draft' | 'reviewing' | 'revising' | 'completed';
  ab_test_group?: string;
  ab_test_id?: string;
  canvas_x?: number;
  canvas_y?: number;
}

export interface UpdateDraftParams {
  id: number;
  title?: string;
  content?: string;
  status?: 'draft' | 'reviewing' | 'revising' | 'completed';
  canvas_x?: number;
  canvas_y?: number;
  createVersion?: boolean;
  changeSummary?: string;
  incrementVersion?: 'minor' | 'major'; // 'minor' = 保存(+0.1), 'major' = 定稿(+1.0)
}

/**
 * 创建初稿
 */
export function createDraft(params: CreateDraftParams): Draft {
  const db = getDatabase();
  const now = new Date().toISOString();

  const stmt = db.prepare(`
    INSERT INTO drafts (
      topic_id, title, content, status, current_version, version,
      ab_test_group, ab_test_id, canvas_x, canvas_y, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const result = stmt.run(
    params.topic_id,
    params.title,
    params.content,
    params.status || 'draft',
    1,
    '1.0', // 初始语义化版本
    params.ab_test_group || null,
    params.ab_test_id || null,
    params.canvas_x || null,
    params.canvas_y || null,
    now,
    now
  );

  const draftId = result.lastInsertRowid as number;

  // 创建初始版本
  db.prepare(`
    INSERT INTO draft_versions (draft_id, version_number, content, created_at)
    VALUES (?, ?, ?, ?)
  `).run(draftId, 1, params.content, now);

  return getDraftById(draftId)!;
}

/**
 * 获取初稿
 */
export function getDraftById(id: number): Draft | undefined {
  const db = getDatabase();
  const stmt = db.prepare('SELECT * FROM drafts WHERE id = ?');
  return stmt.get(id) as Draft | undefined;
}

/**
 * 获取选题的初稿
 */
export function getDraftsByTopic(topicId: number): Draft[] {
  const db = getDatabase();
  const stmt = db.prepare('SELECT * FROM drafts WHERE topic_id = ? ORDER BY created_at DESC');
  return stmt.all(topicId) as Draft[];
}

/**
 * 获取项目下所有初稿
 */
export function getDraftsByProject(projectId: number): Draft[] {
  const db = getDatabase();
  const stmt = db.prepare(`
    SELECT d.* FROM drafts d
    INNER JOIN topics t ON d.topic_id = t.id
    WHERE t.project_id = ?
    ORDER BY d.created_at DESC
  `);
  return stmt.all(projectId) as Draft[];
}

/**
 * 更新初稿
 */
export function updateDraft(params: UpdateDraftParams): boolean {
  const db = getDatabase();
  const now = new Date().toISOString();

  const draft = getDraftById(params.id);
  if (!draft) return false;

  const fields: string[] = [];
  const values: any[] = [];

  if (params.title !== undefined) {
    fields.push('title = ?');
    values.push(params.title);
  }
  if (params.content !== undefined) {
    fields.push('content = ?');
    values.push(params.content);

    // 如果需要创建新版本
    if (params.createVersion) {
      const newVersion = draft.current_version + 1;
      db.prepare(`
        INSERT INTO draft_versions (draft_id, version_number, content, change_summary, created_at)
        VALUES (?, ?, ?, ?, ?)
      `).run(params.id, newVersion, params.content, params.changeSummary || null, now);

      fields.push('current_version = ?');
      values.push(newVersion);
    }
  }

  // 处理语义化版本更新
  if (params.incrementVersion) {
    const currentVersion = draft.version || '1.0';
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
  }

  if (params.status !== undefined) {
    fields.push('status = ?');
    values.push(params.status);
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

  const stmt = db.prepare(`UPDATE drafts SET ${fields.join(', ')} WHERE id = ?`);
  const result = stmt.run(...values);

  return result.changes > 0;
}

/**
 * 删除初稿
 */
export function deleteDraft(id: number): boolean {
  const db = getDatabase();

  // 先删除版本历史
  db.prepare('DELETE FROM draft_versions WHERE draft_id = ?').run(id);

  // 删除评估历史
  db.prepare('DELETE FROM evaluation_history WHERE draft_id = ?').run(id);

  // 删除初稿
  const stmt = db.prepare('DELETE FROM drafts WHERE id = ?');
  const result = stmt.run(id);

  return result.changes > 0;
}

/**
 * 获取初稿的所有版本
 */
export function getDraftVersions(draftId: number): DraftVersion[] {
  const db = getDatabase();
  const stmt = db.prepare(`
    SELECT * FROM draft_versions
    WHERE draft_id = ?
    ORDER BY version_number DESC
  `);
  return stmt.all(draftId) as DraftVersion[];
}

/**
 * 获取特定版本
 */
export function getDraftVersion(draftId: number, versionNumber: number): DraftVersion | undefined {
  const db = getDatabase();
  const stmt = db.prepare(`
    SELECT * FROM draft_versions
    WHERE draft_id = ? AND version_number = ?
  `);
  return stmt.get(draftId, versionNumber) as DraftVersion | undefined;
}

/**
 * 回滚到指定版本
 */
export function revertToVersion(draftId: number, versionNumber: number): boolean {
  const version = getDraftVersion(draftId, versionNumber);
  if (!version) return false;

  return updateDraft({
    id: draftId,
    content: version.content,
    createVersion: true,
    changeSummary: `回滚到版本 ${versionNumber}`,
  });
}

/**
 * 语段高亮系统
 */

import { getDatabase } from '../database';

export interface HighlightedParagraph {
  id: number;
  draft_id: number;
  paragraph_index: number;
  content: string;
  start_offset: number;
  end_offset: number;
  created_at: string;
}

export interface CreateHighlightParams {
  draftId: number;
  paragraphIndex: number;
  content: string;
  startOffset: number;
  endOffset: number;
}

/**
 * 创建高亮语段
 */
export function createHighlight(params: CreateHighlightParams): HighlightedParagraph {
  const db = getDatabase();
  const now = new Date().toISOString();

  const stmt = db.prepare(`
    INSERT INTO highlighted_paragraphs (
      draft_id, paragraph_index, content, start_offset, end_offset, created_at
    ) VALUES (?, ?, ?, ?, ?, ?)
  `);

  const result = stmt.run(
    params.draftId,
    params.paragraphIndex,
    params.content,
    params.startOffset,
    params.endOffset,
    now
  );

  const highlightId = result.lastInsertRowid as number;
  return getHighlightById(highlightId)!;
}

/**
 * 获取高亮语段
 */
export function getHighlightById(id: number): HighlightedParagraph | undefined {
  const db = getDatabase();
  const stmt = db.prepare('SELECT * FROM highlighted_paragraphs WHERE id = ?');
  return stmt.get(id) as HighlightedParagraph | undefined;
}

/**
 * 获取初稿的所有高亮语段
 */
export function getHighlightsByDraft(draftId: number): HighlightedParagraph[] {
  const db = getDatabase();
  const stmt = db.prepare(`
    SELECT * FROM highlighted_paragraphs
    WHERE draft_id = ?
    ORDER BY paragraph_index ASC, start_offset ASC
  `);
  return stmt.all(draftId) as HighlightedParagraph[];
}

/**
 * 获取同堆叠组内所有初稿的高亮语段
 */
export function getHighlightsByStackGroup(stackGroupId: string): Array<{
  highlight: HighlightedParagraph;
  draftProvider?: string;
  draftModelName?: string;
  draftVersion?: string;
}> {
  const db = getDatabase();
  const stmt = db.prepare(`
    SELECT
      hp.*,
      d.model_provider,
      d.model_name,
      d.version as draft_version
    FROM highlighted_paragraphs hp
    INNER JOIN drafts d ON hp.draft_id = d.id
    WHERE d.stack_group_id = ?
    ORDER BY hp.paragraph_index ASC, hp.start_offset ASC
  `);

  const results = stmt.all(stackGroupId) as any[];

  return results.map(row => ({
    highlight: {
      id: row.id,
      draft_id: row.draft_id,
      paragraph_index: row.paragraph_index,
      content: row.content,
      start_offset: row.start_offset,
      end_offset: row.end_offset,
      created_at: row.created_at,
    },
    draftProvider: row.model_provider,
    draftModelName: row.model_name,
    draftVersion: row.draft_version,
  }));
}

/**
 * 删除高亮语段
 */
export function deleteHighlight(id: number): boolean {
  const db = getDatabase();
  const stmt = db.prepare('DELETE FROM highlighted_paragraphs WHERE id = ?');
  const result = stmt.run(id);
  return result.changes > 0;
}

/**
 * 检查语段是否已高亮
 */
export function isHighlighted(draftId: number, paragraphIndex: number, startOffset: number, endOffset: number): boolean {
  const db = getDatabase();
  const stmt = db.prepare(`
    SELECT COUNT(*) as count FROM highlighted_paragraphs
    WHERE draft_id = ? AND paragraph_index = ? AND start_offset = ? AND end_offset = ?
  `);
  const result = stmt.get(draftId, paragraphIndex, startOffset, endOffset) as { count: number };
  return result.count > 0;
}

/**
 * 高亮语段引用管理（用于成文编辑）
 */
export interface ArticleReference {
  id: number;
  article_id: number;
  source_draft_id: number;
  source_paragraph_id: number;
  inserted_position?: number;
  is_inserted: boolean;
  created_at: string;
}

export interface CreateReferenceParams {
  articleId: number;
  sourceDraftId: number;
  sourceParagraphId: number;
  insertedPosition?: number;
  isInserted?: boolean;
}

/**
 * 创建成文引用
 */
export function createArticleReference(params: CreateReferenceParams): ArticleReference {
  const db = getDatabase();
  const now = new Date().toISOString();

  const stmt = db.prepare(`
    INSERT INTO article_references (
      article_id, source_draft_id, source_paragraph_id,
      inserted_position, is_inserted, created_at
    ) VALUES (?, ?, ?, ?, ?, ?)
  `);

  const result = stmt.run(
    params.articleId,
    params.sourceDraftId,
    params.sourceParagraphId,
    params.insertedPosition || null,
    params.isInserted || false,
    now
  );

  const referenceId = result.lastInsertRowid as number;
  return getArticleReferenceById(referenceId)!;
}

/**
 * 获取成文引用
 */
export function getArticleReferenceById(id: number): ArticleReference | undefined {
  const db = getDatabase();
  const stmt = db.prepare('SELECT * FROM article_references WHERE id = ?');
  return stmt.get(id) as ArticleReference | undefined;
}

/**
 * 获取成文的所有引用
 */
export function getReferencesByArticle(articleId: number): ArticleReference[] {
  const db = getDatabase();
  const stmt = db.prepare(`
    SELECT * FROM article_references
    WHERE article_id = ?
    ORDER BY created_at ASC
  `);
  return stmt.all(articleId) as ArticleReference[];
}

/**
 * 更新引用状态
 */
export function updateReferenceStatus(id: number, isInserted: boolean, insertedPosition?: number): boolean {
  const db = getDatabase();
  const stmt = db.prepare(`
    UPDATE article_references
    SET is_inserted = ?, inserted_position = ?
    WHERE id = ?
  `);
  const result = stmt.run(isInserted, insertedPosition || null, id);
  return result.changes > 0;
}

/**
 * 删除成文引用
 */
export function deleteArticleReference(id: number): boolean {
  const db = getDatabase();
  const stmt = db.prepare('DELETE FROM article_references WHERE id = ?');
  const result = stmt.run(id);
  return result.changes > 0;
}
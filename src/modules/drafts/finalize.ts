/**
 * 初稿定稿逻辑
 */

import { createArticle, getArticleById, updateArticle } from '../articles';
import { getDraftById, updateDraft } from './index';
import { getDatabase } from '../database';

/**
 * 定稿操作：初稿 → 成文
 *
 * @param draftId 初稿ID
 * @param canvasPosition 成文在画布上的位置
 * @returns 成文ID
 */
export function finalizeDraft(draftId: number, canvasPosition?: { x: number; y: number }): number {
  const draft = getDraftById(draftId);
  if (!draft) {
    throw new Error('初稿不存在');
  }

  // 检查是否已有成文（再次定稿的情况）
  const existingArticle = getArticleByDraftId(draftId);

  if (existingArticle) {
    // 再次定稿：更新现有成文（大版本更新）
    updateArticle({
      id: existingArticle.id,
      content: draft.content, // 同步最新内容
      incrementVersion: 'major', // 大版本+1
      syncWithDraft: true, // 同步更新初稿版本
      canvas_x: canvasPosition?.x,
      canvas_y: canvasPosition?.y,
    });

    return existingArticle.id;
  } else {
    // 首次定稿：创建新成文
    const article = createArticle({
      draft_id: draftId,
      content: draft.content,
      canvas_x: canvasPosition?.x,
      canvas_y: canvasPosition?.y,
    });

    return article.id;
  }
}

/**
 * 通过初稿ID获取关联的成文
 */
export function getArticleByDraftId(draftId: number) {
  const db = getDatabase();
  const stmt = db.prepare('SELECT * FROM articles WHERE draft_id = ?');
  return stmt.get(draftId);
}

/**
 * 检查初稿是否已定稿
 */
export function isDraftFinalized(draftId: number): boolean {
  return !!getArticleByDraftId(draftId);
}

/**
 * 获取初稿的定稿状态
 */
export function getDraftFinalizeStatus(draftId: number): {
  isFinalized: boolean;
  articleId?: number;
  articleVersion?: string;
} {
  const article = getArticleByDraftId(draftId);
  return {
    isFinalized: !!article,
    articleId: article?.id,
    articleVersion: article?.version,
  };
}
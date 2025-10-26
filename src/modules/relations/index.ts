/**
 * 关系管理模块
 * 处理节点之间的关联关系
 */

import { getDatabase } from '../database';

export interface SourceTopicRelation {
  source_id: number;
  topic_id: number;
}

export interface TopicDraftRelation {
  topic_id: number;
  draft_id: number;
}

export interface DraftArticleRelation {
  draft_id: number;
  article_id: number;
}

/**
 * 获取项目的所有信源-选题关系
 */
export function getSourceTopicRelations(projectId: number): SourceTopicRelation[] {
  const db = getDatabase();
  const stmt = db.prepare(`
    SELECT str.source_id, str.topic_id
    FROM source_topic_relations str
    INNER JOIN sources s ON str.source_id = s.id
    INNER JOIN topics t ON str.topic_id = t.id
    WHERE s.project_id = ? AND t.project_id = ?
  `);
  return stmt.all(projectId, projectId) as SourceTopicRelation[];
}

/**
 * 获取项目的所有选题-初稿关系
 */
export function getTopicDraftRelations(projectId: number): TopicDraftRelation[] {
  const db = getDatabase();
  const stmt = db.prepare(`
    SELECT d.topic_id, d.id as draft_id
    FROM drafts d
    INNER JOIN topics t ON d.topic_id = t.id
    WHERE t.project_id = ?
  `);
  return stmt.all(projectId) as TopicDraftRelation[];
}

/**
 * 获取项目的所有初稿-成文关系
 */
export function getDraftArticleRelations(projectId: number): DraftArticleRelation[] {
  const db = getDatabase();
  const stmt = db.prepare(`
    SELECT a.draft_id, a.id as article_id
    FROM articles a
    INNER JOIN drafts d ON a.draft_id = d.id
    INNER JOIN topics t ON d.topic_id = t.id
    WHERE t.project_id = ?
  `);
  return stmt.all(projectId) as DraftArticleRelation[];
}

/**
 * 获取项目的所有关系（用于画布渲染）
 */
export function getAllRelations(projectId: number) {
  return {
    sourceTopicRelations: getSourceTopicRelations(projectId),
    topicDraftRelations: getTopicDraftRelations(projectId),
    draftArticleRelations: getDraftArticleRelations(projectId),
  };
}

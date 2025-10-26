/**
 * 提示词性能自动追踪
 * 当发布数据录入后，自动更新提示词的性能数据
 */

import { getDatabase } from '../database';
import { updatePromptPerformance, PromptPerformance } from './index';

/**
 * 计算并更新提示词性能数据
 * 在发布数据保存后调用
 */
export function updatePromptPerformanceData(articleId: number): void {
  const db = getDatabase();

  // 1. 从article找到draft_id
  const article = db
    .prepare('SELECT draft_id FROM articles WHERE id = ?')
    .get(articleId) as { draft_id: number } | undefined;

  if (!article?.draft_id) {
    console.warn(`文章 ${articleId} 没有关联的初稿`);
    return;
  }

  // 2. 从draft找到prompt_version
  const draft = db
    .prepare('SELECT prompt_version FROM drafts WHERE id = ?')
    .get(article.draft_id) as { prompt_version: string | null } | undefined;

  if (!draft?.prompt_version) {
    console.warn(`初稿 ${article.draft_id} 没有使用提示词模板`);
    return;
  }

  const promptVersionId = parseInt(draft.prompt_version);
  if (isNaN(promptVersionId)) {
    console.warn(`无效的提示词版本ID: ${draft.prompt_version}`);
    return;
  }

  // 3. 获取所有使用该提示词的文章及其发布数据
  const articlesWithData = db
    .prepare(
      `
    SELECT
      a.id as article_id,
      pd.data_snapshot
    FROM articles a
    INNER JOIN drafts d ON a.draft_id = d.id
    LEFT JOIN publish_data pd ON a.id = pd.article_id AND pd.is_24h_data = 1
    WHERE d.prompt_version = ?
      AND pd.data_snapshot IS NOT NULL
  `
    )
    .all(promptVersionId.toString()) as Array<{
    article_id: number;
    data_snapshot: string;
  }>;

  if (articlesWithData.length === 0) {
    console.log(`提示词 ${promptVersionId} 暂无已发布数据`);
    return;
  }

  // 4. 计算平均性能数据
  let totalReadRate = 0;
  let totalShareRate = 0;
  let totalCollectRate = 0;
  let totalNewFollowers = 0;

  articlesWithData.forEach((item) => {
    try {
      const snapshot = JSON.parse(item.data_snapshot);

      // 计算完读率
      const readRate = snapshot.impressions > 0
        ? (snapshot.views / snapshot.impressions) * 100
        : 0;

      // 计算分享率
      const shareRate = snapshot.views > 0
        ? (snapshot.shares / snapshot.views) * 100
        : 0;

      // 计算收藏率
      const collectRate = snapshot.views > 0
        ? (snapshot.favorites / snapshot.views) * 100
        : 0;

      totalReadRate += readRate;
      totalShareRate += shareRate;
      totalCollectRate += collectRate;
      totalNewFollowers += snapshot.new_followers || 0;
    } catch (error) {
      console.error(`解析文章 ${item.article_id} 的数据失败:`, error);
    }
  });

  const count = articlesWithData.length;
  const performance: PromptPerformance = {
    usage_count: count,
    avg_read_rate: Math.round((totalReadRate / count) * 10) / 10, // 保留1位小数
    avg_share_rate: Math.round((totalShareRate / count) * 10) / 10,
    avg_collect_rate: Math.round((totalCollectRate / count) * 10) / 10,
    avg_new_followers: Math.round(totalNewFollowers / count),
  };

  // 5. 更新提示词性能数据
  const success = updatePromptPerformance(promptVersionId, performance);

  if (success) {
    console.log(`✓ 已更新提示词 ${promptVersionId} 的性能数据:`, performance);
  } else {
    console.error(`更新提示词 ${promptVersionId} 的性能数据失败`);
  }
}

/**
 * 批量更新所有提示词的性能数据
 * 用于数据修复或手动刷新
 */
export function refreshAllPromptPerformance(): void {
  const db = getDatabase();

  // 获取所有使用了提示词的初稿
  const draftsWithPrompts = db
    .prepare('SELECT DISTINCT prompt_version FROM drafts WHERE prompt_version IS NOT NULL')
    .all() as Array<{ prompt_version: string }>;

  console.log(`开始刷新 ${draftsWithPrompts.length} 个提示词的性能数据...`);

  draftsWithPrompts.forEach(({ prompt_version }) => {
    const promptId = parseInt(prompt_version);
    if (!isNaN(promptId)) {
      // 找一个使用该提示词的文章来触发更新
      const article = db
        .prepare(
          `
        SELECT a.id
        FROM articles a
        INNER JOIN drafts d ON a.draft_id = d.id
        WHERE d.prompt_version = ?
        LIMIT 1
      `
        )
        .get(prompt_version) as { id: number } | undefined;

      if (article) {
        updatePromptPerformanceData(article.id);
      }
    }
  });

  console.log('✓ 提示词性能数据刷新完成');
}

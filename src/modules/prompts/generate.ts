/**
 * 从成功案例生成优化的提示词
 */

import { getDatabase } from '../database';
import { aiService } from '../ai/service';
import { getArticleById } from '../articles';
import { getDraftById } from '../drafts';
import { get24hPublishData } from '../publish';
import { getPromptTemplateById, createPromptTemplate } from './index';

/**
 * 基于表现优秀的文章，生成优化版提示词
 */
export async function generatePromptFromArticle(articleId: number): Promise<{
  prompt: string;
  name: string;
  suggestion: string;
}> {
  const db = getDatabase();

  // 1. 获取文章内容
  const article = await getArticleById(articleId);
  if (!article) {
    throw new Error('文章不存在');
  }

  // 2. 获取发布数据
  const publishData = await get24hPublishData(articleId);
  if (!publishData) {
    throw new Error('该文章暂无发布数据');
  }

  const dataSnapshot = JSON.parse(publishData.data_snapshot);

  // 3. 获取原始初稿和提示词
  const draft = await getDraftById(article.draft_id);
  if (!draft) {
    throw new Error('找不到关联的初稿');
  }

  let originalPrompt = '未使用提示词模板';
  if (draft.prompt_version) {
    const promptTemplate = await getPromptTemplateById(parseInt(draft.prompt_version));
    if (promptTemplate) {
      originalPrompt = promptTemplate.content;
    }
  }

  // 4. 构建AI生成提示词
  const aiPrompt = `你是一位资深的AI提示词工程师，请基于以下成功案例，生成一个优化的提示词模板。

# 文章内容
${article.content.substring(0, 2000)}${article.content.length > 2000 ? '...' : ''}

# 发布表现（24小时数据）
平台：${publishData.platform}
曝光量：${dataSnapshot.impressions}
观看数：${dataSnapshot.views}
完读率：${dataSnapshot.views > 0 ? Math.round((dataSnapshot.views / dataSnapshot.impressions) * 100) : 0}%
点赞数：${dataSnapshot.likes}
评论数：${dataSnapshot.comments}
收藏数：${dataSnapshot.favorites}
分享数：${dataSnapshot.shares}
涨粉数：${dataSnapshot.new_followers}

# 原始提示词
${originalPrompt}

# 任务要求
请分析这篇文章的成功要素，生成一个优化的提示词模板。返回JSON格式：

{
  "prompt": "完整的优化后提示词内容...",
  "name": "提示词模板名称（如：商业洞察·数据驱动版）",
  "suggestion": "优化说明（3-5条，说明相比原版改进了什么）"
}

注意：
1. 提示词要保留成功要素（开篇钩子、结构、案例使用等）
2. 提示词要具体可执行，避免空泛描述
3. 适合该领域的其他内容创作
4. 只返回JSON，不要其他内容`;

  try {
    const response = await aiService.generate(aiPrompt);

    // 提取JSON
    let jsonStr = response.trim();
    if (jsonStr.startsWith('```json')) {
      jsonStr = jsonStr.substring(7);
    }
    if (jsonStr.startsWith('```')) {
      jsonStr = jsonStr.substring(3);
    }
    if (jsonStr.endsWith('```')) {
      jsonStr = jsonStr.substring(0, jsonStr.length - 3);
    }

    const result = JSON.parse(jsonStr.trim());
    return result;
  } catch (error) {
    console.error('生成提示词失败:', error);
    throw new Error('AI生成提示词失败');
  }
}

/**
 * 创建优化版提示词并保存
 */
export async function createOptimizedPrompt(
  articleId: number,
  domain: string,
  subtype?: string
): Promise<number> {
  const generated = await generatePromptFromArticle(articleId);

  // 保存新提示词
  const template = createPromptTemplate({
    name: generated.name,
    version: 'v1.0',
    domain,
    subtype,
    content: generated.prompt,
    source_article_id: articleId,
  });

  return template.id!;
}

/**
 * 获取适合生成提示词的文章列表
 * 筛选条件：有发布数据且表现优秀的文章
 */
export function getSuitableArticles(): Array<{
  article_id: number;
  article_title: string;
  views: number;
  read_rate: number;
  engagement_rate: number;
}> {
  const db = getDatabase();

  const sql = `
    SELECT
      a.id as article_id,
      a.content as article_content,
      pd.data_snapshot
    FROM articles a
    LEFT JOIN publish_data pd ON a.id = pd.article_id AND pd.is_24h_data = 1
    WHERE pd.data_snapshot IS NOT NULL
  `;

  const rows = db.prepare(sql).all() as Array<{
    article_id: number;
    article_content: string;
    data_snapshot: string;
  }>;

  const results = rows
    .map((row) => {
      try {
        const snapshot = JSON.parse(row.data_snapshot);
        const readRate = snapshot.impressions > 0
          ? (snapshot.views / snapshot.impressions) * 100
          : 0;
        const engagementRate = snapshot.views > 0
          ? ((snapshot.likes + snapshot.comments + snapshot.favorites + snapshot.shares) /
              snapshot.views) *
            100
          : 0;

        return {
          article_id: row.article_id,
          article_title: row.article_content.substring(0, 50).replace(/\n/g, ' '),
          views: snapshot.views,
          read_rate: Math.round(readRate),
          engagement_rate: Math.round(engagementRate),
        };
      } catch {
        return null;
      }
    })
    .filter((item) => item !== null) as Array<{
    article_id: number;
    article_title: string;
    views: number;
    read_rate: number;
    engagement_rate: number;
  }>;

  // 按观看数排序，返回表现较好的文章
  return results.sort((a, b) => b.views - a.views);
}

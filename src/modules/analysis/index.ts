/**
 * 效果分析报告模块
 * 生成跨文章数据对比和总结
 */

import { getDatabase } from '../database';
import { aiService } from '../ai/service';

export interface ArticlePerformance {
  article_id: number;
  article_title: string;
  platform: string;
  publish_time: string;
  impressions: number;
  views: number;
  click_rate: number;
  likes: number;
  comments: number;
  favorites: number;
  new_followers: number;
  shares: number;
  avg_watch_time: number;
  read_rate: number; // 计算：views/impressions
  engagement_rate: number; // 互动率：(likes+comments+favorites+shares)/views
}

/**
 * 获取所有已发布文章的性能数据
 */
export function getAllArticlePerformance(): ArticlePerformance[] {
  const db = getDatabase();

  const sql = `
    SELECT
      a.id as article_id,
      a.content as article_content,
      pd.platform,
      pd.publish_time,
      pd.data_snapshot,
      pd.snapshot_time
    FROM articles a
    LEFT JOIN publish_data pd ON a.id = pd.article_id
    WHERE pd.id IS NOT NULL
    ORDER BY pd.publish_time DESC
  `;

  const rows = db.prepare(sql).all() as any[];

  return rows.map((row) => {
    const snapshot = JSON.parse(row.data_snapshot);
    const title = row.article_content.substring(0, 50).replace(/\n/g, ' ');

    const readRate = snapshot.impressions > 0
      ? Math.round((snapshot.views / snapshot.impressions) * 100)
      : 0;

    const engagementRate = snapshot.views > 0
      ? Math.round(((snapshot.likes + snapshot.comments + snapshot.favorites + snapshot.shares) / snapshot.views) * 100)
      : 0;

    return {
      article_id: row.article_id,
      article_title: title,
      platform: row.platform,
      publish_time: row.publish_time,
      impressions: snapshot.impressions,
      views: snapshot.views,
      click_rate: snapshot.click_rate,
      likes: snapshot.likes,
      comments: snapshot.comments,
      favorites: snapshot.favorites,
      new_followers: snapshot.new_followers,
      shares: snapshot.shares,
      avg_watch_time: snapshot.avg_watch_time,
      read_rate: readRate,
      engagement_rate: engagementRate,
    };
  });
}

/**
 * 生成效果分析报告
 */
export async function generateAnalysisReport(): Promise<string> {
  const performances = getAllArticlePerformance();

  if (performances.length === 0) {
    throw new Error('暂无发布数据，无法生成分析报告');
  }

  // 计算平均值
  const avgMetrics = {
    impressions: Math.round(performances.reduce((sum, p) => sum + p.impressions, 0) / performances.length),
    views: Math.round(performances.reduce((sum, p) => sum + p.views, 0) / performances.length),
    click_rate: (performances.reduce((sum, p) => sum + p.click_rate, 0) / performances.length).toFixed(2),
    read_rate: Math.round(performances.reduce((sum, p) => sum + p.read_rate, 0) / performances.length),
    engagement_rate: Math.round(performances.reduce((sum, p) => sum + p.engagement_rate, 0) / performances.length),
    avg_watch_time: Math.round(performances.reduce((sum, p) => sum + p.avg_watch_time, 0) / performances.length),
  };

  // 找出表现最好和最差的文章
  const sortedByViews = [...performances].sort((a, b) => b.views - a.views);
  const topPerformer = sortedByViews[0];
  const worstPerformer = sortedByViews[sortedByViews.length - 1];

  // 按平台分组统计
  const platformStats = new Map<string, ArticlePerformance[]>();
  performances.forEach((p) => {
    if (!platformStats.has(p.platform)) {
      platformStats.set(p.platform, []);
    }
    platformStats.get(p.platform)!.push(p);
  });

  const platformSummary = Array.from(platformStats.entries()).map(([platform, articles]) => ({
    platform,
    count: articles.length,
    avg_views: Math.round(articles.reduce((sum, a) => sum + a.views, 0) / articles.length),
    avg_engagement: Math.round(articles.reduce((sum, a) => sum + a.engagement_rate, 0) / articles.length),
  }));

  // 构建AI分析提示词
  const prompt = `你是一位资深的内容运营分析师，请基于以下数据生成一份深度分析报告。

# 整体数据概览
共发布文章：${performances.length}篇
平均曝光量：${avgMetrics.impressions}
平均观看数：${avgMetrics.views}
平均完读率：${avgMetrics.read_rate}%
平均互动率：${avgMetrics.engagement_rate}%
平均观看时长：${avgMetrics.avg_watch_time}秒

# 表现最佳文章
标题：${topPerformer.article_title}
平台：${topPerformer.platform}
观看数：${topPerformer.views}
完读率：${topPerformer.read_rate}%
互动率：${topPerformer.engagement_rate}%

# 表现最差文章
标题：${worstPerformer.article_title}
平台：${worstPerformer.platform}
观看数：${worstPerformer.views}
完读率：${worstPerformer.read_rate}%
互动率：${worstPerformer.engagement_rate}%

# 各平台表现
${platformSummary.map(p => `${p.platform}: ${p.count}篇，平均观看${p.avg_views}，互动率${p.avg_engagement}%`).join('\n')}

# 分析要求
请生成一份Markdown格式的分析报告，包括：

## 1. 整体表现总结
- 核心指标分析
- 与行业标准对比（如果可以推测）

## 2. 关键发现
- 3-5个数据洞察
- 表现好的文章共性
- 表现差的文章问题

## 3. 平台策略建议
- 各平台的内容策略建议
- 发布时机优化

## 4. 下一步行动建议
- 具体可执行的3-5条建议
- 优先级排序

报告要专业、数据驱动、可操作性强。`;

  try {
    const report = await aiService.generate(prompt);
    return report;
  } catch (error) {
    console.error('生成分析报告失败:', error);
    throw new Error('生成分析报告失败');
  }
}

/**
 * 获取按平台分组的统计数据
 */
export function getPlatformStatistics() {
  const performances = getAllArticlePerformance();

  const platformStats = new Map<string, {
    count: number;
    total_views: number;
    total_engagement: number;
    articles: ArticlePerformance[];
  }>();

  performances.forEach((p) => {
    if (!platformStats.has(p.platform)) {
      platformStats.set(p.platform, {
        count: 0,
        total_views: 0,
        total_engagement: 0,
        articles: [],
      });
    }
    const stats = platformStats.get(p.platform)!;
    stats.count++;
    stats.total_views += p.views;
    stats.total_engagement += p.engagement_rate;
    stats.articles.push(p);
  });

  return Array.from(platformStats.entries()).map(([platform, stats]) => ({
    platform,
    count: stats.count,
    avg_views: Math.round(stats.total_views / stats.count),
    avg_engagement: Math.round(stats.total_engagement / stats.count),
    best_article: stats.articles.sort((a, b) => b.views - a.views)[0],
  }));
}

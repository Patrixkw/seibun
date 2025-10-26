/**
 * AI内容诊断模块
 * 基于发布数据分析内容表现，给出优化建议
 */

import { aiService } from '../ai/service';
import { getArticleById } from '../articles';
import { get24hPublishData, getLatestPublishData } from '../publish';

export interface DiagnosisResult {
  overall_score: number;
  strengths: string[];
  weaknesses: string[];
  suggestions: {
    issue: string;
    reason: string;
    solution: string;
    actionable: boolean;
  }[];
  summary: string;
}

/**
 * 生成内容诊断报告
 */
export async function generateDiagnosis(articleId: number): Promise<DiagnosisResult> {
  // 获取文章内容
  const article = await getArticleById(articleId);
  if (!article) {
    throw new Error('文章不存在');
  }

  // 获取发布数据
  const data24h = await get24hPublishData(articleId);
  const latestData = await getLatestPublishData(articleId);

  if (!data24h) {
    throw new Error('暂无发布数据，请先录入24小时数据');
  }

  // 解析数据
  const data24hSnapshot = JSON.parse(data24h.data_snapshot);
  let latestSnapshot = data24hSnapshot;
  if (latestData && latestData.snapshot_time !== data24h.snapshot_time) {
    latestSnapshot = JSON.parse(latestData.data_snapshot);
  }

  // 构建诊断提示词
  const prompt = `你是一位资深的内容运营专家，请基于以下数据分析这篇文章的表现并给出诊断建议。

# 文章内容
${article.content.substring(0, 3000)}${article.content.length > 3000 ? '...' : ''}

# 发布数据
平台：${data24h.platform}
发布时间：${data24h.publish_time}

## 24小时数据
- 曝光量：${data24hSnapshot.impressions}
- 观看数：${data24hSnapshot.views}
- 封面点击率：${data24hSnapshot.click_rate}%
- 点赞数：${data24hSnapshot.likes}
- 评论数：${data24hSnapshot.comments}
- 收藏数：${data24hSnapshot.favorites}
- 涨粉数：${data24hSnapshot.new_followers}
- 分享数：${data24hSnapshot.shares}
- 人均观看时长：${data24hSnapshot.avg_watch_time}秒

${latestData ? `## 最新数据（${latestData.snapshot_time}）
- 累计曝光：${latestSnapshot.impressions}
- 累计观看：${latestSnapshot.views}
- 封面点击率：${latestSnapshot.click_rate}%
- 累计点赞：${latestSnapshot.likes}
- 累计评论：${latestSnapshot.comments}
- 累计收藏：${latestSnapshot.favorites}
- 累计涨粉：${latestSnapshot.new_followers}
- 累计分享：${latestSnapshot.shares}
- 人均观看时长：${latestSnapshot.avg_watch_time}秒
` : ''}

# 诊断要求
请按照以下JSON格式返回诊断结果（只返回JSON，不要其他内容）：

{
  "overall_score": 75,  // 综合评分 0-100
  "strengths": [        // 表现优秀的方面（2-3条）
    "封面点击率8.5%远超预期，标题和封面设计成功"
  ],
  "weaknesses": [       // 表现不佳的方面（2-3条）
    "人均观看时长偏低，内容留存有问题"
  ],
  "suggestions": [      // 具体优化建议（3-5条）
    {
      "issue": "完读率偏低",
      "reason": "推测内容中段过长，缺少小标题分隔",
      "solution": "增加段落间的呼吸感，每500字添加小标题",
      "actionable": true   // 是否可直接操作
    }
  ],
  "summary": "这篇文章在吸引力上表现优秀，但内容留存需要优化..."
}

注意：
1. 根据平台特点给出针对性建议（${data24h.platform}）
2. 基于数据推断问题，避免空泛建议
3. 建议要具体可执行
4. 如果数据整体表现良好，也要找出可优化的点`;

  try {
    const response = await aiService.generate(prompt);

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
    return result as DiagnosisResult;
  } catch (error) {
    console.error('AI诊断失败:', error);
    throw new Error('AI诊断失败，请检查AI服务配置');
  }
}

/**
 * 生成优化方案
 */
export async function generateOptimization(
  articleContent: string,
  issue: string,
  solution: string
): Promise<string> {
  const prompt = `你是一位内容优化专家。请根据以下问题和解决方案，对文章内容提出具体的修改建议。

# 原文内容
${articleContent.substring(0, 2000)}${articleContent.length > 2000 ? '...' : ''}

# 问题
${issue}

# 解决方案
${solution}

# 要求
请给出3-5条具体的修改建议，每条建议包括：
1. 需要修改的位置（第几段或第几节）
2. 具体如何修改
3. 修改后的预期效果

以Markdown列表格式返回，简洁明了。`;

  try {
    return await aiService.generate(prompt);
  } catch (error) {
    console.error('生成优化方案失败:', error);
    throw new Error('生成优化方案失败');
  }
}

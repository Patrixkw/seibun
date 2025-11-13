/**
 * 提示词A/B测试模块
 */

import { getDatabase } from '../database';
import { aiService } from '../ai/service';
import { createTopic } from '../topics';
import { generateAndCreateDraft } from '../drafts/generate';
import { getPromptTemplateById } from './index';

export interface ABTestParams {
  promptAId: number;
  promptBId: number;
  sourceIds: number[];
  topicTitle: string;
  topicDescription?: string;
}

export interface DraftMetrics {
  wordCount: number;
  goldSentenceCount: number;
  paragraphCount: number;
  headingStyle: string; // 'interrogative' | 'declarative' | 'imperative' | 'mixed'
}

export interface ABTestResult {
  versionA: {
    prompt: any;
    draftId: number;
    content: string;
    metrics: DraftMetrics;
  };
  versionB: {
    prompt: any;
    draftId: number;
    content: string;
    metrics: DraftMetrics;
  };
  aiRecommendation: string;
  comparison: string;
}

/**
 * 分析初稿指标
 */
function analyzeDraftMetrics(content: string): DraftMetrics {
  // 字数
  const wordCount = content.length;

  // 金句数量（粗略检测：加粗标记**的句子）
  const goldSentenceCount = (content.match(/\*\*[^*]+\*\*/g) || []).length;

  // 段落数（按空行分割）
  const paragraphs = content.split(/\n\n+/).filter((p) => p.trim().length > 0);
  const paragraphCount = paragraphs.length;

  // 小标题风格检测
  const headings = content.match(/^#+\s+(.+)$/gm) || [];
  let interrogativeCount = 0;
  let declarativeCount = 0;

  headings.forEach((heading) => {
    const text = heading.replace(/^#+\s+/, '');
    if (text.includes('？') || text.includes('?') || /^(为什么|如何|怎么|什么)/.test(text)) {
      interrogativeCount++;
    } else {
      declarativeCount++;
    }
  });

  let headingStyle = 'declarative';
  if (headings.length === 0) {
    headingStyle = 'mixed';
  } else if (interrogativeCount > declarativeCount) {
    headingStyle = 'interrogative';
  } else if (declarativeCount > interrogativeCount) {
    headingStyle = 'declarative';
  } else {
    headingStyle = 'mixed';
  }

  return {
    wordCount,
    goldSentenceCount,
    paragraphCount,
    headingStyle,
  };
}

/**
 * 使用AI对比两个版本
 */
async function aiCompareVersions(
  contentA: string,
  contentB: string,
  metricsA: DraftMetrics,
  metricsB: DraftMetrics
): Promise<{ recommendation: string; comparison: string }> {
  const prompt = `你是一位专业的内容评估专家。请对比以下两个版本的初稿，并给出推荐建议。

版本A：
${contentA.substring(0, 500)}...

版本A指标：
- 字数：${metricsA.wordCount}
- 金句数量：${metricsA.goldSentenceCount}
- 段落数：${metricsA.paragraphCount}
- 小标题风格：${metricsA.headingStyle}

版本B：
${contentB.substring(0, 500)}...

版本B指标：
- 字数：${metricsB.wordCount}
- 金句数量：${metricsB.goldSentenceCount}
- 段落数：${metricsB.paragraphCount}
- 小标题风格：${metricsB.headingStyle}

请分析：
1. 哪个版本更好，为什么？（1-2句话总结推荐）
2. 两个版本各自的优缺点是什么？

请简洁回答，格式如下：
推荐：[A/B]版本更好，因为...
对比：版本A的优点是...，版本B的优点是...`;

  try {
    const response = await aiService.generate(prompt, {
      provider: 'anthropic',
      model: 'claude-3-5-sonnet',
    });

    // 解析AI响应
    const lines = response.split('\n').filter((l) => l.trim());
    let recommendation = '';
    let comparison = '';

    lines.forEach((line) => {
      if (line.startsWith('推荐：') || line.startsWith('推荐:')) {
        recommendation = line.replace(/^推荐[：:]/, '').trim();
      } else if (line.startsWith('对比：') || line.startsWith('对比:')) {
        comparison = line.replace(/^对比[：:]/, '').trim();
      }
    });

    // 如果没有匹配到格式，使用整个响应
    if (!recommendation) {
      const sentences = response.split(/[。！]/);
      recommendation = sentences[0] || '两个版本各有特色，建议根据实际需求选择。';
      comparison = sentences.slice(1).join('。') || response;
    }

    return {
      recommendation,
      comparison: comparison || response,
    };
  } catch (error) {
    console.error('AI对比失败:', error);
    // 返回基于指标的简单对比
    return {
      recommendation:
        metricsA.goldSentenceCount > metricsB.goldSentenceCount
          ? '版本A金句更多，传播性可能更好'
          : '版本B金句更多，传播性可能更好',
      comparison: `版本A共${metricsA.wordCount}字，${metricsA.goldSentenceCount}个金句。版本B共${metricsB.wordCount}字，${metricsB.goldSentenceCount}个金句。`,
    };
  }
}

/**
 * 执行A/B测试
 */
export async function performABTest(params: ABTestParams): Promise<ABTestResult> {
  const db = getDatabase();

  // 获取提示词模板
  const promptA = getPromptTemplateById(params.promptAId);
  const promptB = getPromptTemplateById(params.promptBId);

  if (!promptA || !promptB) {
    throw new Error('提示词模板不存在');
  }

  // 创建测试选题
  const topic = createTopic({
    project_id: 1, // 默认项目
    title: params.topicTitle,
    description: params.topicDescription || '',
  });

  // 关联信源到选题
  const { linkSourceToTopic } = require('../topics');
  for (const sourceId of params.sourceIds) {
    linkSourceToTopic(sourceId, topic.id);
  }

  // 使用两个提示词并行生成初稿
  const [draftIdA, draftIdB] = await Promise.all([
    generateAndCreateDraft({
      topicId: topic.id,
      promptTemplateId: params.promptAId,
      provider: 'anthropic',
      modelProvider: 'anthropic',
      modelName: 'claude-3-5-sonnet',
    }),
    generateAndCreateDraft({
      topicId: topic.id,
      promptTemplateId: params.promptBId,
      provider: 'anthropic',
      modelProvider: 'anthropic',
      modelName: 'claude-3-5-sonnet',
    }),
  ]);

  // 获取生成的初稿内容
  const draftA = db.prepare('SELECT * FROM drafts WHERE id = ?').get(draftIdA) as any;
  const draftB = db.prepare('SELECT * FROM drafts WHERE id = ?').get(draftIdB) as any;

  // 分析指标
  const metricsA = analyzeDraftMetrics(draftA.content);
  const metricsB = analyzeDraftMetrics(draftB.content);

  // AI对比分析
  const { recommendation, comparison } = await aiCompareVersions(
    draftA.content,
    draftB.content,
    metricsA,
    metricsB
  );

  return {
    versionA: {
      prompt: promptA,
      draftId: draftIdA,
      content: draftA.content,
      metrics: metricsA,
    },
    versionB: {
      prompt: promptB,
      draftId: draftIdB,
      content: draftB.content,
      metrics: metricsB,
    },
    aiRecommendation: recommendation,
    comparison,
  };
}

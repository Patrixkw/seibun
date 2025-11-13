/**
 * 多模型评估系统
 */

import { aiService } from '../ai/service';
import { getDatabase } from '../database';

export interface EvaluationDimension {
  contentQuality: number; // 内容质量 0-100
  styleMatch: number; // 风格适配度 0-100
  materialUsage: number; // 素材使用 0-100
  overallScore: number; // 综合评分 0-100
}

export interface EvaluationFeedback {
  strengths: string[]; // 优点
  weaknesses: string[]; // 待优化点
  suggestions: string[]; // 具体建议
  missingInfo: string[]; // 需补充的信息
}

export interface ModelEvaluation {
  modelProvider: string; // 模型提供商
  modelName: string; // 模型名称
  dimensions: EvaluationDimension;
  feedback: EvaluationFeedback;
  evaluatedAt: string;
}

export interface MultiModelEvaluationResult {
  draftId: number;
  evaluations: ModelEvaluation[];
  consensus: string[]; // 共识建议（多个模型都提到的）
  totalDuration: number; // 总耗时（秒）
}

export interface EvaluationHistoryRecord {
  id: number;
  draft_id: number;
  draft_version_id?: number;
  model_name: string;
  evaluation_result: string; // JSON string
  evaluated_at: string;
}

/**
 * 评估提示词模板
 */
const EVALUATION_PROMPT = `你是一位专业的内容评估专家。请对以下文章进行全面评估。

文章内容：
{{content}}

原始选题：
{{topic_title}}
{{topic_description}}

信源素材：
{{sources}}

请从以下维度进行评估（每项0-100分）：
1. 内容质量：论点清晰度、逻辑连贯性、信息准确性
2. 风格适配度：是否符合目标风格、金句质量、叙事节奏
3. 素材使用：信源利用率、数据案例是否充分、是否冗余

请按以下JSON格式返回评估结果：
{
  "dimensions": {
    "contentQuality": 85,
    "styleMatch": 80,
    "materialUsage": 75,
    "overallScore": 80
  },
  "feedback": {
    "strengths": ["优点1", "优点2"],
    "weaknesses": ["待优化1", "待优化2"],
    "suggestions": ["具体建议1", "具体建议2"],
    "missingInfo": ["需补充的信息1", "需补充的信息2"]
  }
}`;

/**
 * 解析AI返回的评估结果
 */
function parseEvaluationResponse(response: string): {
  dimensions: EvaluationDimension;
  feedback: EvaluationFeedback;
} {
  try {
    // 尝试提取JSON（可能包含在markdown代码块中）
    const jsonMatch = response.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error('无法从响应中提取JSON');
    }

    const parsed = JSON.parse(jsonMatch[0]);

    return {
      dimensions: {
        contentQuality: parsed.dimensions?.contentQuality || 0,
        styleMatch: parsed.dimensions?.styleMatch || 0,
        materialUsage: parsed.dimensions?.materialUsage || 0,
        overallScore: parsed.dimensions?.overallScore || 0,
      },
      feedback: {
        strengths: parsed.feedback?.strengths || [],
        weaknesses: parsed.feedback?.weaknesses || [],
        suggestions: parsed.feedback?.suggestions || [],
        missingInfo: parsed.feedback?.missingInfo || [],
      },
    };
  } catch (error) {
    console.error('解析评估结果失败:', error);
    // 返回默认值
    return {
      dimensions: {
        contentQuality: 0,
        styleMatch: 0,
        materialUsage: 0,
        overallScore: 0,
      },
      feedback: {
        strengths: ['解析失败，无法获取评估结果'],
        weaknesses: [],
        suggestions: [],
        missingInfo: [],
      },
    };
  }
}

/**
 * 使用单个模型评估初稿
 */
export async function evaluateDraftWithModel(
  draftId: number,
  modelProvider: string,
  modelName: string
): Promise<ModelEvaluation> {
  const db = getDatabase();

  // 获取初稿内容
  const draft = db.prepare('SELECT * FROM drafts WHERE id = ?').get(draftId) as any;
  if (!draft) {
    throw new Error('初稿不存在');
  }

  // 获取选题信息
  const topic = db.prepare('SELECT * FROM topics WHERE id = ?').get(draft.topic_id) as any;
  if (!topic) {
    throw new Error('选题不存在');
  }

  // 获取信源信息
  const sources = db.prepare(`
    SELECT s.* FROM sources s
    INNER JOIN source_topic_relations str ON s.id = str.source_id
    WHERE str.topic_id = ?
  `).all(draft.topic_id) as any[];

  // 构建评估提示词
  const sourcesText = sources
    .map((s, i) => `信源${i + 1}：\n${s.content}\n`)
    .join('\n');

  const prompt = EVALUATION_PROMPT
    .replace('{{content}}', draft.content)
    .replace('{{topic_title}}', topic.title)
    .replace('{{topic_description}}', topic.description || '')
    .replace('{{sources}}', sourcesText);

  // 调用AI评估
  const response = await aiService.generate(prompt, {
    provider: modelProvider,
    model: modelName,
  });

  // 解析评估结果
  const { dimensions, feedback } = parseEvaluationResponse(response);

  return {
    modelProvider,
    modelName,
    dimensions,
    feedback,
    evaluatedAt: new Date().toISOString(),
  };
}

/**
 * 多模型并行评估
 */
export async function multiModelEvaluate(
  draftId: number,
  models: Array<{ provider: string; modelName: string }>
): Promise<MultiModelEvaluationResult> {
  const startTime = Date.now();

  // 并行调用所有模型评估
  const evaluations = await Promise.all(
    models.map(({ provider, modelName }) =>
      evaluateDraftWithModel(draftId, provider, modelName)
        .catch(error => {
          console.error(`模型 ${provider}/${modelName} 评估失败:`, error);
          // 返回一个标记为失败的评估结果
          return {
            modelProvider: provider,
            modelName: modelName,
            dimensions: {
              contentQuality: 0,
              styleMatch: 0,
              materialUsage: 0,
              overallScore: 0,
            },
            feedback: {
              strengths: [],
              weaknesses: [`评估失败: ${error.message}`],
              suggestions: [],
              missingInfo: [],
            },
            evaluatedAt: new Date().toISOString(),
          } as ModelEvaluation;
        })
    )
  );

  // 提取共识建议（至少2个模型都提到的）
  const consensus = findConsensus(evaluations);

  const endTime = Date.now();
  const totalDuration = (endTime - startTime) / 1000;

  // 保存评估历史
  for (const evaluation of evaluations) {
    saveEvaluationHistory(draftId, evaluation);
  }

  return {
    draftId,
    evaluations,
    consensus,
    totalDuration,
  };
}

/**
 * 查找共识建议
 */
function findConsensus(evaluations: ModelEvaluation[]): string[] {
  if (evaluations.length < 2) return [];

  const allSuggestions: string[] = [];
  evaluations.forEach(ev => {
    allSuggestions.push(...ev.feedback.weaknesses);
    allSuggestions.push(...ev.feedback.suggestions);
  });

  // 简单的关键词匹配（可以改进为更智能的相似度匹配）
  const suggestionCounts = new Map<string, number>();
  allSuggestions.forEach(suggestion => {
    const normalized = suggestion.toLowerCase().trim();
    suggestionCounts.set(normalized, (suggestionCounts.get(normalized) || 0) + 1);
  });

  // 返回至少被2个模型提到的建议
  const consensus: string[] = [];
  suggestionCounts.forEach((count, suggestion) => {
    if (count >= 2) {
      // 找到原始格式的建议
      const original = allSuggestions.find(s => s.toLowerCase().trim() === suggestion);
      if (original) consensus.push(original);
    }
  });

  return consensus;
}

/**
 * 保存评估历史
 */
export function saveEvaluationHistory(
  draftId: number,
  evaluation: ModelEvaluation
): number {
  const db = getDatabase();

  const stmt = db.prepare(`
    INSERT INTO evaluation_history (
      draft_id, model_name, evaluation_result, evaluated_at
    ) VALUES (?, ?, ?, ?)
  `);

  const result = stmt.run(
    draftId,
    `${evaluation.modelProvider}/${evaluation.modelName}`,
    JSON.stringify({
      dimensions: evaluation.dimensions,
      feedback: evaluation.feedback,
    }),
    evaluation.evaluatedAt
  );

  return result.lastInsertRowid as number;
}

/**
 * 获取初稿的评估历史
 */
export function getEvaluationHistory(draftId: number): EvaluationHistoryRecord[] {
  const db = getDatabase();

  const stmt = db.prepare(`
    SELECT * FROM evaluation_history
    WHERE draft_id = ?
    ORDER BY evaluated_at DESC
  `);

  return stmt.all(draftId) as EvaluationHistoryRecord[];
}

/**
 * 获取最新的评估结果
 */
export function getLatestEvaluation(draftId: number): ModelEvaluation | null {
  const history = getEvaluationHistory(draftId);
  if (history.length === 0) return null;

  const latest = history[0];
  const [provider, modelName] = latest.model_name.split('/');
  const parsed = JSON.parse(latest.evaluation_result);

  return {
    modelProvider: provider,
    modelName: modelName,
    dimensions: parsed.dimensions,
    feedback: parsed.feedback,
    evaluatedAt: latest.evaluated_at,
  };
}

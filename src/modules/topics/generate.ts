/**
 * 选题生成引擎
 */

import { aiService } from '../ai/service';
import { getDatabase } from '../database';
import { getSourceById, getSourcesByProject } from '../sources';

export interface GenerateTopicOptions {
  sourceIds?: number[];
  projectId?: number;
  promptTemplateId?: number;
  topicType?: string;
  tone?: string;
  customInstructions?: string;
  provider?: string;
  modelProvider?: string;
  modelName?: string;
  stackGroupId?: string; // 用于多模型并行生成时的分组
  generationOrder?: number; // 生成顺序
}

/**
 * 获取提示词模板内容
 */
function getPromptContent(templateId?: number): string {
  if (!templateId) {
    return getDefaultPrompt();
  }

  const db = getDatabase();
  const stmt = db.prepare('SELECT content FROM prompt_templates WHERE id = ?');
  const template = stmt.get(templateId) as { content: string } | undefined;

  return template ? template.content : getDefaultPrompt();
}

/**
 * 获取默认提示词
 */
function getDefaultPrompt(): string {
  return `你是一个专业的内容策划师。请基于给定的信源，生成高质量的选题方向。

信源内容：
{{sources}}

要求：
1. 找出人性钩子（痛点、好奇、争议、热点等）
2. 确保有足够的信息支撑
3. 评估传播价值和受众面
4. 给具体、可操作的角度
5. {{tone_instruction}}
6. {{custom_instructions}}

请生成3-5个选题，每个选题包含：
- 标题（简洁有力）
- 核心价值（100字内）
- 价值评分（1-5分）
- 深度评分（1-5分）
- 素材完备度（1-5分）
- 建议补充信息（可选）

格式：
## 选题1：标题
**核心价值**：...
**价值评分**：★☆☆☆☆
**深度评分**：★★☆☆☆
**素材完备度**：★★★☆☆
**建议补充**：...（可选）`;
}

/**
 * 生成选题
 */
export async function generateTopic(options: GenerateTopicOptions): Promise<string> {
  const db = getDatabase();

  // 获取信源
  let sources;
  if (options.sourceIds && options.sourceIds.length > 0) {
    sources = options.sourceIds.map(id => getSourceById(id)).filter(Boolean);
  } else if (options.projectId) {
    sources = getSourcesByProject(options.projectId);
  } else {
    throw new Error('必须提供sourceIds或projectId');
  }

  if (sources.length === 0) {
    throw new Error('没有找到相关信源');
  }

  // 构建信源文本
  const sourcesText = sources
    .map(
      (s: any, i: number) =>
        `## 信源 ${i + 1}: ${s.title}${s.author ? ` (${s.author})` : ''}
${s.content}`
    )
    .join('\n\n---\n\n');

  // 获取提示词模板
  let promptTemplate = getPromptContent(options.promptTemplateId);

  // 语气说明
  const toneInstruction = options.tone ? `风格要求：${options.tone}` : '';

  // 自定义指令
  const customInstructions = options.customInstructions || '';

  // 替换变量
  const prompt = promptTemplate
    .replace('{{sources}}', sourcesText)
    .replace('{{tone_instruction}}', toneInstruction)
    .replace('{{custom_instructions}}', customInstructions);

  // 调用AI生成
  try {
    const content = await aiService.generate(
      prompt,
      {
        temperature: 0.8,
        maxTokens: 2000,
      },
      options.provider
    );

    return content;
  } catch (error) {
    console.error('生成选题失败:', error);
    throw new Error(`生成失败: ${(error as Error).message}`);
  }
}

/**
 * 解析生成的选题内容
 */
export function parseGeneratedTopics(content: string): Array<{
  title: string;
  description: string;
  valueScore: number;
  depthScore: number;
  materialCompleteness: number;
  suggestions?: string;
}> {
  const topics = [];
  const lines = content.split('\n');
  let currentTopic: any = null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();

    // 匹配标题
    const titleMatch = line.match(/^## 选题\d+：(.+)$/);
    if (titleMatch) {
      if (currentTopic) {
        topics.push(currentTopic);
      }
      currentTopic = {
        title: titleMatch[1],
        description: '',
        valueScore: 3,
        depthScore: 3,
        materialCompleteness: 3,
        suggestions: '',
      };
      continue;
    }

    if (!currentTopic) continue;

    // 匹配核心价值
    const valueMatch = line.match(/^\*\*核心价值\*\*：(.+)$/);
    if (valueMatch) {
      currentTopic.description = valueMatch[1];
      continue;
    }

    // 匹配评分
    const scoreMatch = line.match(/^\*\*(.+?)评分\*\*：([★☆]{5})$/);
    if (scoreMatch) {
      const scoreType = scoreMatch[1];
      const stars = scoreMatch[2];
      const score = (stars.match(/★/g) || []).length;

      if (scoreType.includes('价值')) currentTopic.valueScore = score;
      else if (scoreType.includes('深度')) currentTopic.depthScore = score;
      else if (scoreType.includes('完备')) currentTopic.materialCompleteness = score;
      continue;
    }

    // 匹配建议
    const suggestionMatch = line.match(/^\*\*建议补充\*\*：(.+)$/);
    if (suggestionMatch) {
      currentTopic.suggestions = suggestionMatch[1];
    }
  }

  if (currentTopic) {
    topics.push(currentTopic);
  }

  return topics;
}

/**
 * 生成选题并保存
 */
export async function generateAndCreateTopic(
  options: GenerateTopicOptions,
  canvasPosition?: { x: number; y: number }
): Promise<number> {
  // 生成内容
  const content = await generateTopic(options);

  // 解析选题
  const topics = parseGeneratedTopics(content);
  if (topics.length === 0) {
    throw new Error('未能解析出有效的选题');
  }

  // 创建第一个选题（后续可以通过UI选择创建更多）
  const topic = topics[0];

  // 创建选题记录
  const db = getDatabase();
  const now = new Date().toISOString();

  const stmt = db.prepare(`
    INSERT INTO topics (
      project_id, title, description, core_value, value_score, depth_score,
      material_completeness, canvas_x, canvas_y, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const result = stmt.run(
    options.projectId || 1, // 默认项目ID
    topic.title,
    topic.description,
    topic.description, // core_value 使用 description
    topic.valueScore,
    topic.depthScore,
    topic.materialCompleteness,
    canvasPosition?.x || null,
    canvasPosition?.y || null,
    now,
    now
  );

  return result.lastInsertRowid as number;
}
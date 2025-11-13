/**
 * 初稿生成引擎
 */

import { aiService } from '../ai/service';
import { getDatabase } from '../database';
import { getTopicById, getTopicSources } from '../topics';

export interface GenerateDraftOptions {
  topicId: number;
  promptTemplateId?: number;
  length?: 'short' | 'medium' | 'long';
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
  return `你是一个专业的内容创作者。请基于给定的选题和信源，撰写一篇高质量的文章初稿。

选题：{{topic_title}}
选题描述：{{topic_description}}

相关信源：
{{sources}}

要求：
1. 文章需要结构清晰，逻辑严密
2. 观点需要有充分的论据支撑
3. 语言流畅，表达准确
4. 适当引用信源中的关键信息和数据
5. 字数控制在 {{length}} 字
6. {{tone_instruction}}
7. {{custom_instructions}}

请直接输出文章正文，使用 Markdown 格式，包含合适的标题层级。`;
}

/**
 * 生成初稿
 */
export async function generateDraft(options: GenerateDraftOptions): Promise<string> {
  const db = getDatabase();

  // 获取选题信息
  const topic = getTopicById(options.topicId);
  if (!topic) {
    throw new Error('选题不存在');
  }

  // 获取关联信源
  const sources = getTopicSources(options.topicId);
  if (sources.length === 0) {
    throw new Error('选题没有关联的信源');
  }

  // 构建信源文本
  const sourcesText = sources
    .map(
      (s: any, i: number) =>
        `## 信源 ${i + 1}: ${s.title}${s.author ? ` (${s.author})` : ''}\n${s.content}`
    )
    .join('\n\n---\n\n');

  // 获取提示词模板
  let promptTemplate = getPromptContent(options.promptTemplateId);

  // 构建长度说明
  const lengthMap = {
    short: '1000-1500',
    medium: '2000-3000',
    long: '3500-4500',
  };
  const lengthStr = options.length ? lengthMap[options.length] : '2000-3000';

  // 构建语气说明
  const toneInstruction = options.tone ? `文风要求：${options.tone}` : '';

  // 自定义指令
  const customInstructions = options.customInstructions || '';

  // 替换变量
  const prompt = promptTemplate
    .replace('{{topic_title}}', topic.title)
    .replace('{{topic_description}}', topic.description || '')
    .replace('{{sources}}', sourcesText)
    .replace('{{length}}', lengthStr)
    .replace('{{tone_instruction}}', toneInstruction)
    .replace('{{custom_instructions}}', customInstructions);

  // 调用AI生成
  try {
    const content = await aiService.generate(
      prompt,
      {
        temperature: 0.7,
        maxTokens: 4000,
      },
      options.provider
    );

    return content;
  } catch (error) {
    console.error('生成初稿失败:', error);
    throw new Error(`生成失败: ${(error as Error).message}`);
  }
}

/**
 * 生成初稿并保存
 */
export async function generateAndCreateDraft(
  options: GenerateDraftOptions,
  canvasPosition?: { x: number; y: number }
): Promise<number> {
  const topic = getTopicById(options.topicId);
  if (!topic) {
    throw new Error('选题不存在');
  }

  // 生成内容
  const content = await generateDraft(options);

  // 创建初稿记录
  const db = getDatabase();
  const now = new Date().toISOString();

  const stmt = db.prepare(`
    INSERT INTO drafts (
      topic_id, title, content, text_type, prompt_version,
      model_provider, model_name, stack_group_id, generation_order,
      canvas_x, canvas_y, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const result = stmt.run(
    options.topicId,
    topic.title, // 使用选题标题作为初稿标题
    content,
    null,
    options.promptTemplateId ? options.promptTemplateId.toString() : null,
    options.modelProvider || null,
    options.modelName || null,
    options.stackGroupId || null,
    options.generationOrder || 0,
    canvasPosition?.x || null,
    canvasPosition?.y || null,
    now,
    now
  );

  const draftId = result.lastInsertRowid as number;

  // 创建初始版本
  db.prepare(`
    INSERT INTO draft_versions (draft_id, version_number, content, created_at)
    VALUES (?, ?, ?, ?)
  `).run(draftId, 1, content, now);

  return draftId;
}

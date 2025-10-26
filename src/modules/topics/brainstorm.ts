/**
 * 头脑风暴引擎
 * 基于信源生成选题
 */

import { aiService } from '../ai/service';
import { getDatabase } from '../database';

export interface BrainstormOptions {
  sourceIds: number[];
  domain?: string;
  subtype?: string;
  count?: number;
  provider?: string;
}

export interface GeneratedTopic {
  title: string;
  description: string;
  priority: number;
}

/**
 * 获取头脑风暴提示词模板
 */
function getBrainstormPromptTemplate(): string {
  const db = getDatabase();
  const stmt = db.prepare(`
    SELECT content FROM prompt_templates
    WHERE name = 'brainstorm'
    ORDER BY created_at DESC
    LIMIT 1
  `);

  const template = stmt.get() as { content: string } | undefined;

  if (template) {
    return template.content;
  }

  // 默认提示词
  return `你是一个专业的内容策划专家。基于给定的信源材料，生成具有价值的选题建议。

信源材料：
{{sources}}

要求：
1. 生成 {{count}} 个选题
2. 每个选题需要有清晰的标题和详细描述
3. 选题要有新意和深度，避免泛泛而谈
4. 考虑目标领域：{{domain}}{{subtype}}
5. 优先级评分（1-5）：基于话题热度、独特性、可行性综合评估

输出格式（JSON数组）：
[
  {
    "title": "选题标题",
    "description": "选题描述，说明核心观点、切入角度、内容框架",
    "priority": 4
  }
]

请直接输出JSON数组，不要包含其他文字。`;
}

/**
 * 生成选题（头脑风暴）
 */
export async function brainstorm(options: BrainstormOptions): Promise<GeneratedTopic[]> {
  const db = getDatabase();

  // 获取信源内容
  const sources = options.sourceIds
    .map((id) => {
      const stmt = db.prepare('SELECT title, content, author FROM sources WHERE id = ?');
      return stmt.get(id);
    })
    .filter(Boolean);

  if (sources.length === 0) {
    throw new Error('未找到有效的信源');
  }

  // 构建信源文本
  const sourcesText = sources
    .map(
      (s: any, i: number) =>
        `## 信源 ${i + 1}: ${s.title}${s.author ? ` (作者: ${s.author})` : ''}\n${s.content}`
    )
    .join('\n\n---\n\n');

  // 获取提示词模板
  let promptTemplate = getBrainstormPromptTemplate();

  // 替换变量
  const count = options.count || 5;
  const domain = options.domain || '通用';
  const subtype = options.subtype ? ` - ${options.subtype}` : '';

  const prompt = promptTemplate
    .replace('{{sources}}', sourcesText)
    .replace('{{count}}', count.toString())
    .replace('{{domain}}', domain)
    .replace('{{subtype}}', subtype);

  // 调用AI生成
  try {
    const response = await aiService.generate(
      prompt,
      {
        temperature: 0.8, // 提高创造性
        maxTokens: 2000,
      },
      options.provider
    );

    // 解析JSON响应
    const cleanResponse = response.trim().replace(/^```json\n?/, '').replace(/\n?```$/, '');
    const topics = JSON.parse(cleanResponse) as GeneratedTopic[];

    return topics;
  } catch (error) {
    console.error('头脑风暴失败:', error);
    throw new Error(`生成选题失败: ${(error as Error).message}`);
  }
}

/**
 * 批量创建选题
 */
export async function brainstormAndCreate(
  projectId: number,
  options: BrainstormOptions,
  canvasPosition?: { x: number; y: number }
): Promise<number[]> {
  const topics = await brainstorm(options);

  const db = getDatabase();
  const now = new Date().toISOString();
  const topicIds: number[] = [];

  topics.forEach((topic, index) => {
    const stmt = db.prepare(`
      INSERT INTO topics (
        project_id, title, description, status, priority,
        canvas_x, canvas_y, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const x = canvasPosition ? canvasPosition.x + index * 320 : null;
    const y = canvasPosition ? canvasPosition.y : null;

    const result = stmt.run(
      projectId,
      topic.title,
      topic.description,
      'idea',
      topic.priority || 3,
      x,
      y,
      now,
      now
    );

    const topicId = result.lastInsertRowid as number;
    topicIds.push(topicId);

    // 创建信源-选题关联
    options.sourceIds.forEach((sourceId) => {
      db.prepare(
        'INSERT INTO source_topic_relations (source_id, topic_id) VALUES (?, ?)'
      ).run(sourceId, topicId);
    });
  });

  return topicIds;
}

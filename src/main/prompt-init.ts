/**
 * 默认提示词初始化
 */

import fs from 'fs';
import path from 'path';
import { getDatabase } from '../modules/database';

export async function initializeDefaultPrompts() {
  const db = getDatabase();

  // 检查是否已有提示词
  const count = db.prepare('SELECT COUNT(*) as count FROM prompt_templates').get() as { count: number };

  if (count.count > 0) {
    console.log('✓ 提示词已存在，跳过初始化');
    return;
  }

  console.log('📝 初始化默认提示词...');

  try {
    // 读取提示词文件
    const businessPromptPath = path.join(__dirname, '../assets/default_prompts/商业洞察.txt');
    const academicPromptPath = path.join(__dirname, '../assets/default_prompts/学术论文.txt');

    const businessPrompt = fs.readFileSync(businessPromptPath, 'utf-8');
    const academicPrompt = fs.readFileSync(academicPromptPath, 'utf-8');

    // 插入数据库
    const insert = db.prepare(`
      INSERT INTO prompt_templates
      (name, version, domain, subtype, content, performance_data)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    insert.run(
      '商业洞察·基础版',
      'v1.0',
      '商业分析',
      '深度洞察',
      businessPrompt,
      JSON.stringify({ usageCount: 0, avgReadRate: 0, avgShareRate: 0, avgCollectRate: 0 })
    );

    insert.run(
      '学术科普·基础版',
      'v1.0',
      '学术科普',
      '论文解读',
      academicPrompt,
      JSON.stringify({ usageCount: 0, avgReadRate: 0, avgShareRate: 0, avgCollectRate: 0 })
    );

    console.log('✓ 默认提示词已初始化');
  } catch (error) {
    console.error('❌ 初始化提示词失败:', error);
  }
}

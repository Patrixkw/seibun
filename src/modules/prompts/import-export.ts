/**
 * 提示词导入导出功能
 */

import fs from 'fs';
import path from 'path';
import { app, dialog } from 'electron';
import {
  getPromptTemplateById,
  createPromptTemplate,
  getAllPromptTemplates,
  PromptTemplate,
} from './index';

export interface PromptPackage {
  packageName: string;
  author: string;
  version: string;
  domain: string;
  description?: string;
  templates: Array<{
    name: string;
    version: string;
    subtype?: string;
    content: string;
    performance?: any;
  }>;
}

/**
 * 导出单个提示词模板
 */
export async function exportPromptTemplate(templateId: number): Promise<string> {
  const template = getPromptTemplateById(templateId);
  if (!template) {
    throw new Error('模板不存在');
  }

  const pkg: PromptPackage = {
    packageName: `${template.name} 提示词包`,
    author: 'User',
    version: '1.0',
    domain: template.domain,
    description: `导出的提示词模板：${template.name}`,
    templates: [
      {
        name: template.name,
        version: template.version || 'v1.0',
        subtype: template.subtype,
        content: template.content,
        performance: template.performance_data
          ? JSON.parse(template.performance_data)
          : undefined,
      },
    ],
  };

  // 选择保存路径
  const result = await dialog.showSaveDialog({
    title: '导出提示词模板',
    defaultPath: path.join(
      app.getPath('documents'),
      `${template.name.replace(/[\\/:*?"<>|]/g, '_')}_prompt.json`
    ),
    filters: [{ name: 'JSON文件', extensions: ['json'] }],
  });

  if (result.canceled || !result.filePath) {
    throw new Error('用户取消导出');
  }

  fs.writeFileSync(result.filePath, JSON.stringify(pkg, null, 2), 'utf-8');
  return result.filePath;
}

/**
 * 导出多个提示词模板
 */
export async function exportPromptTemplates(templateIds: number[]): Promise<string> {
  if (templateIds.length === 0) {
    throw new Error('请选择要导出的模板');
  }

  const templates = templateIds
    .map((id) => getPromptTemplateById(id))
    .filter((t) => t !== undefined) as PromptTemplate[];

  if (templates.length === 0) {
    throw new Error('未找到有效的模板');
  }

  // 使用第一个模板的domain作为包的domain
  const domain = templates[0].domain;

  const pkg: PromptPackage = {
    packageName: `${domain} 提示词包`,
    author: 'User',
    version: '1.0',
    domain,
    description: `包含 ${templates.length} 个提示词模板`,
    templates: templates.map((t) => ({
      name: t.name,
      version: t.version || 'v1.0',
      subtype: t.subtype,
      content: t.content,
      performance: t.performance_data ? JSON.parse(t.performance_data) : undefined,
    })),
  };

  // 选择保存路径
  const result = await dialog.showSaveDialog({
    title: '导出提示词包',
    defaultPath: path.join(
      app.getPath('documents'),
      `${domain.replace(/[\\/:*?"<>|]/g, '_')}_prompts.json`
    ),
    filters: [{ name: 'JSON文件', extensions: ['json'] }],
  });

  if (result.canceled || !result.filePath) {
    throw new Error('用户取消导出');
  }

  fs.writeFileSync(result.filePath, JSON.stringify(pkg, null, 2), 'utf-8');
  return result.filePath;
}

/**
 * 导出所有提示词模板
 */
export async function exportAllPromptTemplates(): Promise<string> {
  const templates = getAllPromptTemplates();

  if (templates.length === 0) {
    throw new Error('没有可导出的模板');
  }

  const pkg: PromptPackage = {
    packageName: '完整提示词库',
    author: 'User',
    version: '1.0',
    domain: '全部',
    description: `包含 ${templates.length} 个提示词模板`,
    templates: templates.map((t) => ({
      name: t.name,
      version: t.version || 'v1.0',
      subtype: t.subtype,
      content: t.content,
      performance: t.performance_data ? JSON.parse(t.performance_data) : undefined,
    })),
  };

  // 选择保存路径
  const result = await dialog.showSaveDialog({
    title: '导出所有提示词',
    defaultPath: path.join(app.getPath('documents'), 'all_prompts.json'),
    filters: [{ name: 'JSON文件', extensions: ['json'] }],
  });

  if (result.canceled || !result.filePath) {
    throw new Error('用户取消导出');
  }

  fs.writeFileSync(result.filePath, JSON.stringify(pkg, null, 2), 'utf-8');
  return result.filePath;
}

/**
 * 导入提示词包
 */
export async function importPromptPackage(): Promise<{
  imported: number;
  skipped: number;
  renamed: number;
}> {
  // 选择文件
  const result = await dialog.showOpenDialog({
    title: '选择提示词包',
    filters: [{ name: 'JSON文件', extensions: ['json'] }],
    properties: ['openFile'],
  });

  if (result.canceled || result.filePaths.length === 0) {
    throw new Error('用户取消导入');
  }

  const filePath = result.filePaths[0];
  const content = fs.readFileSync(filePath, 'utf-8');
  const pkg: PromptPackage = JSON.parse(content);

  // 验证格式
  if (!pkg.templates || !Array.isArray(pkg.templates)) {
    throw new Error('无效的提示词包格式');
  }

  let imported = 0;
  let skipped = 0;
  let renamed = 0;

  // 获取现有模板
  const existingTemplates = getAllPromptTemplates();

  for (const template of pkg.templates) {
    // 检查是否存在同名模板
    const existing = existingTemplates.find(
      (t) =>
        t.name === template.name &&
        t.domain === pkg.domain &&
        t.subtype === template.subtype
    );

    if (existing) {
      // 重命名导入
      const newName = `${template.name} (导入)`;
      try {
        createPromptTemplate({
          name: newName,
          version: template.version,
          domain: pkg.domain,
          subtype: template.subtype,
          content: template.content,
          performance_data: template.performance
            ? JSON.stringify(template.performance)
            : undefined,
        });
        renamed++;
      } catch (error) {
        console.error('导入失败:', error);
        skipped++;
      }
    } else {
      // 直接导入
      try {
        createPromptTemplate({
          name: template.name,
          version: template.version,
          domain: pkg.domain,
          subtype: template.subtype,
          content: template.content,
          performance_data: template.performance
            ? JSON.stringify(template.performance)
            : undefined,
        });
        imported++;
      } catch (error) {
        console.error('导入失败:', error);
        skipped++;
      }
    }
  }

  return { imported, skipped, renamed };
}

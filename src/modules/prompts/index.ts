/**
 * 提示词管理模块
 */

import Database from 'better-sqlite3';
import { getDatabase } from '../database';

export interface PromptTemplate {
  id?: number;
  name: string;
  version?: string;
  domain: string;
  subtype?: string;
  content: string;
  parent_version_id?: number;
  source_article_id?: number;
  created_at?: string;
  performance_data?: string; // JSON string
}

export interface PromptPerformance {
  usage_count: number;
  avg_read_rate: number;
  avg_share_rate: number;
  avg_collect_rate: number;
  avg_new_followers: number;
}

export class PromptManager {
  constructor(private db: Database.Database) {}

  /**
   * 创建提示词模板
   */
  create(template: Omit<PromptTemplate, 'id' | 'created_at'>): PromptTemplate {
    const stmt = this.db.prepare(`
      INSERT INTO prompt_templates (
        name, version, domain, subtype, content,
        parent_version_id, source_article_id, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'))
    `);

    const info = stmt.run(
      template.name,
      template.version || 'v1.0',
      template.domain,
      template.subtype || null,
      template.content,
      template.parent_version_id || null,
      template.source_article_id || null
    );

    return {
      ...template,
      id: Number(info.lastInsertRowid),
      version: template.version || 'v1.0',
      created_at: new Date().toISOString(),
    };
  }

  /**
   * 获取所有提示词模板
   */
  getAll(): PromptTemplate[] {
    const stmt = this.db.prepare(`
      SELECT * FROM prompt_templates
      ORDER BY domain, created_at DESC
    `);
    return stmt.all() as PromptTemplate[];
  }

  /**
   * 按领域获取提示词
   */
  getByDomain(domain: string, subtype?: string): PromptTemplate[] {
    let sql = 'SELECT * FROM prompt_templates WHERE domain = ?';
    const params: any[] = [domain];

    if (subtype) {
      sql += ' AND subtype = ?';
      params.push(subtype);
    }

    sql += ' ORDER BY created_at DESC';

    const stmt = this.db.prepare(sql);
    return stmt.all(...params) as PromptTemplate[];
  }

  /**
   * 获取单个提示词模板
   */
  getById(id: number): PromptTemplate | null {
    const stmt = this.db.prepare('SELECT * FROM prompt_templates WHERE id = ?');
    return (stmt.get(id) as PromptTemplate) || null;
  }

  /**
   * 更新提示词模板
   */
  update(id: number, updates: Partial<PromptTemplate>): boolean {
    const fields: string[] = [];
    const values: any[] = [];

    if (updates.name !== undefined) {
      fields.push('name = ?');
      values.push(updates.name);
    }
    if (updates.version !== undefined) {
      fields.push('version = ?');
      values.push(updates.version);
    }
    if (updates.content !== undefined) {
      fields.push('content = ?');
      values.push(updates.content);
    }
    if (updates.performance_data !== undefined) {
      fields.push('performance_data = ?');
      values.push(updates.performance_data);
    }

    if (fields.length === 0) return false;

    values.push(id);
    const stmt = this.db.prepare(`
      UPDATE prompt_templates
      SET ${fields.join(', ')}
      WHERE id = ?
    `);

    const info = stmt.run(...values);
    return info.changes > 0;
  }

  /**
   * 删除提示词模板
   */
  delete(id: number): boolean {
    const stmt = this.db.prepare('DELETE FROM prompt_templates WHERE id = ?');
    const info = stmt.run(id);
    return info.changes > 0;
  }

  /**
   * 获取提示词性能数据
   */
  getPerformance(templateId: number): PromptPerformance | null {
    const template = this.getById(templateId);
    if (!template || !template.performance_data) {
      return null;
    }

    try {
      return JSON.parse(template.performance_data) as PromptPerformance;
    } catch {
      return null;
    }
  }

  /**
   * 更新提示词性能数据
   */
  updatePerformance(templateId: number, performance: PromptPerformance): boolean {
    return this.update(templateId, {
      performance_data: JSON.stringify(performance),
    });
  }

  /**
   * 获取所有领域
   */
  getAllDomains(): { domain: string; subtypes: string[] }[] {
    const stmt = this.db.prepare(`
      SELECT DISTINCT domain, subtype
      FROM prompt_templates
      ORDER BY domain
    `);

    const rows = stmt.all() as { domain: string; subtype: string | null }[];

    const domainMap = new Map<string, Set<string>>();

    rows.forEach((row) => {
      if (!domainMap.has(row.domain)) {
        domainMap.set(row.domain, new Set());
      }
      if (row.subtype) {
        domainMap.get(row.domain)!.add(row.subtype);
      }
    });

    return Array.from(domainMap.entries()).map(([domain, subtypes]) => ({
      domain,
      subtypes: Array.from(subtypes),
    }));
  }
}

// 导出函数接口
export function createPromptTemplate(template: Omit<PromptTemplate, 'id' | 'created_at'>): PromptTemplate {
  const db = getDatabase();
  const manager = new PromptManager(db);
  return manager.create(template);
}

export function getAllPromptTemplates(): PromptTemplate[] {
  const db = getDatabase();
  const manager = new PromptManager(db);
  return manager.getAll();
}

export function getPromptTemplatesByDomain(domain: string, subtype?: string): PromptTemplate[] {
  const db = getDatabase();
  const manager = new PromptManager(db);
  return manager.getByDomain(domain, subtype);
}

export function getPromptTemplateById(id: number): PromptTemplate | null {
  const db = getDatabase();
  const manager = new PromptManager(db);
  return manager.getById(id);
}

export function updatePromptTemplate(id: number, updates: Partial<PromptTemplate>): boolean {
  const db = getDatabase();
  const manager = new PromptManager(db);
  return manager.update(id, updates);
}

export function deletePromptTemplate(id: number): boolean {
  const db = getDatabase();
  const manager = new PromptManager(db);
  return manager.delete(id);
}

export function getPromptPerformance(templateId: number): PromptPerformance | null {
  const db = getDatabase();
  const manager = new PromptManager(db);
  return manager.getPerformance(templateId);
}

export function updatePromptPerformance(templateId: number, performance: PromptPerformance): boolean {
  const db = getDatabase();
  const manager = new PromptManager(db);
  return manager.updatePerformance(templateId, performance);
}

export function getAllDomains(): { domain: string; subtypes: string[] }[] {
  const db = getDatabase();
  const manager = new PromptManager(db);
  return manager.getAllDomains();
}

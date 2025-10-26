/**
 * 初始化默认项目
 */

import { getDatabase } from '../modules/database';

export function initializeDefaultProject() {
  const db = getDatabase();

  // 检查是否存在项目
  const existingProject = db.prepare('SELECT id FROM projects LIMIT 1').get();

  if (!existingProject) {
    // 创建默认项目
    const stmt = db.prepare(`
      INSERT INTO projects (name, created_at, updated_at)
      VALUES (?, ?, ?)
    `);

    const now = new Date().toISOString();
    stmt.run('默认项目', now, now);

    console.log('✓ 已创建默认项目');
  }
}

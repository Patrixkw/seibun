/**
 * 数据库迁移脚本
 * 删除旧数据库并重新创建
 */

const fs = require('fs');
const path = require('path');
const { app } = require('electron');

// 获取数据库路径
function getDbPath() {
  if (process.platform === 'win32') {
    return path.join(process.env.APPDATA || '', 'seibun', 'ai-writer.db');
  }
  return path.join(require('os').homedir(), '.config', 'seibun', 'ai-writer.db');
}

const dbPath = getDbPath();

console.log('数据库路径:', dbPath);

if (fs.existsSync(dbPath)) {
  try {
    fs.unlinkSync(dbPath);
    console.log('✓ 旧数据库已删除');
  } catch (error) {
    console.error('❌ 无法删除数据库:', error.message);
    console.log('\n请手动删除以下文件后重启应用:');
    console.log(dbPath);
    process.exit(1);
  }
} else {
  console.log('✓ 数据库不存在，无需删除');
}

console.log('\n数据库将在下次启动时自动创建。');
console.log('请重新启动Electron应用。');

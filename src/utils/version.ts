/**
 * 版本管理工具
 */

/**
 * 递增小版本: 1.0 -> 1.1
 */
export function incrementMinor(version: string): string {
  const parts = version.split('.');
  const minor = parseInt(parts[1]) || 0;
  return `${parts[0]}.${minor + 1}`;
}

/**
 * 递增大版本: 1.5 -> 2.0
 */
export function incrementMajor(version: string): string {
  const parts = version.split('.');
  const major = parseInt(parts[0]) || 0;
  return `${major + 1}.0`;
}

/**
 * 初始化版本: 1.0
 */
export function initVersion(): string {
  return '1.0';
}
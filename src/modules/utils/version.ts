/**
 * 语义化版本管理工具
 */

export interface SemanticVersion {
  major: number;
  minor: number;
}

/**
 * 解析版本字符串
 */
export function parseVersion(version: string): SemanticVersion {
  const parts = version.split('.');
  return {
    major: parseInt(parts[0] || '1', 10),
    minor: parseInt(parts[1] || '0', 10),
  };
}

/**
 * 版本转字符串
 */
export function stringifyVersion(version: SemanticVersion): string {
  return `${version.major}.${version.minor}`;
}

/**
 * 递增小版本（保存操作）
 * 1.0 → 1.1, 1.5 → 1.6
 */
export function incrementMinor(version: string): string {
  const v = parseVersion(version);
  v.minor += 1;
  return stringifyVersion(v);
}

/**
 * 递增大版本（定稿操作）
 * 1.5 → 2.0, 2.3 → 3.0
 */
export function incrementMajor(version: string): string {
  const v = parseVersion(version);
  v.major += 1;
  v.minor = 0;
  return stringifyVersion(v);
}

/**
 * 比较版本大小
 * 返回: -1 (v1 < v2), 0 (v1 === v2), 1 (v1 > v2)
 */
export function compareVersions(v1: string, v2: string): number {
  const ver1 = parseVersion(v1);
  const ver2 = parseVersion(v2);

  if (ver1.major !== ver2.major) {
    return ver1.major > ver2.major ? 1 : -1;
  }
  if (ver1.minor !== ver2.minor) {
    return ver1.minor > ver2.minor ? 1 : -1;
  }
  return 0;
}

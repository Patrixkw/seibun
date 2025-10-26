/**
 * 配置管理模块
 */

import fs from 'fs';
import path from 'path';
import { app } from 'electron';
import { safeStorage } from 'electron';

export interface AppConfig {
  models: {
    generation?: {
      provider: string;
      model: string;
      apiKey: string;
    };
    evaluation: Array<{
      provider: string;
      model: string;
      apiKey: string;
      enabled: boolean;
    }>;
  };
  ai?: {
    [provider: string]: {
      provider: string;
      apiKey?: string;
      baseUrl?: string;
      model?: string;
    };
  };
}

const DEFAULT_CONFIG: AppConfig = {
  models: {
    evaluation: [],
  },
};

let config: AppConfig = DEFAULT_CONFIG;

/**
 * 获取配置文件路径
 */
function getConfigPath(): string {
  const userDataPath = app.getPath('userData');
  return path.join(userDataPath, 'config.json');
}

/**
 * 加密API Key
 */
export function encryptApiKey(key: string): string {
  if (safeStorage.isEncryptionAvailable()) {
    const buffer = safeStorage.encryptString(key);
    return buffer.toString('base64');
  }
  // fallback: 简单base64（不安全）
  return Buffer.from(key).toString('base64');
}

/**
 * 解密API Key
 */
export function decryptApiKey(encrypted: string): string {
  if (safeStorage.isEncryptionAvailable()) {
    try {
      const buffer = Buffer.from(encrypted, 'base64');
      return safeStorage.decryptString(buffer);
    } catch (e) {
      // 可能是旧版本的base64，尝试解密
      return Buffer.from(encrypted, 'base64').toString('utf-8');
    }
  }
  return Buffer.from(encrypted, 'base64').toString('utf-8');
}

/**
 * 加载配置
 */
export function loadConfig(): AppConfig {
  const configPath = getConfigPath();

  try {
    if (fs.existsSync(configPath)) {
      const data = fs.readFileSync(configPath, 'utf-8');
      config = JSON.parse(data);
      console.log('✓ 配置已加载');
    } else {
      console.log('✓ 使用默认配置');
    }
  } catch (error) {
    console.error('❌ 加载配置失败:', error);
    config = DEFAULT_CONFIG;
  }

  return config;
}

/**
 * 保存配置
 */
export function saveConfig(newConfig: AppConfig) {
  const configPath = getConfigPath();

  try {
    const userDataPath = app.getPath('userData');
    if (!fs.existsSync(userDataPath)) {
      fs.mkdirSync(userDataPath, { recursive: true });
    }

    fs.writeFileSync(configPath, JSON.stringify(newConfig, null, 2), 'utf-8');
    config = newConfig;
    console.log('✓ 配置已保存');
  } catch (error) {
    console.error('❌ 保存配置失败:', error);
    throw error;
  }
}

/**
 * 获取当前配置
 */
export function getConfig(): AppConfig {
  return config;
}

/**
 * 更新配置
 */
export function updateConfig(updates: Partial<AppConfig>) {
  config = {
    ...config,
    ...updates,
  };
  saveConfig(config);
}

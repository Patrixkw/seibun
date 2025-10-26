/**
 * API密钥管理模块
 */

import { getConfig, saveConfig, encryptApiKey, decryptApiKey } from './index';
import { aiService } from '../ai/service';

export interface ProviderConfig {
  provider: string;
  apiKey?: string;
  baseUrl?: string;
  model?: string;
}

/**
 * 设置API密钥
 */
export function setApiKey(params: ProviderConfig): void {
  const config = getConfig();

  // 确保ai配置对象存在
  if (!config.ai) {
    (config as any).ai = {};
  }

  const ai = (config as any).ai;

  // 清理并加密API Key（去除首尾空格）
  const cleanApiKey = params.apiKey?.trim();
  const encryptedKey = cleanApiKey ? encryptApiKey(cleanApiKey) : undefined;

  // 更新配置
  ai[params.provider] = {
    provider: params.provider,
    apiKey: encryptedKey,
    baseUrl: params.baseUrl,
    model: params.model || ai[params.provider]?.model,
  };

  saveConfig(config);
}

/**
 * 获取API密钥（解密）
 */
export function getApiKey(provider: string): string | undefined {
  const config = getConfig();
  const ai = (config as any).ai;

  if (!ai || !ai[provider] || !ai[provider].apiKey) {
    return undefined;
  }

  return decryptApiKey(ai[provider].apiKey);
}

/**
 * 测试API连接
 */
export async function testConnection(provider: string): Promise<{ success: boolean; message: string }> {
  try {
    const config = getConfig();
    const ai = (config as any).ai;

    if (!ai || !ai[provider]) {
      return { success: false, message: '未配置此Provider' };
    }

    const providerConfig = ai[provider];
    const apiKey = providerConfig.apiKey ? decryptApiKey(providerConfig.apiKey) : undefined;

    // 注册临时provider用于测试
    const testProviderId = `test_${provider}_${Date.now()}`;
    aiService.registerProvider(testProviderId, {
      provider,
      model: providerConfig.model || 'default',
      apiKey,
      ...(providerConfig.baseUrl && { baseUrl: providerConfig.baseUrl }),
    });

    // 发送测试请求
    const response = await aiService.generate(
      'Say "Connection successful" in one word.',
      { maxTokens: 10 },
      testProviderId
    );

    if (response && response.length > 0) {
      return { success: true, message: '连接成功！' };
    } else {
      return { success: false, message: '连接失败：响应为空' };
    }
  } catch (error: any) {
    console.error('测试连接失败:', error);
    return {
      success: false,
      message: `连接失败: ${error.message || '未知错误'}`
    };
  }
}

/**
 * 检测Ollama可用模型
 */
export async function detectOllamaModels(baseUrl: string = 'http://localhost:11434'): Promise<string[]> {
  try {
    const response = await fetch(`${baseUrl}/api/tags`);

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const data = await response.json();

    if (data.models && Array.isArray(data.models)) {
      return data.models.map((m: any) => m.name);
    }

    return [];
  } catch (error: any) {
    console.error('检测Ollama模型失败:', error);
    throw new Error(`无法连接到Ollama: ${error.message}`);
  }
}

/**
 * 获取解密后的配置（用于显示）
 */
export function getDecryptedConfig(provider: string): ProviderConfig | null {
  const config = getConfig();
  const ai = (config as any).ai;

  if (!ai || !ai[provider]) {
    return null;
  }

  const providerConfig = ai[provider];
  return {
    provider: providerConfig.provider,
    apiKey: providerConfig.apiKey ? decryptApiKey(providerConfig.apiKey) : undefined,
    baseUrl: providerConfig.baseUrl,
    model: providerConfig.model,
  };
}

/**
 * 删除API密钥
 */
export function deleteApiKey(provider: string): void {
  const config = getConfig();
  const ai = (config as any).ai;

  if (ai && ai[provider]) {
    delete ai[provider];
    saveConfig(config);
  }
}

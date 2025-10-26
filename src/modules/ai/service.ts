/**
 * AI服务统一入口
 */

import { AIAdapter, AIProvider, AIProviderConfig, GenerateOptions, StreamCallback } from './types';
import { OpenAIAdapter } from './adapters/openai';
import { AnthropicAdapter } from './adapters/anthropic';

export class AIService {
  private adapters: Map<string, AIAdapter> = new Map();
  private defaultProvider: string | null = null;

  /**
   * 注册AI提供商
   */
  registerProvider(name: string, config: AIProviderConfig) {
    let adapter: AIAdapter;

    switch (config.provider.toLowerCase()) {
      case 'openai':
        adapter = new OpenAIAdapter(config);
        break;
      case 'anthropic':
        adapter = new AnthropicAdapter(config);
        break;
      case 'deepseek':
        // DeepSeek兼容OpenAI API
        adapter = new OpenAIAdapter({
          ...config,
          baseUrl: config.baseUrl || 'https://api.deepseek.com/v1',
        });
        break;
      case 'zhipu':
        // 智谱兼容OpenAI API
        adapter = new OpenAIAdapter({
          ...config,
          baseUrl: config.baseUrl || 'https://open.bigmodel.cn/api/paas/v4/chat/completions',
        });
        break;
      case 'moonshot':
        // Moonshot兼容OpenAI API
        adapter = new OpenAIAdapter({
          ...config,
          baseUrl: config.baseUrl || 'https://api.moonshot.cn/v1/chat/completions',
        });
        break;
      case 'siliconflow':
        // 硅基流动兼容OpenAI API
        adapter = new OpenAIAdapter({
          ...config,
          baseUrl: config.baseUrl || 'https://api.siliconflow.cn/v1/chat/completions',
        });
        break;
      case 'ollama':
        // Ollama兼容OpenAI API
        adapter = new OpenAIAdapter({
          ...config,
          baseUrl: config.baseUrl || 'http://localhost:11434/v1/chat/completions',
        });
        break;
      default:
        throw new Error(`不支持的AI提供商: ${config.provider}`);
    }

    this.adapters.set(name, adapter);

    // 如果是第一个注册的，设为默认
    if (!this.defaultProvider) {
      this.defaultProvider = name;
    }

    console.log(`✓ 已注册AI提供商: ${name} (${config.provider})`);
  }

  /**
   * 设置默认提供商
   */
  setDefaultProvider(name: string) {
    if (!this.adapters.has(name)) {
      throw new Error(`未找到提供商: ${name}`);
    }
    this.defaultProvider = name;
  }

  /**
   * 生成文本
   */
  async generate(
    prompt: string,
    options?: GenerateOptions,
    providerName?: string
  ): Promise<string> {
    const provider = providerName || this.defaultProvider;
    if (!provider) {
      throw new Error('未配置AI提供商');
    }

    const adapter = this.adapters.get(provider);
    if (!adapter) {
      throw new Error(`未找到提供商: ${provider}`);
    }

    return adapter.generate(prompt, options);
  }

  /**
   * 流式生成
   */
  async stream(
    prompt: string,
    callback: StreamCallback,
    options?: GenerateOptions,
    providerName?: string
  ): Promise<void> {
    const provider = providerName || this.defaultProvider;
    if (!provider) {
      throw new Error('未配置AI提供商');
    }

    const adapter = this.adapters.get(provider);
    if (!adapter) {
      throw new Error(`未找到提供商: ${provider}`);
    }

    return adapter.stream(prompt, callback, options);
  }

  /**
   * 获取已注册的提供商列表
   */
  getProviders(): string[] {
    return Array.from(this.adapters.keys());
  }

  /**
   * 检查提供商是否已注册
   */
  hasProvider(name: string): boolean {
    return this.adapters.has(name);
  }
}

// 全局单例
export const aiService = new AIService();

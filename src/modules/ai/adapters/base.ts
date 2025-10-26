/**
 * AI适配器基类
 */

import { AIAdapter, GenerateOptions, StreamCallback, AIProviderConfig } from '../types';

export abstract class BaseAIAdapter implements AIAdapter {
  protected config: AIProviderConfig;

  constructor(config: AIProviderConfig) {
    this.config = config;
  }

  abstract generate(prompt: string, options?: GenerateOptions): Promise<string>;

  abstract stream(
    prompt: string,
    callback: StreamCallback,
    options?: GenerateOptions
  ): Promise<void>;

  protected buildHeaders(): Record<string, string> {
    return {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${this.config.apiKey}`,
    };
  }

  protected handleError(error: any): Error {
    if (error.response) {
      return new Error(
        `AI API错误: ${error.response.status} - ${JSON.stringify(error.response.data)}`
      );
    }
    return new Error(`AI调用失败: ${error.message}`);
  }
}

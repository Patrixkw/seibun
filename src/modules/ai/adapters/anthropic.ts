/**
 * Anthropic (Claude) 适配器
 */

import { BaseAIAdapter } from './base';
import { GenerateOptions, StreamCallback } from '../types';

export class AnthropicAdapter extends BaseAIAdapter {
  async generate(prompt: string, options?: GenerateOptions): Promise<string> {
    const url = this.config.baseUrl || 'https://api.anthropic.com/v1/messages';

    const requestBody = {
      model: this.config.model || 'claude-3-5-sonnet-20241022',
      max_tokens: options?.maxTokens ?? 2000,
      messages: [{ role: 'user', content: prompt }],
      ...(options?.systemPrompt && { system: options.systemPrompt }),
      temperature: options?.temperature ?? 0.7,
    };

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          ...this.buildHeaders(),
          'anthropic-version': '2023-06-01',
          'x-api-key': this.config.apiKey,
        },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${await response.text()}`);
      }

      const data = await response.json();
      return data.content[0].text;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  async stream(
    prompt: string,
    callback: StreamCallback,
    options?: GenerateOptions
  ): Promise<void> {
    const url = this.config.baseUrl || 'https://api.anthropic.com/v1/messages';

    const requestBody = {
      model: this.config.model || 'claude-3-5-sonnet-20241022',
      max_tokens: options?.maxTokens ?? 2000,
      messages: [{ role: 'user', content: prompt }],
      ...(options?.systemPrompt && { system: options.systemPrompt }),
      temperature: options?.temperature ?? 0.7,
      stream: true,
    };

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          ...this.buildHeaders(),
          'anthropic-version': '2023-06-01',
          'x-api-key': this.config.apiKey,
        },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${await response.text()}`);
      }

      const reader = response.body?.getReader();
      if (!reader) throw new Error('无法读取响应流');

      const decoder = new TextDecoder();

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value);
        const lines = chunk.split('\n').filter((line) => line.trim() !== '');

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6);

            try {
              const json = JSON.parse(data);
              if (json.type === 'content_block_delta') {
                const content = json.delta?.text;
                if (content) {
                  callback.onChunk(content);
                }
              }
            } catch (e) {
              // 忽略解析错误
            }
          }
        }
      }

      callback.onComplete?.();
    } catch (error) {
      callback.onError?.(this.handleError(error));
      throw this.handleError(error);
    }
  }
}

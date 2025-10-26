/**
 * OpenAI适配器
 */

import { BaseAIAdapter } from './base';
import { GenerateOptions, StreamCallback } from '../types';

export class OpenAIAdapter extends BaseAIAdapter {
  private getEndpointUrl(): string {
    const baseUrl = this.config.baseUrl || 'https://api.openai.com/v1';
    // 如果baseUrl已经包含/chat/completions，直接使用
    if (baseUrl.includes('/chat/completions')) {
      return baseUrl;
    }
    // 否则附加路径
    return `${baseUrl}/chat/completions`;
  }

  async generate(prompt: string, options?: GenerateOptions): Promise<string> {
    const url = this.getEndpointUrl();

    const requestBody = {
      model: this.config.model || 'gpt-4-turbo',
      messages: [
        ...(options?.systemPrompt
          ? [{ role: 'system', content: options.systemPrompt }]
          : []),
        { role: 'user', content: prompt },
      ],
      temperature: options?.temperature ?? 0.7,
      max_tokens: options?.maxTokens ?? 2000,
    };

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: this.buildHeaders(),
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${await response.text()}`);
      }

      const data = await response.json();
      return data.choices[0].message.content;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  async stream(
    prompt: string,
    callback: StreamCallback,
    options?: GenerateOptions
  ): Promise<void> {
    const url = this.getEndpointUrl();

    const requestBody = {
      model: this.config.model || 'gpt-4-turbo',
      messages: [
        ...(options?.systemPrompt
          ? [{ role: 'system', content: options.systemPrompt }]
          : []),
        { role: 'user', content: prompt },
      ],
      temperature: options?.temperature ?? 0.7,
      max_tokens: options?.maxTokens ?? 2000,
      stream: true,
    };

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: this.buildHeaders(),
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
            if (data === '[DONE]') continue;

            try {
              const json = JSON.parse(data);
              const content = json.choices[0]?.delta?.content;
              if (content) {
                callback.onChunk(content);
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

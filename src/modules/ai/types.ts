/**
 * AI模块类型定义
 */

export interface GenerateOptions {
  temperature?: number;
  maxTokens?: number;
  systemPrompt?: string;
}

export interface StreamCallback {
  onChunk: (chunk: string) => void;
  onComplete?: () => void;
  onError?: (error: Error) => void;
}

export interface AIAdapter {
  generate(prompt: string, options?: GenerateOptions): Promise<string>;
  stream(prompt: string, callback: StreamCallback, options?: GenerateOptions): Promise<void>;
}

export interface AIProviderConfig {
  provider: string;
  apiKey: string;
  model: string;
  baseUrl?: string;
}

export type AIProvider =
  | 'openai'
  | 'anthropic'
  | 'deepseek'
  | 'zhipu'
  | 'moonshot'
  | 'siliconflow'
  | 'ollama';

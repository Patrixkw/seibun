/**
 * 多模型并行生成引擎
 */

import { aiService } from './service';
import { generateAndCreateDraft, GenerateDraftOptions } from '../drafts/generate';
import { generateAndCreateTopic, GenerateTopicOptions } from '../topics/generate';

export interface ModelConfig {
  provider: string;
  modelName: string;
  displayName: string;
  speed: number; // 1-5
  cost: number; // 1-5
  quality: number; // 1-5
  enabled: boolean;
}

export interface MultiGenerateOptions {
  sourceIds?: number[]; // 信源ID列表
  topicId?: number; // 选题ID
  selectedModels: string[]; // 选择的模型ID列表 (如: ['anthropic-claude-3-5-sonnet', 'openai-gpt-4-turbo'])
  generateType: 'topic' | 'draft';
  commonOptions: Partial<GenerateTopicOptions | GenerateDraftOptions>;
  canvasPosition?: { x: number; y: number };
}

export interface GenerateTask {
  id: string;
  modelId: string;
  modelConfig: ModelConfig;
  status: 'pending' | 'generating' | 'completed' | 'failed';
  result?: number; // 生成的选题或初稿ID
  error?: string;
  startTime?: Date;
  endTime?: Date;
}

export interface MultiGenerateResult {
  groupId: string; // 堆叠组ID
  tasks: GenerateTask[];
  totalDuration: number; // 总生成时长(秒)
  successCount: number;
  failCount: number;
}

/**
 * 默认模型配置
 */
export const DEFAULT_MODELS: ModelConfig[] = [
  {
    provider: 'anthropic',
    modelName: 'claude-3-5-sonnet',
    displayName: 'Claude 3.5 Sonnet',
    speed: 3,
    cost: 4,
    quality: 5,
    enabled: true,
  },
  {
    provider: 'openai',
    modelName: 'gpt-4-turbo',
    displayName: 'GPT-4 Turbo',
    speed: 3,
    cost: 5,
    quality: 5,
    enabled: true,
  },
  {
    provider: 'deepseek',
    modelName: 'deepseek-v3',
    displayName: 'DeepSeek V3',
    speed: 4,
    cost: 1,
    quality: 4,
    enabled: true,
  },
  {
    provider: 'moonshot',
    modelName: 'kimi',
    displayName: 'Kimi (Moonshot)',
    speed: 3,
    cost: 3,
    quality: 4,
    enabled: true,
  },
  {
    provider: 'siliconflow',
    modelName: 'siliconflow',
    displayName: '硅基流动',
    speed: 4,
    cost: 1,
    quality: 3,
    enabled: true,
  },
];

/**
 * 解析模型ID
 */
export function parseModelId(modelId: string): { provider: string; modelName: string } {
  const [provider, ...nameParts] = modelId.split('-');
  return {
    provider,
    modelName: nameParts.join('-'),
  };
}

/**
 * 获取模型配置
 */
export function getModelConfig(modelId: string): ModelConfig | undefined {
  const { provider, modelName } = parseModelId(modelId);
  return DEFAULT_MODELS.find(
    model => model.provider === provider && model.modelName === modelName
  );
}

/**
 * 多模型并行生成
 */
export async function multiGenerate(options: MultiGenerateOptions): Promise<MultiGenerateResult> {
  const groupId = `group-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  const tasks: GenerateTask[] = [];

  // 创建生成任务
  for (const modelId of options.selectedModels) {
    const modelConfig = getModelConfig(modelId);
    if (!modelConfig || !modelConfig.enabled) {
      continue;
    }

    tasks.push({
      id: `task-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      modelId,
      modelConfig,
      status: 'pending',
    });
  }

  const startTime = new Date();
  let successCount = 0;
  let failCount = 0;

  // 并行执行所有任务
  const promises = tasks.map(async (task) => {
    try {
      task.status = 'generating';
      task.startTime = new Date();

      const { provider, modelName } = parseModelId(task.modelId);

      if (options.generateType === 'draft' && options.topicId) {
        // 生成初稿
        const draftId = await generateAndCreateDraft({
          topicId: options.topicId,
          modelProvider: provider,
          modelName: modelName,
          stackGroupId: groupId,
          generationOrder: tasks.indexOf(task),
          ...options.commonOptions as GenerateDraftOptions,
        } as GenerateDraftOptions, options.canvasPosition);

        task.result = draftId;
        task.status = 'completed';
        successCount++;
      } else if (options.generateType === 'topic' && options.sourceIds) {
        // 生成选题
        const topicId = await generateAndCreateTopic({
          sourceIds: options.sourceIds,
          modelProvider: provider,
          modelName: modelName,
          stackGroupId: groupId,
          generationOrder: tasks.indexOf(task),
          ...options.commonOptions as GenerateTopicOptions,
        } as any, options.canvasPosition);

        task.result = topicId;
        task.status = 'completed';
        successCount++;
      }

      task.endTime = new Date();
    } catch (error) {
      task.status = 'failed';
      task.error = (error as Error).message;
      task.endTime = new Date();
      failCount++;
    }
  });

  await Promise.all(promises);
  const endTime = new Date();
  const totalDuration = (endTime.getTime() - startTime.getTime()) / 1000;

  return {
    groupId,
    tasks,
    totalDuration,
    successCount,
    failCount,
  };
}

/**
 * 估算生成时间和成本
 */
export function estimateGeneration(options: MultiGenerateOptions): {
  estimatedTime: number; // 秒
  estimatedCost: number; // 相对成本
  recommendedModels: string[];
} {
  let maxTime = 0;
  let totalCost = 0;
  const recommendedModels: string[] = [];

  for (const modelId of options.selectedModels) {
    const modelConfig = getModelConfig(modelId);
    if (!modelConfig) continue;

    // 基础时间估算（假设1000字文本）
    const baseTime = 30; // 30秒基础时间
    const timeMultiplier = (6 - modelConfig.speed) / 3; // 速度越快时间越短
    const estimatedTime = baseTime * timeMultiplier;

    maxTime = Math.max(maxTime, estimatedTime);
    totalCost += modelConfig.cost;

    // 推荐评分：性价比高的模型
    const score = (modelConfig.quality * 2 + modelConfig.speed) - modelConfig.cost;
    if (score >= 6) {
      recommendedModels.push(modelId);
    }
  }

  return {
    estimatedTime: maxTime,
    estimatedCost: totalCost / options.selectedModels.length,
    recommendedModels,
  };
}
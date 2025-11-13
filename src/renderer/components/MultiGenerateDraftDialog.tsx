/**
 * 多模型生成初稿对话框
 */

import React, { useState, useEffect } from 'react';
import {
  DEFAULT_MODELS,
  getModelConfig,
  estimateGeneration,
  parseModelId
} from '../../modules/ai/multi-generate';
import './MultiGenerateDraftDialog.css';

interface MultiGenerateDraftDialogProps {
  topicId: number;
  topicTitle: string;
  onClose: () => void;
  onStartGenerate?: (options: any) => void;
  onError?: (error: Error) => void;
}

const MultiGenerateDraftDialog: React.FC<MultiGenerateDraftDialogProps> = ({
  topicId,
  topicTitle,
  onClose,
  onStartGenerate,
  onError,
}) => {
  const [promptTemplates, setPromptTemplates] = useState<any[]>([]);
  const [selectedPromptId, setSelectedPromptId] = useState<number | null>(null);
  const [selectedModels, setSelectedModels] = useState<string[]>([
    'anthropic-claude-3-5-sonnet',
    'openai-gpt-4-turbo'
  ]); // 默认选择两个
  const [length, setLength] = useState<'short' | 'medium' | 'long'>('medium');
  const [tone, setTone] = useState('');
  const [customInstructions, setCustomInstructions] = useState('');
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    // 先加载提示词模板
    loadPromptTemplates();
  }, []);

  const loadPromptTemplates = async () => {
    try {
      // TODO: 实现 API 调用加载提示词模板
      // const templates = await api.prompts.getAll();
      // setPromptTemplates(templates);

      // 临时模拟数据
      const mockTemplates = [
        { id: 1, name: '商业洞察·基础版', domain: '商业分析', subtype: '深度洞察' },
        { id: 2, name: '商业洞察·金句强化版', domain: '商业分析', subtype: '深度洞察' },
        { id: 3, name: '学术科普·基础版', domain: '学术科普', subtype: '论文解读' },
      ];
      setPromptTemplates(mockTemplates);
    } catch (error) {
      console.error('加载提示词失败:', error);
    }
  };

  // 切换模型选择
  const handleModelToggle = (modelId: string) => {
    if (selectedModels.includes(modelId)) {
      // 如果已选择，则取消选择（但至少保留一个）
      if (selectedModels.length > 1) {
        setSelectedModels(selectedModels.filter(id => id !== modelId));
      }
    } else {
      // 如果未选择，则添加到选择列表
      setSelectedModels([...selectedModels, modelId]);
    }
  };

  // 估算生成信息
  const estimateInfo = estimateGeneration({
    selectedModels,
    generateType: 'draft',
    commonOptions: {}
  });

  const handleGenerate = async () => {
    if (selectedModels.length === 0) {
      alert('请至少选择一个生成模型');
      return;
    }

    setGenerating(true);

    const options: any = {
      topicId,
      length,
      promptTemplateId: selectedPromptId,
      selectedModels, // 传递选择的模型列表
      multiModel: true, // 标记为多模型生成
    };

    if (tone.trim()) {
      options.tone = tone.trim();
    }

    if (customInstructions.trim()) {
      options.customInstructions = customInstructions.trim();
    }

    // 异步回调模式
    if (onStartGenerate) {
      onStartGenerate(options);
      onClose();

      // 在后台进行多模型并行生成
      try {
        const { multiGenerate } = await import('../../modules/ai/multi-generate');
        const result = await multiGenerate({
          topicId,
          selectedModels,
          generateType: 'draft',
          commonOptions: options
        });
        console.log('多模型生成完成:', result);
      } catch (error) {
        console.error('多模型生成失败:', error);
        onError?.(error as Error);
      } finally {
        setGenerating(false);
      }
    }
  };

  const lengthOptions = {
    short: { label: '简短 (~1000字)', value: 'short' },
    medium: { label: '中等 (~2000字)', value: 'medium' },
    long: { label: '长篇 (~4000字)', value: 'long' },
  };

  // 速度显示
  const getSpeedDisplay = (speed: number) => {
    return '⚡'.repeat(speed) + '○'.repeat(5 - speed);
  };

  // 成本显示
  const getCostDisplay = (cost: number) => {
    return '$'.repeat(cost) + '○'.repeat(5 - cost);
  };

  // 质量显示
  const getQualityDisplay = (quality: number) => {
    return '⭐'.repeat(quality) + '○'.repeat(5 - quality);
  };

  return (
    <div className="dialog-overlay" onMouseDown={onClose}>
      <div className="dialog-content multi-generate-dialog" onMouseDown={(e) => e.stopPropagation()}>
        <div className="dialog-header">
          <h2>🤖 多模型并行生成初稿</h2>
          <button className="close-button" onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="dialog-body">
          <div className="topic-info">
            <label>选题</label>
            <div className="topic-title-display">{topicTitle}</div>
          </div>

          <div className="form-group">
            <label htmlFor="promptTemplate">提示词模板（可选）</label>
            <select
              id="promptTemplate"
              value={selectedPromptId || ''}
              onChange={(e) => setSelectedPromptId(e.target.value ? Number(e.target.value) : null)}
              style={{ width: '100%', padding: '8px', fontSize: '14px' }}
            >
              <option value="">使用默认提示词</option>
              {promptTemplates.map((template) => (
                <option key={template.id} value={template.id}>
                  {template.name} ({template.domain}
                  {template.subtype && ` · ${template.subtype}`})
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label>📦 选择生成模型 (可多选)</label>
            <div className="models-grid">
              {DEFAULT_MODELS.map((model) => {
                const modelId = `${model.provider}-${model.modelName}`;
                const isSelected = selectedModels.includes(modelId);

                return (
                  <label
                    key={modelId}
                    className={`model-option ${isSelected ? 'selected' : ''}`}
                  >
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => handleModelToggle(modelId)}
                    />
                    <div className="model-info">
                      <div className="model-name">{model.displayName}</div>
                      <div className="model-metrics">
                        <span title="速度">{getSpeedDisplay(model.speed)}</span>
                        <span title="成本">{getCostDisplay(model.cost)}</span>
                        <span title="质量">{getQualityDisplay(model.quality)}</span>
                      </div>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="form-group">
            <label>文章长度</label>
            <div className="radio-group">
              {Object.entries(lengthOptions).map(([key, option]) => (
                <label key={key} className="radio-option">
                  <input
                    type="radio"
                    name="length"
                    value={key}
                    checked={length === key}
                    onChange={(e) => setLength(e.target.value as any)}
                  />
                  <span>{option.label}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="tone">文风（可选）</label>
            <input
              id="tone"
              type="text"
              value={tone}
              onChange={(e) => setTone(e.target.value)}
              placeholder="例如：专业、轻松、学术、通俗易懂..."
            />
          </div>

          <div className="form-group">
            <label htmlFor="customInstructions">自定义指令（可选）</label>
            <textarea
              id="customInstructions"
              value={customInstructions}
              onChange={(e) => setCustomInstructions(e.target.value)}
              placeholder="对生成的初稿有什么特殊要求？例如：重点强调某个观点、包含某些关键词、面向特定受众等..."
              rows={4}
            />
          </div>

          {/* 估算信息 */}
          <div className="estimate-info">
            <h4>📊 生成估算</h4>
            <div className="estimate-stats">
              <div className="stat">
                <span className="label">已选择模型:</span>
                <span className="value">{selectedModels.length}个</span>
              </div>
              <div className="stat">
                <span className="label">预计生成时间:</span>
                <span className="value">{estimateInfo.estimatedTime}秒</span>
              </div>
              <div className="stat">
                <span className="label">预计成本:</span>
                <span className="value">
                  {'$'.repeat(Math.round(estimateInfo.estimatedCost))}
                </span>
              </div>
            </div>
            {estimateInfo.recommendedModels.length > 0 && (
              <div className="recommendation">
                💡 推荐模型：{estimateInfo.recommendedModels.map(id => {
                  const config = getModelConfig(id);
                  return config?.displayName;
                }).filter(Boolean).join(', ')}
              </div>
            )}
          </div>
        </div>

        <div className="dialog-footer">
          <button className="button-secondary" onClick={onClose} disabled={generating}>
            取消
          </button>
          <button
            className="button-primary"
            onClick={handleGenerate}
            disabled={generating || selectedModels.length === 0}
            style={{
              opacity: selectedModels.length === 0 ? 0.5 : 1,
            }}
          >
            {generating
              ? '生成中...'
              : `开始生成 (${selectedModels.length}个模型)`
            }
          </button>
        </div>
      </div>
    </div>
  );
};

export default MultiGenerateDraftDialog;
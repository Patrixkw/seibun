/**
 * AI生成初稿对话框
 */

import React, { useState, useEffect } from 'react';
import { api } from '../api';
import './GenerateDraftDialog.css';

interface GenerateDraftDialogProps {
  topicId: number;
  topicTitle: string;
  onClose: () => void;
  onSuccess?: () => void;
  onStartGenerate?: (options: any) => void; // 新增：开始生成回调
  onError?: (error: Error) => void; // 新增：错误回调
}

const GenerateDraftDialog: React.FC<GenerateDraftDialogProps> = ({
  topicId,
  topicTitle,
  onClose,
  onSuccess,
  onStartGenerate,
  onError,
}) => {
  const [promptTemplates, setPromptTemplates] = useState<any[]>([]);
  const [selectedPromptId, setSelectedPromptId] = useState<number | null>(null);
  const [length, setLength] = useState<'short' | 'medium' | 'long'>('medium');
  const [tone, setTone] = useState('');
  const [customInstructions, setCustomInstructions] = useState('');
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    loadPromptTemplates();
  }, []);

  const loadPromptTemplates = async () => {
    try {
      const templates = await api.prompts.getAll();
      setPromptTemplates(templates);
    } catch (error) {
      console.error('加载提示词失败:', error);
    }
  };

  const handleGenerate = async () => {
    setGenerating(true);

    const options: any = {
      topicId,
      length,
      promptTemplateId: selectedPromptId,
    };

    if (tone.trim()) {
      options.tone = tone.trim();
    }

    if (customInstructions.trim()) {
      options.customInstructions = customInstructions.trim();
    }

    // 如果提供了 onStartGenerate，使用异步回调模式
    if (onStartGenerate) {
      // 立即调用开始生成回调，关闭对话框
      onStartGenerate(options);
      onClose();

      // 异步执行API调用（在后台进行）
      try {
        await api.draft.generateAndCreate(options);
        onSuccess?.();
      } catch (error) {
        console.error('生成初稿失败:', error);
        onError?.(error as Error);
      } finally {
        setGenerating(false);
      }
    } else {
      // 旧的同步模式（向后兼容）
      try {
        await api.draft.generateAndCreate(options);
        onSuccess?.();
        onClose();
      } catch (error) {
        console.error('生成初稿失败:', error);
        alert('生成初稿失败: ' + (error as Error).message);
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

  return (
    <div className="dialog-overlay" onMouseDown={onClose}>
      <div className="dialog-content generate-draft-dialog" onMouseDown={(e) => e.stopPropagation()}>
        <div className="dialog-header">
          <h2>🤖 AI生成初稿</h2>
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

          <div className="info-box">
            <p>💡 提示：AI将基于选题内容和关联的信源生成初稿，生成后可在编辑器中继续修改。</p>
          </div>
        </div>

        <div className="dialog-footer">
          <button className="button-secondary" onClick={onClose} disabled={generating}>
            取消
          </button>
          <button className="button-primary" onClick={handleGenerate} disabled={generating}>
            {generating ? '生成中...' : '开始生成'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default GenerateDraftDialog;

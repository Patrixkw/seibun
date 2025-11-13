/**
 * 提示词A/B测试对话框
 */

import React, { useState, useEffect } from 'react';
import './PromptABTestDialog.css';

const { ipcRenderer } = window.require('electron');

export interface PromptTemplate {
  id: number;
  name: string;
  version: string;
  domain: string;
  subtype?: string;
  content: string;
}

export interface ABTestResult {
  versionA: {
    prompt: PromptTemplate;
    draftId: number;
    content: string;
    metrics: {
      wordCount: number;
      goldSentenceCount: number;
      paragraphCount: number;
      headingStyle: string;
    };
  };
  versionB: {
    prompt: PromptTemplate;
    draftId: number;
    content: string;
    metrics: {
      wordCount: number;
      goldSentenceCount: number;
      paragraphCount: number;
      headingStyle: string;
    };
  };
  aiRecommendation: string;
  comparison: string;
}

export interface PromptABTestDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSaveResult?: (result: ABTestResult) => void;
}

export function PromptABTestDialog({
  isOpen,
  onClose,
  onSaveResult,
}: PromptABTestDialogProps) {
  const [step, setStep] = useState(1); // 1: 配置, 2: 生成中, 3: 结果对比
  const [prompts, setPrompts] = useState<PromptTemplate[]>([]);
  const [sources, setSources] = useState<any[]>([]);
  const [topics, setTopics] = useState<any[]>([]);

  const [promptAId, setPromptAId] = useState<number | null>(null);
  const [promptBId, setPromptBId] = useState<number | null>(null);
  const [selectedSourceIds, setSelectedSourceIds] = useState<number[]>([]);
  const [topicTitle, setTopicTitle] = useState('');
  const [topicDescription, setTopicDescription] = useState('');

  const [generating, setGenerating] = useState(false);
  const [progress, setProgress] = useState('');
  const [result, setResult] = useState<ABTestResult | null>(null);

  useEffect(() => {
    if (isOpen) {
      loadData();
    }
  }, [isOpen]);

  const loadData = async () => {
    try {
      // 加载提示词模板
      const promptsData = await ipcRenderer.invoke('prompts:getAll');
      setPrompts(promptsData || []);

      // 加载信源（项目ID=1）
      const sourcesData = await ipcRenderer.invoke('source:getByProject', 1);
      setSources(sourcesData || []);

      // 加载选题
      const topicsData = await ipcRenderer.invoke('topic:getByProject', 1);
      setTopics(topicsData || []);
    } catch (error) {
      console.error('加载数据失败:', error);
    }
  };

  const toggleSourceSelection = (sourceId: number) => {
    setSelectedSourceIds(prev =>
      prev.includes(sourceId)
        ? prev.filter(id => id !== sourceId)
        : [...prev, sourceId]
    );
  };

  const handleStartTest = async () => {
    if (!promptAId || !promptBId) {
      alert('请选择两个提示词版本');
      return;
    }

    if (selectedSourceIds.length === 0) {
      alert('请至少选择一个信源');
      return;
    }

    if (!topicTitle.trim()) {
      alert('请输入选题标题');
      return;
    }

    setStep(2);
    setGenerating(true);
    setProgress('准备生成...');

    try {
      // 调用后端A/B测试
      const result = await ipcRenderer.invoke('prompts:abTest', {
        promptAId,
        promptBId,
        sourceIds: selectedSourceIds,
        topicTitle,
        topicDescription,
      });

      setResult(result);
      setStep(3);
    } catch (error) {
      console.error('A/B测试失败:', error);
      alert('A/B测试失败: ' + (error as Error).message);
      setStep(1);
    } finally {
      setGenerating(false);
    }
  };

  const handleSaveVersion = (version: 'A' | 'B') => {
    if (!result) return;

    const selectedResult = version === 'A' ? result.versionA : result.versionB;
    alert(`已保存${version}版本到画布\n初稿ID: ${selectedResult.draftId}`);

    if (onSaveResult) {
      onSaveResult(result);
    }

    onClose();
  };

  const handleReset = () => {
    setStep(1);
    setResult(null);
    setProgress('');
  };

  const getHeadingStyleLabel = (style: string) => {
    const styles: Record<string, string> = {
      interrogative: '设问式',
      declarative: '陈述式',
      imperative: '祈使式',
      mixed: '混合式',
    };
    return styles[style] || style;
  };

  if (!isOpen) return null;

  return (
    <div className="prompt-abtest-overlay">
      <div className="prompt-abtest-dialog">
        {/* 标题栏 */}
        <div className="abtest-header">
          <h2>🧪 提示词A/B测试</h2>
          <button className="close-button" onClick={onClose}>
            ✕
          </button>
        </div>

        {/* 步骤指示器 */}
        <div className="abtest-steps">
          <div className={`step-item ${step >= 1 ? 'active' : ''}`}>
            <div className="step-number">1</div>
            <div className="step-label">配置测试</div>
          </div>
          <div className="step-divider"></div>
          <div className={`step-item ${step >= 2 ? 'active' : ''}`}>
            <div className="step-number">2</div>
            <div className="step-label">生成中</div>
          </div>
          <div className="step-divider"></div>
          <div className={`step-item ${step >= 3 ? 'active' : ''}`}>
            <div className="step-number">3</div>
            <div className="step-label">结果对比</div>
          </div>
        </div>

        <div className="abtest-content">
          {/* 步骤1: 配置测试 */}
          {step === 1 && (
            <div className="config-step">
              <div className="config-section">
                <h3>📦 选择提示词版本</h3>
                <div className="prompt-selection">
                  <div className="prompt-select-group">
                    <label>版本A</label>
                    <select
                      value={promptAId || ''}
                      onChange={(e) => setPromptAId(Number(e.target.value))}
                    >
                      <option value="">请选择提示词</option>
                      {prompts.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.domain} - {p.name} {p.version}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="vs-divider">VS</div>

                  <div className="prompt-select-group">
                    <label>版本B</label>
                    <select
                      value={promptBId || ''}
                      onChange={(e) => setPromptBId(Number(e.target.value))}
                    >
                      <option value="">请选择提示词</option>
                      {prompts.map((p) => (
                        <option key={p.id} value={p.id} disabled={p.id === promptAId}>
                          {p.domain} - {p.name} {p.version}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div className="config-section">
                <h3>📚 选择测试信源</h3>
                <div className="source-list">
                  {sources.map((source) => (
                    <label key={source.id} className="source-checkbox">
                      <input
                        type="checkbox"
                        checked={selectedSourceIds.includes(source.id)}
                        onChange={() => toggleSourceSelection(source.id)}
                      />
                      <span className="source-title">
                        {source.content.substring(0, 50)}...
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="config-section">
                <h3>💡 选题方向</h3>
                <input
                  type="text"
                  className="topic-input"
                  placeholder="输入选题标题"
                  value={topicTitle}
                  onChange={(e) => setTopicTitle(e.target.value)}
                />
                <textarea
                  className="topic-description"
                  placeholder="选题描述（可选）"
                  value={topicDescription}
                  onChange={(e) => setTopicDescription(e.target.value)}
                  rows={3}
                ></textarea>
              </div>
            </div>
          )}

          {/* 步骤2: 生成中 */}
          {step === 2 && (
            <div className="generating-step">
              <div className="spinner-large"></div>
              <h3>正在并行生成两个版本...</h3>
              <p className="progress-text">{progress}</p>
              <div className="progress-stages">
                <div className="stage-item">
                  <div className="stage-icon">✓</div>
                  <div className="stage-label">使用提示词A生成</div>
                </div>
                <div className="stage-item">
                  <div className="stage-icon">✓</div>
                  <div className="stage-label">使用提示词B生成</div>
                </div>
                <div className="stage-item">
                  <div className="stage-icon">⏳</div>
                  <div className="stage-label">AI分析对比</div>
                </div>
              </div>
            </div>
          )}

          {/* 步骤3: 结果对比 */}
          {step === 3 && result && (
            <div className="result-step">
              <div className="result-comparison">
                {/* 版本A */}
                <div className="version-panel">
                  <div className="version-header">
                    <h3>版本A</h3>
                    <span className="version-name">
                      {result.versionA.prompt.name} {result.versionA.prompt.version}
                    </span>
                  </div>

                  <div className="metrics-grid">
                    <div className="metric-item">
                      <div className="metric-label">字数</div>
                      <div className="metric-value">{result.versionA.metrics.wordCount}</div>
                    </div>
                    <div className="metric-item">
                      <div className="metric-label">金句数量</div>
                      <div className="metric-value">{result.versionA.metrics.goldSentenceCount}</div>
                    </div>
                    <div className="metric-item">
                      <div className="metric-label">段落数</div>
                      <div className="metric-value">{result.versionA.metrics.paragraphCount}</div>
                    </div>
                    <div className="metric-item">
                      <div className="metric-label">小标题风格</div>
                      <div className="metric-value">
                        {getHeadingStyleLabel(result.versionA.metrics.headingStyle)}
                      </div>
                    </div>
                  </div>

                  <div className="version-preview">
                    <div className="preview-label">内容预览</div>
                    <div className="preview-content">
                      {result.versionA.content.substring(0, 300)}...
                    </div>
                  </div>

                  <button
                    className="select-version-button"
                    onClick={() => handleSaveVersion('A')}
                  >
                    ⭐ 选择此版本
                  </button>
                </div>

                {/* VS */}
                <div className="comparison-divider">
                  <div className="divider-circle">VS</div>
                </div>

                {/* 版本B */}
                <div className="version-panel">
                  <div className="version-header">
                    <h3>版本B</h3>
                    <span className="version-name">
                      {result.versionB.prompt.name} {result.versionB.prompt.version}
                    </span>
                  </div>

                  <div className="metrics-grid">
                    <div className="metric-item">
                      <div className="metric-label">字数</div>
                      <div className="metric-value">{result.versionB.metrics.wordCount}</div>
                    </div>
                    <div className="metric-item">
                      <div className="metric-label">金句数量</div>
                      <div className="metric-value">{result.versionB.metrics.goldSentenceCount}</div>
                    </div>
                    <div className="metric-item">
                      <div className="metric-label">段落数</div>
                      <div className="metric-value">{result.versionB.metrics.paragraphCount}</div>
                    </div>
                    <div className="metric-item">
                      <div className="metric-label">小标题风格</div>
                      <div className="metric-value">
                        {getHeadingStyleLabel(result.versionB.metrics.headingStyle)}
                      </div>
                    </div>
                  </div>

                  <div className="version-preview">
                    <div className="preview-label">内容预览</div>
                    <div className="preview-content">
                      {result.versionB.content.substring(0, 300)}...
                    </div>
                  </div>

                  <button
                    className="select-version-button"
                    onClick={() => handleSaveVersion('B')}
                  >
                    ⭐ 选择此版本
                  </button>
                </div>
              </div>

              {/* AI推荐 */}
              <div className="ai-recommendation">
                <h3>💡 AI评估推荐</h3>
                <p className="recommendation-text">{result.aiRecommendation}</p>
                <div className="comparison-details">
                  <h4>详细对比</h4>
                  <p>{result.comparison}</p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 底部按钮 */}
        <div className="abtest-footer">
          {step === 1 && (
            <>
              <button className="dialog-button secondary" onClick={onClose}>
                取消
              </button>
              <button
                className="dialog-button primary"
                onClick={handleStartTest}
                disabled={!promptAId || !promptBId || selectedSourceIds.length === 0 || !topicTitle}
              >
                开始并行生成
              </button>
            </>
          )}

          {step === 3 && (
            <>
              <button className="dialog-button secondary" onClick={handleReset}>
                重新测试
              </button>
              <button className="dialog-button secondary" onClick={onClose}>
                关闭
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

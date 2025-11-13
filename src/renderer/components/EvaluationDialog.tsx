/**
 * 多模型评估对话框
 */

import React, { useState, useEffect } from 'react';
import './EvaluationDialog.css';

const { ipcRenderer } = window.require('electron');

export interface ModelEvaluation {
  modelProvider: string;
  modelName: string;
  dimensions: {
    contentQuality: number;
    styleMatch: number;
    materialUsage: number;
    overallScore: number;
  };
  feedback: {
    strengths: string[];
    weaknesses: string[];
    suggestions: string[];
    missingInfo: string[];
  };
  evaluatedAt: string;
}

export interface EvaluationDialogProps {
  isOpen: boolean;
  draftId: number;
  draftContent: string;
  onClose: () => void;
  onApplyOptimization?: (selectedSuggestions: string[]) => void;
}

export function EvaluationDialog({
  isOpen,
  draftId,
  draftContent,
  onClose,
  onApplyOptimization,
}: EvaluationDialogProps) {
  const [evaluating, setEvaluating] = useState(false);
  const [evaluations, setEvaluations] = useState<ModelEvaluation[]>([]);
  const [consensus, setConsensus] = useState<string[]>([]);
  const [expandedModels, setExpandedModels] = useState<Set<string>>(new Set());
  const [selectedSuggestions, setSelectedSuggestions] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (isOpen && draftId) {
      startEvaluation();
    }
  }, [isOpen, draftId]);

  const startEvaluation = async () => {
    setEvaluating(true);
    try {
      // 使用默认的2个评估模型：Claude + GPT-4
      const result = await ipcRenderer.invoke('evaluation:multiModel', {
        draftId,
        models: [
          { provider: 'anthropic', modelName: 'claude-3-5-sonnet' },
          { provider: 'openai', modelName: 'gpt-4-turbo' },
        ],
      });

      setEvaluations(result.evaluations);
      setConsensus(result.consensus);

      // 默认展开第一个模型
      if (result.evaluations.length > 0) {
        const firstModel = `${result.evaluations[0].modelProvider}/${result.evaluations[0].modelName}`;
        setExpandedModels(new Set([firstModel]));
      }
    } catch (error) {
      console.error('评估失败:', error);
      alert('评估失败: ' + (error as Error).message);
    } finally {
      setEvaluating(false);
    }
  };

  const toggleModelExpand = (provider: string, modelName: string) => {
    const key = `${provider}/${modelName}`;
    const newSet = new Set(expandedModels);
    if (newSet.has(key)) {
      newSet.delete(key);
    } else {
      newSet.add(key);
    }
    setExpandedModels(newSet);
  };

  const isModelExpanded = (provider: string, modelName: string) => {
    return expandedModels.has(`${provider}/${modelName}`);
  };

  const toggleSuggestion = (suggestion: string) => {
    const newSet = new Set(selectedSuggestions);
    if (newSet.has(suggestion)) {
      newSet.delete(suggestion);
    } else {
      newSet.add(suggestion);
    }
    setSelectedSuggestions(newSet);
  };

  const handleOneClickOptimize = () => {
    if (!onApplyOptimization) return;

    // 收集所有建议
    const allSuggestions: string[] = [];
    evaluations.forEach(ev => {
      allSuggestions.push(...ev.feedback.suggestions);
      allSuggestions.push(...ev.feedback.weaknesses);
    });

    onApplyOptimization(allSuggestions);
    onClose();
  };

  const handleSelectiveApply = () => {
    if (!onApplyOptimization) return;

    if (selectedSuggestions.size === 0) {
      alert('请先选择要应用的建议');
      return;
    }

    onApplyOptimization(Array.from(selectedSuggestions));
    onClose();
  };

  const getModelDisplayName = (provider: string) => {
    const names: Record<string, string> = {
      anthropic: 'Claude 3.5 Sonnet',
      openai: 'GPT-4 Turbo',
      deepseek: 'DeepSeek V3',
      moonshot: 'Kimi',
      siliconflow: '硅基流动',
    };
    return names[provider] || provider;
  };

  const getScoreColor = (score: number) => {
    if (score >= 85) return '#22c55e'; // green
    if (score >= 70) return '#eab308'; // yellow
    if (score >= 50) return '#f97316'; // orange
    return '#ef4444'; // red
  };

  if (!isOpen) return null;

  return (
    <div className="evaluation-dialog-overlay">
      <div className="evaluation-dialog">
        <div className="evaluation-header">
          <h2>📊 AI评估报告</h2>
          <button className="close-button" onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="evaluation-content">
          {evaluating ? (
            <div className="evaluation-loading">
              <div className="spinner"></div>
              <p>正在评估中，请稍候...</p>
              <p className="loading-hint">并行调用多个AI模型进行评估</p>
            </div>
          ) : (
            <>
              {/* 评估结果列表 */}
              <div className="evaluations-list">
                {evaluations.map((evaluation, index) => {
                  const modelKey = `${evaluation.modelProvider}/${evaluation.modelName}`;
                  const expanded = isModelExpanded(evaluation.modelProvider, evaluation.modelName);

                  return (
                    <div key={modelKey} className="evaluation-card">
                      <div
                        className="evaluation-card-header"
                        onClick={() => toggleModelExpand(evaluation.modelProvider, evaluation.modelName)}
                      >
                        <div className="model-info">
                          <span className="model-name">
                            {getModelDisplayName(evaluation.modelProvider)}
                          </span>
                          <span
                            className="overall-score"
                            style={{ color: getScoreColor(evaluation.dimensions.overallScore) }}
                          >
                            综合评分: {evaluation.dimensions.overallScore}/100
                          </span>
                        </div>
                        <button className="expand-toggle">
                          {expanded ? '▼ 展开详情' : '▶ 收起'}
                        </button>
                      </div>

                      {expanded && (
                        <div className="evaluation-card-body">
                          {/* 评分维度 */}
                          <div className="dimensions">
                            <div className="dimension-item">
                              <span className="dimension-label">内容质量</span>
                              <div className="dimension-bar">
                                <div
                                  className="dimension-fill"
                                  style={{
                                    width: `${evaluation.dimensions.contentQuality}%`,
                                    backgroundColor: getScoreColor(evaluation.dimensions.contentQuality),
                                  }}
                                ></div>
                              </div>
                              <span className="dimension-score">{evaluation.dimensions.contentQuality}</span>
                            </div>

                            <div className="dimension-item">
                              <span className="dimension-label">风格适配</span>
                              <div className="dimension-bar">
                                <div
                                  className="dimension-fill"
                                  style={{
                                    width: `${evaluation.dimensions.styleMatch}%`,
                                    backgroundColor: getScoreColor(evaluation.dimensions.styleMatch),
                                  }}
                                ></div>
                              </div>
                              <span className="dimension-score">{evaluation.dimensions.styleMatch}</span>
                            </div>

                            <div className="dimension-item">
                              <span className="dimension-label">素材使用</span>
                              <div className="dimension-bar">
                                <div
                                  className="dimension-fill"
                                  style={{
                                    width: `${evaluation.dimensions.materialUsage}%`,
                                    backgroundColor: getScoreColor(evaluation.dimensions.materialUsage),
                                  }}
                                ></div>
                              </div>
                              <span className="dimension-score">{evaluation.dimensions.materialUsage}</span>
                            </div>
                          </div>

                          {/* 反馈详情 */}
                          <div className="feedback-section">
                            {evaluation.feedback.strengths.length > 0 && (
                              <div className="feedback-group">
                                <h4 className="feedback-title">✅ 优点</h4>
                                <ul className="feedback-list">
                                  {evaluation.feedback.strengths.map((item, i) => (
                                    <li key={i}>{item}</li>
                                  ))}
                                </ul>
                              </div>
                            )}

                            {evaluation.feedback.weaknesses.length > 0 && (
                              <div className="feedback-group">
                                <h4 className="feedback-title">⚠️ 待优化</h4>
                                <ul className="feedback-list">
                                  {evaluation.feedback.weaknesses.map((item, i) => (
                                    <li key={i}>
                                      <label className="suggestion-checkbox">
                                        <input
                                          type="checkbox"
                                          checked={selectedSuggestions.has(item)}
                                          onChange={() => toggleSuggestion(item)}
                                        />
                                        {item}
                                      </label>
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}

                            {evaluation.feedback.suggestions.length > 0 && (
                              <div className="feedback-group">
                                <h4 className="feedback-title">💡 建议</h4>
                                <ul className="feedback-list">
                                  {evaluation.feedback.suggestions.map((item, i) => (
                                    <li key={i}>
                                      <label className="suggestion-checkbox">
                                        <input
                                          type="checkbox"
                                          checked={selectedSuggestions.has(item)}
                                          onChange={() => toggleSuggestion(item)}
                                        />
                                        {item}
                                      </label>
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}

                            {evaluation.feedback.missingInfo.length > 0 && (
                              <div className="feedback-group">
                                <h4 className="feedback-title">📋 需补充的信息</h4>
                                <ul className="feedback-list">
                                  {evaluation.feedback.missingInfo.map((item, i) => (
                                    <li key={i}>{item}</li>
                                  ))}
                                </ul>
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* 共识建议 */}
              {consensus.length > 0 && (
                <div className="consensus-section">
                  <h3>💡 共识建议（多个模型都提到）</h3>
                  <ul className="consensus-list">
                    {consensus.map((item, i) => (
                      <li key={i}>
                        <span className="consensus-badge">⚠️</span>
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          )}
        </div>

        <div className="evaluation-footer">
          <button className="dialog-button secondary" onClick={onClose}>
            忽略评估
          </button>
          {!evaluating && onApplyOptimization && (
            <>
              <button
                className="dialog-button primary"
                onClick={handleSelectiveApply}
                disabled={selectedSuggestions.size === 0}
              >
                应用选中建议 ({selectedSuggestions.size})
              </button>
              <button className="dialog-button primary" onClick={handleOneClickOptimize}>
                一键优化
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

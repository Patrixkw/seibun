/**
 * AI内容诊断对话框
 */

import React, { useState } from 'react';
import { api } from '../api';

interface DiagnosisDialogProps {
  isOpen: boolean;
  articleId: number;
  articleTitle: string;
  onClose: () => void;
}

interface Suggestion {
  issue: string;
  reason: string;
  solution: string;
  actionable: boolean;
}

interface DiagnosisResult {
  overall_score: number;
  strengths: string[];
  weaknesses: string[];
  suggestions: Suggestion[];
  summary: string;
}

export function DiagnosisDialog({
  isOpen,
  articleId,
  articleTitle,
  onClose,
}: DiagnosisDialogProps) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [result, setResult] = useState<DiagnosisResult | null>(null);
  const [expandedSuggestions, setExpandedSuggestions] = useState<Set<number>>(new Set());

  if (!isOpen) return null;

  const handleGenerate = async () => {
    setIsGenerating(true);
    try {
      const diagnosis = await api.diagnosis.generate(articleId);
      setResult(diagnosis);
    } catch (error) {
      console.error('生成诊断失败:', error);
      alert('生成诊断失败: ' + (error as Error).message);
    } finally {
      setIsGenerating(false);
    }
  };

  const toggleSuggestion = (index: number) => {
    const newExpanded = new Set(expandedSuggestions);
    if (newExpanded.has(index)) {
      newExpanded.delete(index);
    } else {
      newExpanded.add(index);
    }
    setExpandedSuggestions(newExpanded);
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return '#2da44e';
    if (score >= 60) return '#f0ad4e';
    return '#d1242f';
  };

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'rgba(0,0,0,0.5)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
      }}
      onClick={onClose}
    >
      <div
        style={{
          background: 'white',
          borderRadius: '8px',
          padding: '24px',
          width: '800px',
          maxHeight: '90vh',
          overflow: 'auto',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <h2 style={{ margin: '0 0 20px 0', fontSize: '18px' }}>
          🤖 AI内容诊断报告
        </h2>

        <div
          style={{
            background: '#f6f8fa',
            padding: '12px',
            borderRadius: '6px',
            marginBottom: '20px',
            fontSize: '14px',
          }}
        >
          <strong>文章:</strong> {articleTitle.substring(0, 60)}...
        </div>

        {!result ? (
          <div style={{ textAlign: 'center', padding: '40px 0' }}>
            {!isGenerating ? (
              <>
                <p style={{ marginBottom: '20px', color: '#59636e' }}>
                  AI将基于文章内容和发布数据，分析内容表现并给出优化建议
                </p>
                <button
                  onClick={handleGenerate}
                  style={{
                    padding: '10px 24px',
                    fontSize: '14px',
                    border: 'none',
                    borderRadius: '6px',
                    background: '#0969da',
                    color: 'white',
                    cursor: 'pointer',
                  }}
                >
                  开始诊断
                </button>
              </>
            ) : (
              <>
                <div
                  style={{
                    display: 'inline-block',
                    width: '40px',
                    height: '40px',
                    border: '4px solid #f3f3f3',
                    borderTop: '4px solid #0969da',
                    borderRadius: '50%',
                    animation: 'spin 1s linear infinite',
                  }}
                />
                <p style={{ marginTop: '20px', color: '#59636e' }}>
                  AI正在分析中，请稍候...
                </p>
                <style>{`
                  @keyframes spin {
                    0% { transform: rotate(0deg); }
                    100% { transform: rotate(360deg); }
                  }
                `}</style>
              </>
            )}
          </div>
        ) : (
          <div>
            {/* 综合评分 */}
            <div
              style={{
                background: '#f6f8fa',
                padding: '16px',
                borderRadius: '6px',
                marginBottom: '20px',
                textAlign: 'center',
              }}
            >
              <div style={{ fontSize: '13px', color: '#59636e', marginBottom: '8px' }}>
                综合评分
              </div>
              <div
                style={{
                  fontSize: '36px',
                  fontWeight: 'bold',
                  color: getScoreColor(result.overall_score),
                }}
              >
                {result.overall_score}
                <span style={{ fontSize: '20px' }}>/100</span>
              </div>
            </div>

            {/* 表现优秀 */}
            {result.strengths.length > 0 && (
              <div style={{ marginBottom: '20px' }}>
                <h3
                  style={{
                    fontSize: '15px',
                    margin: '0 0 12px 0',
                    color: '#2da44e',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                  }}
                >
                  <span>✅</span>
                  <span>表现优秀</span>
                </h3>
                <ul style={{ margin: 0, paddingLeft: '24px' }}>
                  {result.strengths.map((strength, index) => (
                    <li
                      key={index}
                      style={{
                        marginBottom: '8px',
                        fontSize: '14px',
                        lineHeight: '1.6',
                      }}
                    >
                      {strength}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* 待优化点 */}
            {result.weaknesses.length > 0 && (
              <div style={{ marginBottom: '20px' }}>
                <h3
                  style={{
                    fontSize: '15px',
                    margin: '0 0 12px 0',
                    color: '#d1242f',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                  }}
                >
                  <span>⚠️</span>
                  <span>待优化点</span>
                </h3>
                <ul style={{ margin: 0, paddingLeft: '24px' }}>
                  {result.weaknesses.map((weakness, index) => (
                    <li
                      key={index}
                      style={{
                        marginBottom: '8px',
                        fontSize: '14px',
                        lineHeight: '1.6',
                      }}
                    >
                      {weakness}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* 优化建议 */}
            {result.suggestions.length > 0 && (
              <div style={{ marginBottom: '20px' }}>
                <h3
                  style={{
                    fontSize: '15px',
                    margin: '0 0 12px 0',
                    color: '#0969da',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                  }}
                >
                  <span>💡</span>
                  <span>优化建议</span>
                </h3>
                {result.suggestions.map((suggestion, index) => (
                  <div
                    key={index}
                    style={{
                      border: '1px solid #d0d7de',
                      borderRadius: '6px',
                      marginBottom: '12px',
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      onClick={() => toggleSuggestion(index)}
                      style={{
                        padding: '12px',
                        background: '#f6f8fa',
                        cursor: 'pointer',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <span style={{ fontSize: '14px', fontWeight: 600 }}>
                        {suggestion.issue}
                      </span>
                      <span style={{ fontSize: '12px', color: '#59636e' }}>
                        {expandedSuggestions.has(index) ? '▼' : '▶'}
                      </span>
                    </div>
                    {expandedSuggestions.has(index) && (
                      <div style={{ padding: '12px', fontSize: '13px' }}>
                        <div style={{ marginBottom: '8px' }}>
                          <strong>原因：</strong>
                          <span style={{ color: '#59636e' }}>{suggestion.reason}</span>
                        </div>
                        <div>
                          <strong>解决方案：</strong>
                          <span style={{ color: '#59636e' }}>{suggestion.solution}</span>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* 总结 */}
            <div
              style={{
                background: '#ddf4ff',
                padding: '16px',
                borderRadius: '6px',
                fontSize: '14px',
                lineHeight: '1.6',
              }}
            >
              <strong style={{ display: 'block', marginBottom: '8px' }}>📋 总结</strong>
              {result.summary}
            </div>
          </div>
        )}

        <div
          style={{
            display: 'flex',
            justifyContent: 'flex-end',
            gap: '8px',
            marginTop: '24px',
          }}
        >
          {result && (
            <button
              onClick={() => setResult(null)}
              style={{
                padding: '8px 16px',
                fontSize: '14px',
                border: '1px solid #d0d7de',
                borderRadius: '6px',
                background: 'white',
                cursor: 'pointer',
              }}
            >
              重新诊断
            </button>
          )}
          <button
            onClick={onClose}
            style={{
              padding: '8px 16px',
              fontSize: '14px',
              border: 'none',
              borderRadius: '6px',
              background: '#2da44e',
              color: 'white',
              cursor: 'pointer',
            }}
          >
            关闭
          </button>
        </div>
      </div>
    </div>
  );
}

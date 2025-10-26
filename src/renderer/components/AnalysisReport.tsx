/**
 * 效果分析报告界面
 */

import React, { useState, useEffect } from 'react';
import { api } from '../api';

interface ArticlePerformance {
  article_id: number;
  article_title: string;
  platform: string;
  publish_time: string;
  impressions: number;
  views: number;
  click_rate: number;
  read_rate: number;
  engagement_rate: number;
  avg_watch_time: number;
}

interface AnalysisReportProps {
  onClose: () => void;
}

export function AnalysisReport({ onClose }: AnalysisReportProps) {
  const [loading, setLoading] = useState(true);
  const [performances, setPerformances] = useState<ArticlePerformance[]>([]);
  const [report, setReport] = useState<string>('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [selectedPlatform, setSelectedPlatform] = useState<string>('all');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await api.analysis.getAllPerformance();
      setPerformances(data);
    } catch (error) {
      console.error('加载数据失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateReport = async () => {
    if (performances.length === 0) {
      alert('暂无发布数据，无法生成报告');
      return;
    }

    setIsGenerating(true);
    try {
      const generatedReport = await api.analysis.generateReport();
      setReport(generatedReport);
    } catch (error) {
      console.error('生成报告失败:', error);
      alert('生成报告失败: ' + (error as Error).message);
    } finally {
      setIsGenerating(false);
    }
  };

  const platforms = ['all', ...new Set(performances.map((p) => p.platform))];
  const filteredPerformances =
    selectedPlatform === 'all'
      ? performances
      : performances.filter((p) => p.platform === selectedPlatform);

  // 计算平均值
  const avgMetrics =
    filteredPerformances.length > 0
      ? {
          impressions: Math.round(
            filteredPerformances.reduce((sum, p) => sum + p.impressions, 0) /
              filteredPerformances.length
          ),
          views: Math.round(
            filteredPerformances.reduce((sum, p) => sum + p.views, 0) /
              filteredPerformances.length
          ),
          read_rate: Math.round(
            filteredPerformances.reduce((sum, p) => sum + p.read_rate, 0) /
              filteredPerformances.length
          ),
          engagement_rate: Math.round(
            filteredPerformances.reduce((sum, p) => sum + p.engagement_rate, 0) /
              filteredPerformances.length
          ),
        }
      : null;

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
          width: '90%',
          maxWidth: '1200px',
          height: '85vh',
          display: 'flex',
          flexDirection: 'column',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* 头部 */}
        <div
          style={{
            padding: '20px 24px',
            borderBottom: '1px solid #d0d7de',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <h2 style={{ margin: 0, fontSize: '20px' }}>📊 效果分析报告</h2>
          <button
            onClick={onClose}
            style={{
              padding: '8px 16px',
              fontSize: '14px',
              border: 'none',
              borderRadius: '6px',
              background: '#6c757d',
              color: 'white',
              cursor: 'pointer',
            }}
          >
            关闭
          </button>
        </div>

        {/* 主体区域 */}
        <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
          {/* 左侧数据列表 */}
          <div
            style={{
              width: '400px',
              borderRight: '1px solid #d0d7de',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            {/* 筛选和统计 */}
            <div style={{ padding: '16px', borderBottom: '1px solid #d0d7de' }}>
              <label
                style={{
                  fontSize: '13px',
                  color: '#59636e',
                  marginBottom: '8px',
                  display: 'block',
                }}
              >
                平台筛选
              </label>
              <select
                value={selectedPlatform}
                onChange={(e) => setSelectedPlatform(e.target.value)}
                style={{
                  width: '100%',
                  padding: '8px',
                  fontSize: '14px',
                  border: '1px solid #d0d7de',
                  borderRadius: '6px',
                  marginBottom: '12px',
                }}
              >
                {platforms.map((platform) => (
                  <option key={platform} value={platform}>
                    {platform === 'all' ? '全部平台' : platform}
                  </option>
                ))}
              </select>

              {avgMetrics && (
                <div
                  style={{
                    background: '#f6f8fa',
                    padding: '12px',
                    borderRadius: '6px',
                    fontSize: '13px',
                  }}
                >
                  <div style={{ fontWeight: 600, marginBottom: '8px' }}>平均指标</div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                    <div>
                      <div style={{ color: '#59636e' }}>曝光</div>
                      <div style={{ fontWeight: 600 }}>{avgMetrics.impressions}</div>
                    </div>
                    <div>
                      <div style={{ color: '#59636e' }}>观看</div>
                      <div style={{ fontWeight: 600 }}>{avgMetrics.views}</div>
                    </div>
                    <div>
                      <div style={{ color: '#59636e' }}>完读率</div>
                      <div style={{ fontWeight: 600 }}>{avgMetrics.read_rate}%</div>
                    </div>
                    <div>
                      <div style={{ color: '#59636e' }}>互动率</div>
                      <div style={{ fontWeight: 600 }}>{avgMetrics.engagement_rate}%</div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* 文章列表 */}
            <div style={{ flex: 1, overflow: 'auto', padding: '8px' }}>
              {loading ? (
                <div style={{ textAlign: 'center', padding: '20px', color: '#59636e' }}>
                  加载中...
                </div>
              ) : filteredPerformances.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '20px', color: '#59636e' }}>
                  暂无数据
                </div>
              ) : (
                filteredPerformances.map((perf) => (
                  <div
                    key={perf.article_id}
                    style={{
                      padding: '12px',
                      marginBottom: '8px',
                      border: '1px solid #d0d7de',
                      borderRadius: '6px',
                      background: 'white',
                    }}
                  >
                    <div
                      style={{ fontWeight: 600, marginBottom: '4px', fontSize: '14px' }}
                    >
                      {perf.article_title}
                    </div>
                    <div
                      style={{ fontSize: '12px', color: '#59636e', marginBottom: '8px' }}
                    >
                      {perf.platform} · {new Date(perf.publish_time).toLocaleDateString()}
                    </div>
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(3, 1fr)',
                        gap: '8px',
                        fontSize: '12px',
                      }}
                    >
                      <div>
                        <div style={{ color: '#59636e' }}>观看</div>
                        <div style={{ fontWeight: 600 }}>{perf.views}</div>
                      </div>
                      <div>
                        <div style={{ color: '#59636e' }}>完读率</div>
                        <div style={{ fontWeight: 600 }}>{perf.read_rate}%</div>
                      </div>
                      <div>
                        <div style={{ color: '#59636e' }}>互动率</div>
                        <div style={{ fontWeight: 600 }}>{perf.engagement_rate}%</div>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* 右侧报告 */}
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
            {!report ? (
              <div
                style={{
                  flex: 1,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '40px',
                }}
              >
                {!isGenerating ? (
                  <>
                    <p style={{ marginBottom: '20px', color: '#59636e', textAlign: 'center' }}>
                      AI将基于所有发布数据，生成深度分析报告
                      <br />
                      包括整体表现、关键发现、平台策略和行动建议
                    </p>
                    <button
                      onClick={handleGenerateReport}
                      disabled={performances.length === 0}
                      style={{
                        padding: '12px 24px',
                        fontSize: '14px',
                        border: 'none',
                        borderRadius: '6px',
                        background: performances.length === 0 ? '#6c757d' : '#0969da',
                        color: 'white',
                        cursor: performances.length === 0 ? 'not-allowed' : 'pointer',
                      }}
                    >
                      生成分析报告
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
                      AI正在生成分析报告，请稍候...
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
              <>
                <div style={{ flex: 1, overflow: 'auto', padding: '24px' }}>
                  <div
                    style={{
                      fontSize: '14px',
                      lineHeight: '1.8',
                      whiteSpace: 'pre-wrap',
                    }}
                    dangerouslySetInnerHTML={{
                      __html: report
                        .replace(/^# /gm, '<h1 style="font-size:24px;margin:20px 0 10px 0;">')
                        .replace(/^## /gm, '<h2 style="font-size:20px;margin:16px 0 8px 0;">')
                        .replace(/^### /gm, '<h3 style="font-size:16px;margin:12px 0 6px 0;">')
                        .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
                        .replace(/^- /gm, '• ')
                        .replace(/\n/g, '<br/>'),
                    }}
                  />
                </div>
                <div
                  style={{
                    padding: '16px 24px',
                    borderTop: '1px solid #d0d7de',
                    display: 'flex',
                    justifyContent: 'flex-end',
                    gap: '8px',
                  }}
                >
                  <button
                    onClick={() => setReport('')}
                    style={{
                      padding: '8px 16px',
                      fontSize: '14px',
                      border: '1px solid #d0d7de',
                      borderRadius: '6px',
                      background: 'white',
                      cursor: 'pointer',
                    }}
                  >
                    重新生成
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * 提示词管理界面
 */

import React, { useState, useEffect } from 'react';
import { api } from '../api';

interface PromptTemplate {
  id: number;
  name: string;
  version: string;
  domain: string;
  subtype?: string;
  content: string;
  created_at: string;
  performance_data?: string;
}

interface PromptManagementProps {
  onClose: () => void;
}

export function PromptManagement({ onClose }: PromptManagementProps) {
  const [templates, setTemplates] = useState<PromptTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDomain, setSelectedDomain] = useState<string>('all');
  const [selectedTemplate, setSelectedTemplate] = useState<PromptTemplate | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [showGenerateDialog, setShowGenerateDialog] = useState(false);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [compareMode, setCompareMode] = useState(false);
  const [selectedForCompare, setSelectedForCompare] = useState<number[]>([]);

  useEffect(() => {
    loadTemplates();
  }, []);

  const loadTemplates = async () => {
    setLoading(true);
    try {
      const data = await api.prompts.getAll();
      setTemplates(data);
    } catch (error) {
      console.error('加载提示词失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const domains = ['all', ...new Set(templates.map((t) => t.domain))];

  const filteredTemplates =
    selectedDomain === 'all'
      ? templates
      : templates.filter((t) => t.domain === selectedDomain);

  const parsePerformance = (data?: string) => {
    if (!data) return null;
    try {
      return JSON.parse(data);
    } catch {
      return null;
    }
  };

  const handleImport = async () => {
    try {
      const result = await api.prompts.import();
      alert(
        `导入完成！\n成功：${result.imported}个\n重命名：${result.renamed}个\n跳过：${result.skipped}个`
      );
      loadTemplates();
    } catch (error) {
      if ((error as Error).message !== '用户取消导入') {
        alert('导入失败: ' + (error as Error).message);
      }
    }
  };

  const handleExportAll = async () => {
    try {
      const filePath = await api.prompts.exportAll();
      alert(`导出成功！\n文件路径：${filePath}`);
    } catch (error) {
      if ((error as Error).message !== '用户取消导出') {
        alert('导出失败: ' + (error as Error).message);
      }
    }
  };

  const handleExportTemplate = async () => {
    if (!selectedTemplate) return;
    try {
      const filePath = await api.prompts.export(selectedTemplate.id);
      alert(`导出成功！\n文件路径：${filePath}`);
    } catch (error) {
      if ((error as Error).message !== '用户取消导出') {
        alert('导出失败: ' + (error as Error).message);
      }
    }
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
          <h2 style={{ margin: 0, fontSize: '20px' }}>🧪 提示词管理</h2>
          <div style={{ display: 'flex', gap: '8px' }}>
            {!compareMode && (
              <button
                onClick={() => setShowCreateDialog(true)}
                style={{
                  padding: '8px 16px',
                  fontSize: '14px',
                  border: 'none',
                  borderRadius: '6px',
                  background: '#0969da',
                  color: 'white',
                  cursor: 'pointer',
                }}
              >
                ➕ 新建模板
              </button>
            )}
            {!compareMode && (
              <button
                onClick={() => {
                  setCompareMode(true);
                  setSelectedForCompare([]);
                }}
                style={{
                  padding: '8px 16px',
                  fontSize: '14px',
                  border: '1px solid #d0d7de',
                  borderRadius: '6px',
                  background: 'white',
                  cursor: 'pointer',
                }}
              >
                📊 对比模式
              </button>
            )}
            {compareMode && (
              <button
                onClick={() => {
                  setCompareMode(false);
                  setSelectedForCompare([]);
                }}
                style={{
                  padding: '8px 16px',
                  fontSize: '14px',
                  border: '1px solid #d0d7de',
                  borderRadius: '6px',
                  background: 'white',
                  cursor: 'pointer',
                }}
              >
                取消对比
              </button>
            )}
            <button
              onClick={() => setShowGenerateDialog(true)}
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
              ✨ 从成功案例生成
            </button>
            <button
              onClick={handleImport}
              style={{
                padding: '8px 16px',
                fontSize: '14px',
                border: '1px solid #d0d7de',
                borderRadius: '6px',
                background: 'white',
                cursor: 'pointer',
              }}
            >
              📥 导入
            </button>
            <button
              onClick={handleExportAll}
              style={{
                padding: '8px 16px',
                fontSize: '14px',
                border: '1px solid #d0d7de',
                borderRadius: '6px',
                background: 'white',
                cursor: 'pointer',
              }}
            >
              📤 导出全部
            </button>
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
        </div>

        {/* 主体区域 */}
        <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
          {/* 左侧列表 */}
          <div
            style={{
              width: '350px',
              borderRight: '1px solid #d0d7de',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            {/* 领域筛选 */}
            <div style={{ padding: '16px', borderBottom: '1px solid #d0d7de' }}>
              <label style={{ fontSize: '13px', color: '#59636e', marginBottom: '8px', display: 'block' }}>
                领域筛选
              </label>
              <select
                value={selectedDomain}
                onChange={(e) => setSelectedDomain(e.target.value)}
                style={{
                  width: '100%',
                  padding: '8px',
                  fontSize: '14px',
                  border: '1px solid #d0d7de',
                  borderRadius: '6px',
                }}
              >
                {domains.map((domain) => (
                  <option key={domain} value={domain}>
                    {domain === 'all' ? '全部领域' : domain}
                  </option>
                ))}
              </select>
            </div>

            {/* 模板列表 */}
            <div style={{ flex: 1, overflow: 'auto', padding: '8px' }}>
              {loading ? (
                <div style={{ textAlign: 'center', padding: '20px', color: '#59636e' }}>
                  加载中...
                </div>
              ) : filteredTemplates.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '20px', color: '#59636e' }}>
                  暂无提示词模板
                </div>
              ) : (
                filteredTemplates.map((template) => {
                  const perf = parsePerformance(template.performance_data);
                  const isSelected = compareMode && selectedForCompare.includes(template.id);
                  return (
                    <div
                      key={template.id}
                      onClick={() => {
                        if (compareMode) {
                          if (selectedForCompare.includes(template.id)) {
                            setSelectedForCompare(selectedForCompare.filter(id => id !== template.id));
                          } else if (selectedForCompare.length < 2) {
                            setSelectedForCompare([...selectedForCompare, template.id]);
                          }
                        } else {
                          setSelectedTemplate(template);
                        }
                      }}
                      style={{
                        padding: '12px',
                        marginBottom: '8px',
                        border: isSelected ? '2px solid #0969da' : '1px solid #d0d7de',
                        borderRadius: '6px',
                        cursor: 'pointer',
                        background:
                          isSelected ? '#ddf4ff' : selectedTemplate?.id === template.id ? '#ddf4ff' : 'white',
                        position: 'relative',
                      }}
                    >
                      {isSelected && (
                        <div style={{
                          position: 'absolute',
                          top: '8px',
                          right: '8px',
                          width: '20px',
                          height: '20px',
                          borderRadius: '50%',
                          background: '#0969da',
                          color: 'white',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '12px',
                          fontWeight: 600,
                        }}>
                          {selectedForCompare.indexOf(template.id) + 1}
                        </div>
                      )}
                      <div style={{ fontWeight: 600, marginBottom: '4px', fontSize: '14px' }}>
                        {template.name}
                      </div>
                      <div style={{ fontSize: '12px', color: '#59636e', marginBottom: '4px' }}>
                        {template.domain}
                        {template.subtype && ` · ${template.subtype}`} · {template.version}
                      </div>
                      {perf && (
                        <div style={{ fontSize: '11px', color: '#0969da' }}>
                          使用 {perf.usage_count} 次 · 平均完读率 {perf.avg_read_rate}%
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* 右侧详情 */}
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
            {compareMode && selectedForCompare.length === 2 ? (
              <ComparisonView
                template1={templates.find(t => t.id === selectedForCompare[0])!}
                template2={templates.find(t => t.id === selectedForCompare[1])!}
                parsePerformance={parsePerformance}
              />
            ) : compareMode ? (
              <div
                style={{
                  flex: 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#59636e',
                  flexDirection: 'column',
                  gap: '8px',
                }}
              >
                <div style={{ fontSize: '16px' }}>📊 对比模式</div>
                <div style={{ fontSize: '14px' }}>请选择两个提示词模板进行对比</div>
                <div style={{ fontSize: '13px', color: '#0969da' }}>
                  已选择: {selectedForCompare.length} / 2
                </div>
              </div>
            ) : selectedTemplate ? (
              <>
                <div style={{ padding: '20px', borderBottom: '1px solid #d0d7de' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                      <h3 style={{ margin: '0 0 8px 0', fontSize: '18px' }}>
                        {selectedTemplate.name}
                      </h3>
                      <div style={{ fontSize: '13px', color: '#59636e' }}>
                        {selectedTemplate.domain}
                        {selectedTemplate.subtype && ` · ${selectedTemplate.subtype}`} ·{' '}
                        {selectedTemplate.version}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button
                        onClick={handleExportTemplate}
                        style={{
                          padding: '6px 12px',
                          fontSize: '13px',
                          border: '1px solid #d0d7de',
                          borderRadius: '6px',
                          background: 'white',
                          cursor: 'pointer',
                        }}
                      >
                        📤 导出
                      </button>
                      <button
                        onClick={() => setIsEditing(!isEditing)}
                        style={{
                          padding: '6px 12px',
                          fontSize: '13px',
                          border: '1px solid #d0d7de',
                          borderRadius: '6px',
                          background: 'white',
                          cursor: 'pointer',
                        }}
                      >
                        {isEditing ? '取消编辑' : '编辑'}
                      </button>
                    </div>
                  </div>

                  {/* 性能数据 */}
                  {(() => {
                    const perf = parsePerformance(selectedTemplate.performance_data);
                    return perf ? (
                      <div
                        style={{
                          marginTop: '16px',
                          padding: '12px',
                          background: '#f6f8fa',
                          borderRadius: '6px',
                        }}
                      >
                        <div style={{ fontSize: '13px', fontWeight: 600, marginBottom: '8px' }}>
                          📊 性能统计
                        </div>
                        <div
                          style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(3, 1fr)',
                            gap: '8px',
                            fontSize: '12px',
                          }}
                        >
                          <div>使用次数: {perf.usage_count}</div>
                          <div>平均完读率: {perf.avg_read_rate}%</div>
                          <div>平均分享率: {perf.avg_share_rate}%</div>
                          <div>平均收藏率: {perf.avg_collect_rate}%</div>
                          <div>平均涨粉: {perf.avg_new_followers}人</div>
                        </div>
                      </div>
                    ) : null;
                  })()}
                </div>

                <div style={{ flex: 1, overflow: 'auto', padding: '20px' }}>
                  <div style={{ marginBottom: '8px', fontSize: '14px', fontWeight: 600 }}>
                    提示词内容
                  </div>
                  {isEditing ? (
                    <textarea
                      value={selectedTemplate.content}
                      onChange={(e) =>
                        setSelectedTemplate({ ...selectedTemplate, content: e.target.value })
                      }
                      style={{
                        width: '100%',
                        height: 'calc(100% - 30px)',
                        padding: '12px',
                        fontSize: '13px',
                        border: '1px solid #d0d7de',
                        borderRadius: '6px',
                        fontFamily: 'monospace',
                        resize: 'none',
                      }}
                    />
                  ) : (
                    <pre
                      style={{
                        margin: 0,
                        padding: '12px',
                        background: '#f6f8fa',
                        borderRadius: '6px',
                        fontSize: '13px',
                        fontFamily: 'monospace',
                        whiteSpace: 'pre-wrap',
                        wordWrap: 'break-word',
                        maxHeight: 'calc(100% - 30px)',
                        overflow: 'auto',
                      }}
                    >
                      {selectedTemplate.content}
                    </pre>
                  )}
                </div>

                {isEditing && (
                  <div
                    style={{
                      padding: '16px 20px',
                      borderTop: '1px solid #d0d7de',
                      display: 'flex',
                      justifyContent: 'flex-end',
                      gap: '8px',
                    }}
                  >
                    <button
                      onClick={() => setIsEditing(false)}
                      style={{
                        padding: '8px 16px',
                        fontSize: '14px',
                        border: '1px solid #d0d7de',
                        borderRadius: '6px',
                        background: 'white',
                        cursor: 'pointer',
                      }}
                    >
                      取消
                    </button>
                    <button
                      onClick={async () => {
                        try {
                          await api.prompts.update(selectedTemplate.id, {
                            content: selectedTemplate.content,
                          });
                          alert('保存成功');
                          setIsEditing(false);
                          loadTemplates();
                        } catch (error) {
                          alert('保存失败: ' + (error as Error).message);
                        }
                      }}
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
                      保存
                    </button>
                  </div>
                )}
              </>
            ) : (
              <div
                style={{
                  flex: 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#59636e',
                }}
              >
                请选择一个提示词模板
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 新建模板对话框 */}
      {showCreateDialog && (
        <CreateTemplateDialog
          onClose={() => setShowCreateDialog(false)}
          onCreated={() => {
            setShowCreateDialog(false);
            loadTemplates();
          }}
        />
      )}

      {/* 从成功案例生成对话框 */}
      {showGenerateDialog && (
        <GeneratePromptDialog
          onClose={() => setShowGenerateDialog(false)}
          onGenerated={() => {
            setShowGenerateDialog(false);
            loadTemplates();
          }}
        />
      )}
    </div>
  );
}

// 对比视图组件
interface ComparisonViewProps {
  template1: PromptTemplate;
  template2: PromptTemplate;
  parsePerformance: (data?: string) => any;
}

function ComparisonView({ template1, template2, parsePerformance }: ComparisonViewProps) {
  const perf1 = parsePerformance(template1.performance_data);
  const perf2 = parsePerformance(template2.performance_data);

  const calculateDiff = (val1: number, val2: number) => {
    if (val1 === 0) return 0;
    return Math.round(((val2 - val1) / val1) * 100);
  };

  return (
    <div style={{ flex: 1, overflow: 'auto', padding: '20px' }}>
      <h3 style={{ margin: '0 0 20px 0', fontSize: '18px' }}>📊 提示词版本对比</h3>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
        {/* 模板1 */}
        <div style={{ border: '1px solid #d0d7de', borderRadius: '8px', padding: '16px' }}>
          <div style={{ marginBottom: '12px' }}>
            <div style={{ fontSize: '16px', fontWeight: 600, marginBottom: '4px', color: '#0969da' }}>
              ① {template1.name}
            </div>
            <div style={{ fontSize: '13px', color: '#59636e' }}>
              {template1.domain}
              {template1.subtype && ` · ${template1.subtype}`} · {template1.version}
            </div>
          </div>

          {perf1 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ padding: '8px', background: '#f6f8fa', borderRadius: '6px' }}>
                <div style={{ fontSize: '12px', color: '#59636e' }}>使用次数</div>
                <div style={{ fontSize: '20px', fontWeight: 600 }}>{perf1.usage_count}</div>
              </div>
              <div style={{ padding: '8px', background: '#f6f8fa', borderRadius: '6px' }}>
                <div style={{ fontSize: '12px', color: '#59636e' }}>平均完读率</div>
                <div style={{ fontSize: '20px', fontWeight: 600 }}>{perf1.avg_read_rate}%</div>
              </div>
              <div style={{ padding: '8px', background: '#f6f8fa', borderRadius: '6px' }}>
                <div style={{ fontSize: '12px', color: '#59636e' }}>平均分享率</div>
                <div style={{ fontSize: '20px', fontWeight: 600 }}>{perf1.avg_share_rate}%</div>
              </div>
              <div style={{ padding: '8px', background: '#f6f8fa', borderRadius: '6px' }}>
                <div style={{ fontSize: '12px', color: '#59636e' }}>平均收藏率</div>
                <div style={{ fontSize: '20px', fontWeight: 600 }}>{perf1.avg_collect_rate}%</div>
              </div>
              <div style={{ padding: '8px', background: '#f6f8fa', borderRadius: '6px' }}>
                <div style={{ fontSize: '12px', color: '#59636e' }}>平均涨粉</div>
                <div style={{ fontSize: '20px', fontWeight: 600 }}>{perf1.avg_new_followers}人</div>
              </div>
            </div>
          ) : (
            <div style={{ padding: '20px', textAlign: 'center', color: '#59636e', fontSize: '13px' }}>
              暂无性能数据
            </div>
          )}
        </div>

        {/* 模板2 */}
        <div style={{ border: '1px solid #d0d7de', borderRadius: '8px', padding: '16px' }}>
          <div style={{ marginBottom: '12px' }}>
            <div style={{ fontSize: '16px', fontWeight: 600, marginBottom: '4px', color: '#0969da' }}>
              ② {template2.name}
            </div>
            <div style={{ fontSize: '13px', color: '#59636e' }}>
              {template2.domain}
              {template2.subtype && ` · ${template2.subtype}`} · {template2.version}
            </div>
          </div>

          {perf2 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ padding: '8px', background: '#f6f8fa', borderRadius: '6px' }}>
                <div style={{ fontSize: '12px', color: '#59636e' }}>使用次数</div>
                <div style={{ fontSize: '20px', fontWeight: 600 }}>
                  {perf2.usage_count}
                  {perf1 && (
                    <span style={{ fontSize: '13px', marginLeft: '8px', color: perf2.usage_count > perf1.usage_count ? '#2da44e' : '#cf222e' }}>
                      {perf2.usage_count > perf1.usage_count ? '↑' : '↓'}
                      {Math.abs(perf2.usage_count - perf1.usage_count)}
                    </span>
                  )}
                </div>
              </div>
              <div style={{ padding: '8px', background: '#f6f8fa', borderRadius: '6px' }}>
                <div style={{ fontSize: '12px', color: '#59636e' }}>平均完读率</div>
                <div style={{ fontSize: '20px', fontWeight: 600 }}>
                  {perf2.avg_read_rate}%
                  {perf1 && perf1.avg_read_rate > 0 && (
                    <span style={{ fontSize: '13px', marginLeft: '8px', color: perf2.avg_read_rate > perf1.avg_read_rate ? '#2da44e' : '#cf222e' }}>
                      {perf2.avg_read_rate > perf1.avg_read_rate ? '↑' : '↓'}
                      {Math.abs(calculateDiff(perf1.avg_read_rate, perf2.avg_read_rate))}%
                    </span>
                  )}
                </div>
              </div>
              <div style={{ padding: '8px', background: '#f6f8fa', borderRadius: '6px' }}>
                <div style={{ fontSize: '12px', color: '#59636e' }}>平均分享率</div>
                <div style={{ fontSize: '20px', fontWeight: 600 }}>
                  {perf2.avg_share_rate}%
                  {perf1 && perf1.avg_share_rate > 0 && (
                    <span style={{ fontSize: '13px', marginLeft: '8px', color: perf2.avg_share_rate > perf1.avg_share_rate ? '#2da44e' : '#cf222e' }}>
                      {perf2.avg_share_rate > perf1.avg_share_rate ? '↑' : '↓'}
                      {Math.abs(calculateDiff(perf1.avg_share_rate, perf2.avg_share_rate))}%
                    </span>
                  )}
                </div>
              </div>
              <div style={{ padding: '8px', background: '#f6f8fa', borderRadius: '6px' }}>
                <div style={{ fontSize: '12px', color: '#59636e' }}>平均收藏率</div>
                <div style={{ fontSize: '20px', fontWeight: 600 }}>
                  {perf2.avg_collect_rate}%
                  {perf1 && perf1.avg_collect_rate > 0 && (
                    <span style={{ fontSize: '13px', marginLeft: '8px', color: perf2.avg_collect_rate > perf1.avg_collect_rate ? '#2da44e' : '#cf222e' }}>
                      {perf2.avg_collect_rate > perf1.avg_collect_rate ? '↑' : '↓'}
                      {Math.abs(calculateDiff(perf1.avg_collect_rate, perf2.avg_collect_rate))}%
                    </span>
                  )}
                </div>
              </div>
              <div style={{ padding: '8px', background: '#f6f8fa', borderRadius: '6px' }}>
                <div style={{ fontSize: '12px', color: '#59636e' }}>平均涨粉</div>
                <div style={{ fontSize: '20px', fontWeight: 600 }}>
                  {perf2.avg_new_followers}人
                  {perf1 && perf1.avg_new_followers > 0 && (
                    <span style={{ fontSize: '13px', marginLeft: '8px', color: perf2.avg_new_followers > perf1.avg_new_followers ? '#2da44e' : '#cf222e' }}>
                      {perf2.avg_new_followers > perf1.avg_new_followers ? '↑' : '↓'}
                      {Math.abs(calculateDiff(perf1.avg_new_followers, perf2.avg_new_followers))}%
                    </span>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div style={{ padding: '20px', textAlign: 'center', color: '#59636e', fontSize: '13px' }}>
              暂无性能数据
            </div>
          )}
        </div>
      </div>

      {/* 结论 */}
      {perf1 && perf2 && (
        <div style={{ marginTop: '20px', padding: '16px', background: '#ddf4ff', borderRadius: '8px' }}>
          <div style={{ fontWeight: 600, marginBottom: '8px', fontSize: '14px' }}>💡 对比分析</div>
          <div style={{ fontSize: '13px', color: '#0969da' }}>
            {perf2.avg_read_rate > perf1.avg_read_rate && perf2.avg_share_rate > perf1.avg_share_rate
              ? `② ${template2.name} 在完读率和分享率上均优于 ① ${template1.name}，建议优先使用`
              : perf1.avg_read_rate > perf2.avg_read_rate && perf1.avg_share_rate > perf2.avg_share_rate
              ? `① ${template1.name} 在完读率和分享率上均优于 ② ${template2.name}，建议优先使用`
              : '两个版本各有优势，建议根据具体场景选择使用'}
          </div>
        </div>
      )}
    </div>
  );
}

// 新建模板对话框
interface CreateTemplateDialogProps {
  onClose: () => void;
  onCreated: () => void;
}

function CreateTemplateDialog({ onClose, onCreated }: CreateTemplateDialogProps) {
  const [formData, setFormData] = useState({
    name: '',
    domain: '',
    subtype: '',
    version: 'v1.0',
    content: '',
  });

  const handleSubmit = async () => {
    if (!formData.name.trim() || !formData.domain.trim() || !formData.content.trim()) {
      alert('请填写必填项（名称、领域、内容）');
      return;
    }

    try {
      await api.prompts.create({
        name: formData.name.trim(),
        domain: formData.domain.trim(),
        subtype: formData.subtype.trim() || undefined,
        version: formData.version.trim(),
        content: formData.content.trim(),
      });
      alert('创建成功！');
      onCreated();
    } catch (error) {
      alert('创建失败: ' + (error as Error).message);
    }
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
        zIndex: 1001,
      }}
      onClick={onClose}
    >
      <div
        style={{
          background: 'white',
          borderRadius: '8px',
          width: '90%',
          maxWidth: '800px',
          maxHeight: '85vh',
          display: 'flex',
          flexDirection: 'column',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            padding: '20px 24px',
            borderBottom: '1px solid #d0d7de',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <h3 style={{ margin: 0, fontSize: '18px' }}>➕ 新建提示词模板</h3>
          <button
            onClick={onClose}
            style={{
              padding: '6px 12px',
              fontSize: '13px',
              border: '1px solid #d0d7de',
              borderRadius: '6px',
              background: 'white',
              cursor: 'pointer',
            }}
          >
            关闭
          </button>
        </div>

        <div style={{ flex: 1, overflow: 'auto', padding: '20px 24px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div>
              <label style={{ fontSize: '13px', fontWeight: 600, marginBottom: '4px', display: 'block' }}>
                模板名称 *
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="如：商业洞察·金句强化版"
                style={{
                  width: '100%',
                  padding: '8px',
                  fontSize: '14px',
                  border: '1px solid #d0d7de',
                  borderRadius: '6px',
                }}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
              <div>
                <label style={{ fontSize: '13px', fontWeight: 600, marginBottom: '4px', display: 'block' }}>
                  领域分类 *
                </label>
                <input
                  type="text"
                  value={formData.domain}
                  onChange={(e) => setFormData({ ...formData, domain: e.target.value })}
                  placeholder="如：商业、技术、生活"
                  style={{
                    width: '100%',
                    padding: '8px',
                    fontSize: '14px',
                    border: '1px solid #d0d7de',
                    borderRadius: '6px',
                  }}
                />
              </div>

              <div>
                <label style={{ fontSize: '13px', fontWeight: 600, marginBottom: '4px', display: 'block' }}>
                  子类型
                </label>
                <input
                  type="text"
                  value={formData.subtype}
                  onChange={(e) => setFormData({ ...formData, subtype: e.target.value })}
                  placeholder="如：深度洞察、快速解读"
                  style={{
                    width: '100%',
                    padding: '8px',
                    fontSize: '14px',
                    border: '1px solid #d0d7de',
                    borderRadius: '6px',
                  }}
                />
              </div>

              <div>
                <label style={{ fontSize: '13px', fontWeight: 600, marginBottom: '4px', display: 'block' }}>
                  版本号
                </label>
                <input
                  type="text"
                  value={formData.version}
                  onChange={(e) => setFormData({ ...formData, version: e.target.value })}
                  placeholder="v1.0"
                  style={{
                    width: '100%',
                    padding: '8px',
                    fontSize: '14px',
                    border: '1px solid #d0d7de',
                    borderRadius: '6px',
                  }}
                />
              </div>
            </div>

            <div>
              <label style={{ fontSize: '13px', fontWeight: 600, marginBottom: '4px', display: 'block' }}>
                提示词内容 *
              </label>
              <textarea
                value={formData.content}
                onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                placeholder="输入完整的提示词内容..."
                style={{
                  width: '100%',
                  height: '300px',
                  padding: '12px',
                  fontSize: '13px',
                  border: '1px solid #d0d7de',
                  borderRadius: '6px',
                  fontFamily: 'monospace',
                  resize: 'vertical',
                }}
              />
            </div>

            <div
              style={{
                padding: '12px',
                background: '#ddf4ff',
                borderRadius: '6px',
                fontSize: '13px',
                color: '#0969da',
              }}
            >
              💡 提示：<br />
              • 领域和子类型可以自定义，用于组织和分类提示词<br />
              • 相同领域的模板会显示在同一分组下<br />
              • 子类型可选，用于更细粒度的分类
            </div>
          </div>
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
            onClick={onClose}
            style={{
              padding: '8px 16px',
              fontSize: '14px',
              border: '1px solid #d0d7de',
              borderRadius: '6px',
              background: 'white',
              cursor: 'pointer',
            }}
          >
            取消
          </button>
          <button
            onClick={handleSubmit}
            style={{
              padding: '8px 16px',
              fontSize: '14px',
              border: 'none',
              borderRadius: '6px',
              background: '#0969da',
              color: 'white',
              cursor: 'pointer',
            }}
          >
            创建模板
          </button>
        </div>
      </div>
    </div>
  );
}

// 生成提示词对话框
interface GeneratePromptDialogProps {
  onClose: () => void;
  onGenerated: () => void;
}

function GeneratePromptDialog({ onClose, onGenerated }: GeneratePromptDialogProps) {
  const [articles, setArticles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedArticle, setSelectedArticle] = useState<number | null>(null);
  const [generatedPrompt, setGeneratedPrompt] = useState<{
    prompt: string;
    name: string;
    suggestion: string;
  } | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [domain, setDomain] = useState('');
  const [subtype, setSubtype] = useState('');

  useEffect(() => {
    loadSuitableArticles();
  }, []);

  const loadSuitableArticles = async () => {
    setLoading(true);
    try {
      const data = await api.prompts.getSuitableArticles();
      setArticles(data);
    } catch (error) {
      console.error('加载文章失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerate = async () => {
    if (!selectedArticle) return;

    setIsGenerating(true);
    try {
      const result = await api.prompts.generateFromArticle(selectedArticle);
      setGeneratedPrompt(result);
      setDomain('');
      setSubtype('');
    } catch (error) {
      alert('生成失败: ' + (error as Error).message);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSave = async () => {
    if (!selectedArticle || !generatedPrompt || !domain.trim()) {
      alert('请填写完整信息');
      return;
    }

    try {
      await api.prompts.createOptimized(selectedArticle, domain.trim(), subtype.trim() || undefined);
      alert('保存成功！');
      onGenerated();
    } catch (error) {
      alert('保存失败: ' + (error as Error).message);
    }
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
        zIndex: 1001,
      }}
      onClick={onClose}
    >
      <div
        style={{
          background: 'white',
          borderRadius: '8px',
          width: '90%',
          maxWidth: '900px',
          maxHeight: '85vh',
          display: 'flex',
          flexDirection: 'column',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            padding: '20px 24px',
            borderBottom: '1px solid #d0d7de',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <h3 style={{ margin: 0, fontSize: '18px' }}>✨ 从成功案例生成提示词</h3>
          <button
            onClick={onClose}
            style={{
              padding: '6px 12px',
              fontSize: '13px',
              border: '1px solid #d0d7de',
              borderRadius: '6px',
              background: 'white',
              cursor: 'pointer',
            }}
          >
            关闭
          </button>
        </div>

        <div style={{ flex: 1, overflow: 'auto', padding: '20px 24px' }}>
          {!generatedPrompt ? (
            <>
              <div style={{ marginBottom: '16px', fontSize: '14px', color: '#59636e' }}>
                选择一篇表现优秀的文章，AI将分析其成功要素并生成优化的提示词模板
              </div>

              {loading ? (
                <div style={{ textAlign: 'center', padding: '40px', color: '#59636e' }}>
                  加载中...
                </div>
              ) : articles.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '40px', color: '#59636e' }}>
                  暂无适合生成的文章（需要有发布数据）
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {articles.map((article) => (
                    <div
                      key={article.article_id}
                      onClick={() => setSelectedArticle(article.article_id)}
                      style={{
                        padding: '16px',
                        border: '1px solid #d0d7de',
                        borderRadius: '6px',
                        cursor: 'pointer',
                        background:
                          selectedArticle === article.article_id ? '#ddf4ff' : 'white',
                      }}
                    >
                      <div style={{ fontWeight: 600, marginBottom: '8px', fontSize: '14px' }}>
                        {article.article_title}
                      </div>
                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns: 'repeat(3, 1fr)',
                          gap: '8px',
                          fontSize: '12px',
                          color: '#59636e',
                        }}
                      >
                        <div>观看数: {article.views}</div>
                        <div>完读率: {article.read_rate}%</div>
                        <div>互动率: {article.engagement_rate}%</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div>
              <div
                style={{
                  marginBottom: '16px',
                  padding: '12px',
                  background: '#ddf4ff',
                  borderRadius: '6px',
                  fontSize: '14px',
                }}
              >
                <div style={{ fontWeight: 600, marginBottom: '8px' }}>📝 {generatedPrompt.name}</div>
                <div style={{ fontSize: '13px', color: '#59636e', marginBottom: '12px' }}>
                  {generatedPrompt.suggestion}
                </div>

                <div style={{ marginBottom: '12px' }}>
                  <label style={{ fontSize: '13px', fontWeight: 600, marginBottom: '4px', display: 'block' }}>
                    领域分类 *
                  </label>
                  <input
                    type="text"
                    value={domain}
                    onChange={(e) => setDomain(e.target.value)}
                    placeholder="如：商业、技术、生活等"
                    style={{
                      width: '100%',
                      padding: '8px',
                      fontSize: '14px',
                      border: '1px solid #d0d7de',
                      borderRadius: '6px',
                    }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '13px', fontWeight: 600, marginBottom: '4px', display: 'block' }}>
                    子类型（可选）
                  </label>
                  <input
                    type="text"
                    value={subtype}
                    onChange={(e) => setSubtype(e.target.value)}
                    placeholder="如：数据驱动、案例分析等"
                    style={{
                      width: '100%',
                      padding: '8px',
                      fontSize: '14px',
                      border: '1px solid #d0d7de',
                      borderRadius: '6px',
                    }}
                  />
                </div>
              </div>

              <div>
                <div style={{ fontSize: '14px', fontWeight: 600, marginBottom: '8px' }}>
                  生成的提示词内容：
                </div>
                <pre
                  style={{
                    margin: 0,
                    padding: '12px',
                    background: '#f6f8fa',
                    borderRadius: '6px',
                    fontSize: '13px',
                    fontFamily: 'monospace',
                    whiteSpace: 'pre-wrap',
                    wordWrap: 'break-word',
                    maxHeight: '300px',
                    overflow: 'auto',
                  }}
                >
                  {generatedPrompt.prompt}
                </pre>
              </div>
            </div>
          )}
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
          {!generatedPrompt ? (
            <>
              <button
                onClick={onClose}
                style={{
                  padding: '8px 16px',
                  fontSize: '14px',
                  border: '1px solid #d0d7de',
                  borderRadius: '6px',
                  background: 'white',
                  cursor: 'pointer',
                }}
              >
                取消
              </button>
              <button
                onClick={handleGenerate}
                disabled={!selectedArticle || isGenerating}
                style={{
                  padding: '8px 16px',
                  fontSize: '14px',
                  border: 'none',
                  borderRadius: '6px',
                  background: !selectedArticle || isGenerating ? '#959da5' : '#2da44e',
                  color: 'white',
                  cursor: !selectedArticle || isGenerating ? 'not-allowed' : 'pointer',
                }}
              >
                {isGenerating ? '生成中...' : '生成提示词'}
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => setGeneratedPrompt(null)}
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
              <button
                onClick={handleSave}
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
                保存模板
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

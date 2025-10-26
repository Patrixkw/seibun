/**
 * 版本历史组件
 */

import React, { useEffect, useState } from 'react';
import './VersionHistory.css';
import { api } from '../api';

interface Version {
  id: number;
  draft_id: number;
  version_number: number;
  content: string;
  change_summary?: string;
  created_at: string;
}

interface VersionHistoryProps {
  draftId: number;
  currentVersion: number;
  onClose: () => void;
  onRestore: (versionNumber: number) => void;
}

export function VersionHistory({
  draftId,
  currentVersion,
  onClose,
  onRestore,
}: VersionHistoryProps) {
  const [versions, setVersions] = useState<Version[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedVersion, setSelectedVersion] = useState<number | null>(null);
  const [compareMode, setCompareMode] = useState(false);
  const [compareVersions, setCompareVersions] = useState<[number, number] | null>(null);

  useEffect(() => {
    loadVersions();
  }, [draftId]);

  const loadVersions = async () => {
    try {
      setLoading(true);
      const data = await api.draft.getVersions(draftId);
      setVersions(data);
    } catch (error) {
      console.error('加载版本历史失败:', error);
      alert('加载版本历史失败');
    } finally {
      setLoading(false);
    }
  };

  const handleRestore = async (versionNumber: number) => {
    if (!confirm(`确定要恢复到版本 v${versionNumber} 吗？`)) return;

    try {
      await api.draft.revert(draftId, versionNumber);
      onRestore(versionNumber);
      onClose();
    } catch (error) {
      console.error('恢复版本失败:', error);
      alert('恢复版本失败: ' + (error as Error).message);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  // 简单的逐行diff算法
  const computeDiff = (text1: string, text2: string) => {
    const lines1 = text1.split('\n');
    const lines2 = text2.split('\n');
    const maxLen = Math.max(lines1.length, lines2.length);

    const result: Array<{
      type: 'same' | 'removed' | 'added' | 'modified';
      line1?: string;
      line2?: string;
      index: number;
    }> = [];

    for (let i = 0; i < maxLen; i++) {
      const l1 = lines1[i];
      const l2 = lines2[i];

      if (l1 === undefined && l2 !== undefined) {
        // 只存在于版本2
        result.push({ type: 'added', line2: l2, index: i });
      } else if (l1 !== undefined && l2 === undefined) {
        // 只存在于版本1
        result.push({ type: 'removed', line1: l1, index: i });
      } else if (l1 === l2) {
        // 相同
        result.push({ type: 'same', line1: l1, line2: l2, index: i });
      } else {
        // 修改
        result.push({ type: 'modified', line1: l1, line2: l2, index: i });
      }
    }

    return result;
  };

  return (
    <div className="version-history-overlay">
      <div className="version-history-modal">
        {/* 标题栏 */}
        <div className="version-history-header">
          <h2>版本历史</h2>
          <button className="close-button" onClick={onClose}>
            ×
          </button>
        </div>

        {/* 工具栏 */}
        <div className="version-history-toolbar">
          <button
            className={`toolbar-button ${!compareMode ? 'active' : ''}`}
            onClick={() => {
              setCompareMode(false);
              setCompareVersions(null);
            }}
          >
            📋 版本列表
          </button>
          <button
            className={`toolbar-button ${compareMode ? 'active' : ''}`}
            onClick={() => setCompareMode(true)}
          >
            📊 版本对比
          </button>
        </div>

        {/* 内容区域 */}
        <div className="version-history-content">
          {loading ? (
            <div className="loading">加载中...</div>
          ) : versions.length === 0 ? (
            <div className="empty">暂无版本历史</div>
          ) : (
            <>
              {!compareMode ? (
                // 版本列表模式
                <div className="version-list">
                  {versions.map((version) => (
                    <div
                      key={version.id}
                      className={`version-item ${
                        version.version_number === currentVersion ? 'current' : ''
                      }`}
                      onClick={() => setSelectedVersion(version.version_number)}
                    >
                      <div className="version-header">
                        <div className="version-title">
                          <span className="version-number">v{version.version_number}</span>
                          {version.version_number === currentVersion && (
                            <span className="current-badge">当前版本</span>
                          )}
                        </div>
                        <div className="version-date">{formatDate(version.created_at)}</div>
                      </div>

                      {version.change_summary && (
                        <div className="version-summary">{version.change_summary}</div>
                      )}

                      {selectedVersion === version.version_number && (
                        <div className="version-content">
                          <div className="content-preview">
                            {version.content.substring(0, 200)}
                            {version.content.length > 200 && '...'}
                          </div>
                          <div className="version-actions">
                            {version.version_number !== currentVersion && (
                              <button
                                className="action-button restore"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleRestore(version.version_number);
                                }}
                              >
                                恢复此版本
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                // 版本对比模式
                <div className="version-compare">
                  <p className="compare-hint">选择两个版本进行对比</p>
                  <div className="compare-selection">
                    <select
                      value={compareVersions?.[0] || ''}
                      onChange={(e) => {
                        const v1 = parseInt(e.target.value);
                        const v2 = compareVersions?.[1];
                        if (v2) {
                          setCompareVersions([v1, v2]);
                        } else {
                          setCompareVersions([v1, versions[0].version_number]);
                        }
                      }}
                    >
                      <option value="">选择版本1</option>
                      {versions.map((v) => (
                        <option key={v.id} value={v.version_number}>
                          v{v.version_number} - {formatDate(v.created_at)}
                        </option>
                      ))}
                    </select>

                    <span className="vs">VS</span>

                    <select
                      value={compareVersions?.[1] || ''}
                      onChange={(e) => {
                        const v2 = parseInt(e.target.value);
                        const v1 = compareVersions?.[0];
                        if (v1) {
                          setCompareVersions([v1, v2]);
                        } else {
                          setCompareVersions([versions[0].version_number, v2]);
                        }
                      }}
                    >
                      <option value="">选择版本2</option>
                      {versions.map((v) => (
                        <option key={v.id} value={v.version_number}>
                          v{v.version_number} - {formatDate(v.created_at)}
                        </option>
                      ))}
                    </select>
                  </div>

                  {compareVersions && (() => {
                    const v1Content = versions.find((v) => v.version_number === compareVersions[0])?.content || '';
                    const v2Content = versions.find((v) => v.version_number === compareVersions[1])?.content || '';
                    const diff = computeDiff(v1Content, v2Content);

                    return (
                      <div className="compare-result">
                        {/* 左侧：版本1 */}
                        <div className="compare-panel">
                          <h3>v{compareVersions[0]}</h3>
                          <div className="compare-content">
                            {diff.map((item, idx) => {
                              if (item.type === 'same') {
                                return (
                                  <div key={idx} className="diff-line same">
                                    {item.line1}
                                  </div>
                                );
                              } else if (item.type === 'removed') {
                                return (
                                  <div key={idx} className="diff-line removed">
                                    {item.line1}
                                  </div>
                                );
                              } else if (item.type === 'modified') {
                                return (
                                  <div key={idx} className="diff-line modified">
                                    {item.line1}
                                  </div>
                                );
                              } else if (item.type === 'added') {
                                // 在左侧显示为空行
                                return (
                                  <div key={idx} className="diff-line empty">
                                    &nbsp;
                                  </div>
                                );
                              }
                              return null;
                            })}
                          </div>
                        </div>

                        {/* 右侧：版本2 */}
                        <div className="compare-panel">
                          <h3>v{compareVersions[1]}</h3>
                          <div className="compare-content">
                            {diff.map((item, idx) => {
                              if (item.type === 'same') {
                                return (
                                  <div key={idx} className="diff-line same">
                                    {item.line2}
                                  </div>
                                );
                              } else if (item.type === 'added') {
                                return (
                                  <div key={idx} className="diff-line added">
                                    {item.line2}
                                  </div>
                                );
                              } else if (item.type === 'modified') {
                                return (
                                  <div key={idx} className="diff-line modified">
                                    {item.line2}
                                  </div>
                                );
                              } else if (item.type === 'removed') {
                                // 在右侧显示为空行
                                return (
                                  <div key={idx} className="diff-line empty">
                                    &nbsp;
                                  </div>
                                );
                              }
                              return null;
                            })}
                          </div>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

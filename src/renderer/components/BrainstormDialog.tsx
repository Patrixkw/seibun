/**
 * 头脑风暴对话框
 */

import React, { useState, useEffect } from 'react';
import { api } from '../api';

interface BrainstormDialogProps {
  isOpen: boolean;
  selectedSources?: number[];
  projectId: number;
  onClose: () => void;
  onSubmit: (options: {
    sourceIds: number[];
    domain?: string;
    subtype?: string;
    count: number;
  }) => void;
}

export function BrainstormDialog({
  isOpen,
  selectedSources = [],
  projectId,
  onClose,
  onSubmit,
}: BrainstormDialogProps) {
  const [domain, setDomain] = useState('');
  const [subtype, setSubtype] = useState('');
  const [count, setCount] = useState(5);
  const [isGenerating, setIsGenerating] = useState(false);
  const [sources, setSources] = useState<any[]>([]);
  const [selectedSourceIds, setSelectedSourceIds] = useState<number[]>(selectedSources);

  useEffect(() => {
    if (isOpen) {
      // 加载项目下的所有信源
      api.source.getByProject(projectId).then((data) => {
        setSources(data);
      }).catch(console.error);

      // 重置选中的信源
      setSelectedSourceIds(selectedSources);
    }
  }, [isOpen, projectId, selectedSources]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (selectedSourceIds.length === 0) {
      alert('请至少选择一个信源');
      return;
    }

    setIsGenerating(true);

    try {
      await onSubmit({
        sourceIds: selectedSourceIds,
        domain: domain || undefined,
        subtype: subtype || undefined,
        count,
      });
      onClose();
    } catch (error) {
      console.error('头脑风暴失败:', error);
      alert('生成选题失败: ' + (error as Error).message);
    } finally {
      setIsGenerating(false);
    }
  };

  const toggleSource = (sourceId: number) => {
    if (selectedSourceIds.includes(sourceId)) {
      setSelectedSourceIds(selectedSourceIds.filter(id => id !== sourceId));
    } else {
      setSelectedSourceIds([...selectedSourceIds, sourceId]);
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
      onMouseDown={onClose}
    >
      <div
        style={{
          background: 'white',
          borderRadius: '8px',
          padding: '24px',
          width: '480px',
        }}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <h2 style={{ margin: '0 0 16px 0', fontSize: '18px' }}>头脑风暴</h2>

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px' }}>
              选择信源 *
            </label>
            <div
              style={{
                maxHeight: '200px',
                overflow: 'auto',
                border: '1px solid #d0d7de',
                borderRadius: '6px',
                padding: '8px',
              }}
            >
              {sources.length === 0 ? (
                <div style={{ textAlign: 'center', color: '#59636e', padding: '20px' }}>
                  暂无信源，请先创建信源
                </div>
              ) : (
                sources.map((source) => (
                  <div
                    key={source.id}
                    onClick={() => toggleSource(source.id)}
                    style={{
                      padding: '8px',
                      marginBottom: '4px',
                      background: selectedSourceIds.includes(source.id) ? '#ddf4ff' : 'white',
                      border: selectedSourceIds.includes(source.id) ? '1px solid #0969da' : '1px solid #d0d7de',
                      borderRadius: '4px',
                      cursor: 'pointer',
                      fontSize: '13px',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <input
                        type="checkbox"
                        checked={selectedSourceIds.includes(source.id)}
                        onChange={() => {}}
                        style={{ cursor: 'pointer' }}
                      />
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 600, marginBottom: '2px' }}>{source.title}</div>
                        <div
                          style={{
                            color: '#59636e',
                            fontSize: '12px',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {source.content.substring(0, 60)}...
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
            <div
              style={{
                marginTop: '8px',
                fontSize: '13px',
                color: '#59636e',
              }}
            >
              已选择 <strong>{selectedSourceIds.length}</strong> 个信源
            </div>
          </div>
          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', marginBottom: '4px', fontSize: '14px' }}>
              领域（可选）
            </label>
            <input
              type="text"
              value={domain}
              onChange={(e) => setDomain(e.target.value)}
              placeholder="例如：商业洞察、科技评论、学术研究..."
              style={{
                width: '100%',
                padding: '8px',
                fontSize: '14px',
                border: '1px solid #d0d7de',
                borderRadius: '6px',
              }}
            />
          </div>

          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', marginBottom: '4px', fontSize: '14px' }}>
              子类型（可选）
            </label>
            <input
              type="text"
              value={subtype}
              onChange={(e) => setSubtype(e.target.value)}
              placeholder="例如：深度分析、案例研究、行业观察..."
              style={{
                width: '100%',
                padding: '8px',
                fontSize: '14px',
                border: '1px solid #d0d7de',
                borderRadius: '6px',
              }}
            />
          </div>

          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', marginBottom: '4px', fontSize: '14px' }}>
              生成数量
            </label>
            <input
              type="number"
              min={1}
              max={10}
              value={count}
              onChange={(e) => setCount(parseInt(e.target.value))}
              style={{
                width: '100%',
                padding: '8px',
                fontSize: '14px',
                border: '1px solid #d0d7de',
                borderRadius: '6px',
              }}
            />
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'flex-end',
              gap: '8px',
              marginTop: '24px',
            }}
          >
            <button
              type="button"
              onClick={onClose}
              disabled={isGenerating}
              style={{
                padding: '8px 16px',
                fontSize: '14px',
                border: '1px solid #d0d7de',
                borderRadius: '6px',
                background: 'white',
                cursor: isGenerating ? 'not-allowed' : 'pointer',
                opacity: isGenerating ? 0.6 : 1,
              }}
            >
              取消
            </button>
            <button
              type="submit"
              disabled={isGenerating}
              style={{
                padding: '8px 16px',
                fontSize: '14px',
                border: 'none',
                borderRadius: '6px',
                background: isGenerating ? '#6c757d' : '#0969da',
                color: 'white',
                cursor: isGenerating ? 'not-allowed' : 'pointer',
              }}
            >
              {isGenerating ? '生成中...' : '开始生成'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

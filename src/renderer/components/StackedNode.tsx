/**
 * 堆叠节点组件 - 用于展示多模型生成的多个版本
 */

import React, { useState } from 'react';
import { Handle, Position, NodeProps } from '@xyflow/react';
import './StackedNode.css';

export interface StackedNodeData {
  id: string;
  groupId: string;
  nodeType: 'draft' | 'topic';
  title: string;
  items: Array<{
    id: number;
    title?: string;
    content: string;
    version?: string;
    modelProvider?: string;
    modelName?: string;
    isAdopted?: boolean;
  }>;
  onNodeClick?: (nodeId: number) => void;
  onItemAdopt?: (itemId: number) => void;
}

export function StackedNode({ data: nodeData, selected }: NodeProps) {
  const data = nodeData as unknown as StackedNodeData;
  const [isExpanded, setIsExpanded] = useState(false);

  const adoptedItem = data.items.find(item => item.isAdopted);
  const adoptCount = data.items.filter(item => item.isAdopted).length;
  const totalCount = data.items.length;

  // 获取模型显示名称
  const getModelDisplayName = (provider?: string, modelName?: string) => {
    if (!provider) return '未知';
    if (provider === 'anthropic') return 'Claude';
    if (provider === 'openai') return 'GPT-4';
    if (provider === 'deepseek') return 'DeepSeek';
    if (provider === 'moonshot') return 'Kimi';
    if (provider === 'siliconflow') return 'SiliconFlow';
    return provider;
  };

  return (
    <div
      className={`stacked-node ${selected ? 'selected' : ''} ${data.nodeType}`}
      style={{
        background: data.nodeType === 'draft' ? '#f0f9ff' : '#fef3c7',
        border: selected ? '3px solid #0969da' : '2px solid #3b82f6',
        borderRadius: '8px',
        minWidth: '240px',
        maxWidth: '320px',
        boxShadow: selected ? '0 4px 12px rgba(9,105,218,0.3)' : '0 2px 6px rgba(0,0,0,0.1)',
        transition: 'all 0.2s ease',
        position: 'relative',
      }}
    >
      <Handle type="target" position={Position.Left} />

      {/* 堆叠指示器 */}
      <div className="stack-indicator">
        ×{totalCount}
      </div>

      {/* 已采用标记 */}
      {adoptCount > 0 && (
        <div className="adopted-indicator" title={`已采用 ${adoptCount} 个版本`}>
          ⭐
        </div>
      )}

      {/* 主要内容区域 */}
      <div className="stacked-node-content">
        <div className="stacked-node-header">
          <div className="stacked-node-title">{data.title}</div>
          <div className="stacked-node-type">
            {data.nodeType === 'draft' ? '初稿' : '选题'} 堆栈
          </div>
        </div>

        {/* 主要项目展示 */}
        <div className="stacked-node-main">
          {adoptedItem ? (
            <div className="adopted-item">
              <div className="item-header">
                <span className="item-source">
                  {getModelDisplayName(adoptedItem.modelProvider, adoptedItem.modelName)}
                </span>
                <span className="item-version">v{adoptedItem.version || '1.0'}</span>
              </div>
              <div className="item-preview">
                {adoptedItem.content.substring(0, 80)}...
              </div>
            </div>
          ) : (
            <div className="no-adopted-item">
              {totalCount} 个版本待选择
            </div>
          )}
        </div>

        {/* 操作按钮 */}
        <div className="stacked-node-actions">
          <button
            className="expand-button"
            onClick={() => setIsExpanded(!isExpanded)}
          >
            {isExpanded ? '收起 ▲' : '展开 ▼'}
          </button>
        </div>
      </div>

      {/* 展开的堆叠详情 */}
      {isExpanded && (
        <div className="stack-details-panel">
          <div className="stack-details-header">
            <span>所有版本 ({totalCount})</span>
          </div>
          <div className="stack-details-list">
            {data.items.map((item, index) => (
              <div
                key={item.id}
                className={`stack-item ${item.isAdopted ? 'adopted' : ''}`}
                style={{
                  position: 'absolute',
                  top: `${index * 10}px`,
                  left: `${index * 8}px`,
                  zIndex: index,
                }}
              >
                <div className="stack-item-header">
                  <span className="stack-item-index">{index + 1}</span>
                  <span className="stack-item-model">
                    {getModelDisplayName(item.modelProvider, item.modelName)}
                  </span>
                  {item.isAdopted && <span className="adopted-badge">★</span>}
                </div>
                <div
                  className="stack-item-content"
                  onClick={() => data.onNodeClick?.(item.id)}
                  title="点击查看详情"
                >
                  {item.content.substring(0, 60)}...
                </div>
                {data.nodeType === 'draft' && (
                  <div className="stack-item-actions">
                    {!item.isAdopted && (
                      <button
                        className="adopt-button"
                        onClick={() => data.onItemAdopt?.(item.id)}
                        title="采用此版本"
                      >
                        采用
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      <Handle type="source" position={Position.Right} />
    </div>
  );
}
/**
 * 初稿卡片组件 - Canvas 节点
 */

import React from 'react';
import { Handle, Position, NodeProps } from '@xyflow/react';

export interface DraftCardData {
  id: number;
  title: string;
  content: string;
  status?: 'draft' | 'reviewing' | 'revising' | 'completed';
  version?: string; // 语义化版本，如 '1.0', '1.5'
}

export function DraftCard({ data: nodeData, selected }: NodeProps) {
  const data = nodeData as unknown as DraftCardData;
  return (
    <div
      style={{
        padding: '12px 16px',
        background: data.status === 'completed' ? '#f0f9ff' : '#f0fdf4',
        border: selected
          ? '3px solid #0969da'
          : data.status === 'completed'
          ? '2px solid #0ea5e9'
          : '2px solid #22c55e',
        borderRadius: '8px',
        minWidth: '240px',
        maxWidth: '320px',
        boxShadow: selected ? '0 4px 12px rgba(9,105,218,0.3)' : '0 1px 3px rgba(0,0,0,0.1)',
        transition: 'all 0.2s ease',
      }}
    >
      <Handle type="target" position={Position.Left} />
      <Handle type="source" position={Position.Right} />

      {/* 标题栏 */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
        <div
          style={{
            fontSize: '14px',
            fontWeight: 600,
            color: '#1f2328',
            flex: 1,
          }}
        >
          {data.title}
        </div>
        {data.status === 'completed' && (
          <span
            style={{
              fontSize: '11px',
              padding: '2px 8px',
              background: '#0ea5e9',
              borderRadius: '12px',
              color: 'white',
            }}
          >
            已定稿
          </span>
        )}
      </div>

      {/* 内容预览 */}
      <div
        style={{
          fontSize: '12px',
          color: '#59636e',
          marginBottom: '8px',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          display: '-webkit-box',
          WebkitLineClamp: 3,
          WebkitBoxOrient: 'vertical',
          lineHeight: '1.5',
        }}
      >
        {data.content}
      </div>

      {/* 元信息 */}
      <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
        <span
          style={{
            fontSize: '11px',
            color: '#59636e',
          }}
        >
          📝 初稿
        </span>
        {data.version && (
          <span
            style={{
              fontSize: '11px',
              padding: '2px 8px',
              background: data.status === 'completed' ? '#e0f2fe' : '#dcfce7',
              borderRadius: '12px',
              color: data.status === 'completed' ? '#0369a1' : '#15803d',
            }}
          >
            v{data.version}
          </span>
        )}
      </div>
    </div>
  );
}

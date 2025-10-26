/**
 * 信源卡片组件
 */

import React from 'react';
import { Handle, Position, NodeProps } from '@xyflow/react';

export interface SourceCardData {
  id: number;
  content: string;
  source_type?: string;
  author?: string;
  tags?: string;
}

export function SourceCard({ data: nodeData, selected }: NodeProps) {
  const data = nodeData as unknown as SourceCardData;
  return (
    <div
      style={{
        padding: '12px 16px',
        background: 'white',
        border: selected ? '2px solid #0969da' : '1px solid #d0d7de',
        borderRadius: '8px',
        minWidth: '240px',
        maxWidth: '320px',
        boxShadow: selected ? '0 4px 12px rgba(9,105,218,0.3)' : '0 1px 3px rgba(0,0,0,0.1)',
        transition: 'all 0.2s ease',
      }}
    >
      <Handle type="source" position={Position.Right} />

      {/* 内容预览 */}
      <div
        style={{
          fontSize: '13px',
          color: '#1f2328',
          marginBottom: '8px',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          display: '-webkit-box',
          WebkitLineClamp: 4,
          WebkitBoxOrient: 'vertical',
          lineHeight: '1.5',
        }}
      >
        {data.content}
      </div>

      {/* 元信息 */}
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
        {data.source_type && (
          <span
            style={{
              fontSize: '11px',
              padding: '2px 8px',
              background: '#eff1f3',
              borderRadius: '12px',
              color: '#59636e',
            }}
          >
            {data.source_type}
          </span>
        )}
        {data.author && (
          <span
            style={{
              fontSize: '11px',
              padding: '2px 8px',
              background: '#eff1f3',
              borderRadius: '12px',
              color: '#59636e',
            }}
          >
            {data.author}
          </span>
        )}
        {data.tags && (
          <span
            style={{
              fontSize: '11px',
              padding: '2px 8px',
              background: '#ddf4ff',
              borderRadius: '12px',
              color: '#0969da',
            }}
          >
            {data.tags}
          </span>
        )}
      </div>
    </div>
  );
}

/**
 * 选题卡片组件
 */

import React from 'react';
import { Handle, Position, NodeProps } from '@xyflow/react';

export interface TopicCardData {
  id: number;
  title: string;
  description?: string;
  status: 'idea' | 'selected' | 'dropped';
  priority?: number;
}

export function TopicCard({ data: nodeData, selected }: NodeProps) {
  const data = nodeData as unknown as TopicCardData;
  const statusColors = {
    idea: { bg: '#fff8dc', border: '#f0ad4e', text: '#8a6d3b' },
    selected: { bg: '#d4edda', border: '#28a745', text: '#155724' },
    dropped: { bg: '#f8d7da', border: '#dc3545', text: '#721c24' },
  };

  const statusLabels = {
    idea: '创意',
    selected: '已选',
    dropped: '放弃',
  };

  const colors = statusColors[data.status];

  return (
    <div
      style={{
        padding: '12px 16px',
        background: colors.bg,
        border: selected ? '3px solid #0969da' : `2px solid ${colors.border}`,
        borderRadius: '8px',
        minWidth: '280px',
        maxWidth: '360px',
        boxShadow: selected ? '0 4px 12px rgba(9,105,218,0.3)' : '0 2px 4px rgba(0,0,0,0.1)',
        transition: 'all 0.2s ease',
      }}
    >
      <Handle type="target" position={Position.Left} />
      <Handle type="source" position={Position.Right} />

      {/* 状态和优先级 */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '8px',
        }}
      >
        <span
          style={{
            fontSize: '11px',
            fontWeight: 600,
            padding: '2px 8px',
            background: colors.border,
            color: 'white',
            borderRadius: '4px',
          }}
        >
          {statusLabels[data.status]}
        </span>
        {data.priority && (
          <span
            style={{
              fontSize: '11px',
              color: colors.text,
              fontWeight: 600,
            }}
          >
            {'★'.repeat(data.priority)}
          </span>
        )}
      </div>

      {/* 标题 */}
      <div
        style={{
          fontSize: '15px',
          fontWeight: 600,
          marginBottom: '8px',
          color: '#1f2328',
          lineHeight: '1.4',
        }}
      >
        {data.title}
      </div>

      {/* 描述 */}
      {data.description && (
        <div
          style={{
            fontSize: '12px',
            color: '#59636e',
            lineHeight: '1.5',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            display: '-webkit-box',
            WebkitLineClamp: 4,
            WebkitBoxOrient: 'vertical',
          }}
        >
          {data.description}
        </div>
      )}
    </div>
  );
}

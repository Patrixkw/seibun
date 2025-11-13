/**
 * 成文卡片组件 - Canvas 节点
 */

import React from 'react';
import { Handle, Position, NodeProps } from '@xyflow/react';

export interface ArticleCardData {
  id: number;
  title: string;
  content: string;
  version?: string; // 语义化版本
  published_at?: string;
  finalized_at?: string;
}

export function ArticleCard({ data: nodeData, selected }: NodeProps) {
  const data = nodeData as unknown as ArticleCardData;
  return (
    <div
      style={{
        padding: '12px 16px',
        background: '#faf5ff',
        border: selected ? '3px solid #0969da' : '2px solid #a855f7',
        borderRadius: '8px',
        minWidth: '240px',
        maxWidth: '320px',
        boxShadow: selected ? '0 4px 12px rgba(9,105,218,0.3)' : '0 1px 3px rgba(0,0,0,0.1)',
        transition: 'all 0.2s ease',
      }}
    >
      <Handle type="target" position={Position.Left} />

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
          {data.title || '未命名成文'}
        </div>
        {data.published_at && (
          <span
            style={{
              fontSize: '11px',
              padding: '2px 8px',
              background: '#a855f7',
              borderRadius: '12px',
              color: 'white',
            }}
          >
            已发布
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
      <div style={{ display: 'flex', gap: '8px', flexDirection: 'column' }}>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <span
            style={{
              fontSize: '11px',
              color: '#59636e',
            }}
          >
            ✅ 成文
          </span>
          {data.version && (
            <span
              style={{
                fontSize: '11px',
                padding: '2px 8px',
                background: '#f3e8ff',
                borderRadius: '12px',
                color: '#7c3aed',
              }}
            >
              v{data.version}
            </span>
          )}
        </div>
        {data.finalized_at && (
          <span
            style={{
              fontSize: '11px',
              color: '#6b7280',
            }}
          >
            定稿: {new Date(data.finalized_at).toLocaleDateString()}
          </span>
        )}
        {data.published_at && (
          <span
            style={{
              fontSize: '11px',
              color: '#6b7280',
            }}
          >
            发布: {new Date(data.published_at).toLocaleDateString()}
          </span>
        )}
      </div>
    </div>
  );
}

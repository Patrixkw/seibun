/**
 * 生成中/失败节点卡片
 */

import React from 'react';
import { Handle, Position } from '@xyflow/react';

interface GeneratingCardProps {
  data: {
    status: 'generating' | 'failed';
    type: 'topic' | 'draft' | 'article';
    error?: string;
  };
}

export function GeneratingCard({ data }: GeneratingCardProps) {
  const isGenerating = data.status === 'generating';
  const isFailed = data.status === 'failed';

  const typeLabels = {
    topic: '选题',
    draft: '初稿',
    article: '成文',
  };

  const getBackgroundColor = () => {
    if (isGenerating) return '#f0f8ff'; // 浅蓝色
    if (isFailed) return '#ffe0e0'; // 浅红色
    return 'white';
  };

  const getBorderColor = () => {
    if (isGenerating) return '#0969da';
    if (isFailed) return '#cf222e';
    return '#d0d7de';
  };

  return (
    <div
      style={{
        background: getBackgroundColor(),
        border: `2px ${isFailed ? 'solid' : 'dashed'} ${getBorderColor()}`,
        borderRadius: '8px',
        padding: '16px',
        minWidth: '200px',
        maxWidth: '250px',
        boxShadow: isGenerating ? '0 2px 8px rgba(9,105,218,0.2)' : '0 2px 8px rgba(0,0,0,0.1)',
        animation: isGenerating ? 'pulse 2s ease-in-out infinite' : 'none',
      }}
    >
      <Handle type="target" position={Position.Left} />

      <div style={{ textAlign: 'center' }}>
        {isGenerating && (
          <>
            <div style={{ fontSize: '32px', marginBottom: '8px' }}>🔄</div>
            <div style={{ fontSize: '14px', fontWeight: 600, color: '#0969da', marginBottom: '4px' }}>
              正在生成{typeLabels[data.type]}...
            </div>
            <div style={{ fontSize: '12px', color: '#59636e' }}>
              AI正在处理，请稍候
            </div>
          </>
        )}

        {isFailed && (
          <>
            <div style={{ fontSize: '32px', marginBottom: '8px' }}>❌</div>
            <div style={{ fontSize: '14px', fontWeight: 600, color: '#cf222e', marginBottom: '4px' }}>
              生成{typeLabels[data.type]}失败
            </div>
            <div
              style={{
                fontSize: '12px',
                color: '#59636e',
                padding: '8px',
                background: 'rgba(207,34,46,0.05)',
                borderRadius: '4px',
                marginTop: '8px',
                wordWrap: 'break-word',
              }}
            >
              {data.error || '未知错误'}
            </div>
          </>
        )}
      </div>

      <Handle type="source" position={Position.Right} />

      <style>
        {`
          @keyframes pulse {
            0%, 100% {
              transform: scale(1);
              opacity: 1;
            }
            50% {
              transform: scale(1.02);
              opacity: 0.95;
            }
          }
        `}
      </style>
    </div>
  );
}

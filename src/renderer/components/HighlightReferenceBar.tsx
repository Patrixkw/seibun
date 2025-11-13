/**
 * 高亮参考条组件 - 显示在编辑器顶部
 */

import React, { useState, useRef } from 'react';
import './HighlightReferenceBar.css';

export interface HighlightedItem {
  id: number;
  content: string;
  draftProvider?: string;
  draftModelName?: string;
  draftVersion?: string;
  isAdopted?: boolean;
}

export interface HighlightReferenceBarProps {
  highlights: HighlightedItem[];
  onInsert: (highlight: HighlightedItem) => void;
  onToggleCollapse?: () => void;
  compact?: boolean;
}

export function HighlightReferenceBar({
  highlights,
  onInsert,
  onToggleCollapse,
  compact = false,
}: HighlightReferenceBarProps) {
  const [isCollapsed, setIsCollapsed] = useState(compact);
  const barRef = useRef<HTMLDivElement>(null);

  // 获取模型显示名称
  const getModelDisplayName = (provider?: string) => {
    if (!provider) return '未知';
    if (provider === 'anthropic') return 'Claude';
    if (provider === 'openai') return 'GPT-4';
    if (provider === 'deepseek') return 'DeepSeek';
    if (provider === 'moonshot') return 'Kimi';
    if (provider === 'siliconflow') return 'SiliconFlow';
    return provider;
  };

  // 处理拖拽
  const handleDragStart = (e: React.DragEvent, highlight: HighlightedItem) => {
    e.dataTransfer.setData('highlight', JSON.stringify(highlight));
    e.dataTransfer.effectAllowed = 'copy';
  };

  const handleToggleCollapse = () => {
    setIsCollapsed(!isCollapsed);
    onToggleCollapse?.();
  };

  if (highlights.length === 0) {
    return null;
  }

  return (
    <div
      ref={barRef}
      className={`highlight-reference-bar ${isCollapsed ? 'collapsed' : ''}`}
    >
      {/* 标题栏 */}
      <div className="reference-bar-header">
        <div className="reference-bar-title">
          📌 参考段落 ({highlights.length})
        </div>
        <button
          className="collapse-toggle"
          onClick={handleToggleCollapse}
          title={isCollapsed ? '展开' : '收起'}
        >
          {isCollapsed ? '▼' : '▲'}
        </button>
      </div>

      {/* 参考内容容器 */}
      {!isCollapsed && (
        <div className="reference-content">
          {/* 模型标签行 */}
          <div className="reference-models">
            {highlights.map((highlight, index) => (
              <div key={highlight.id} className="model-label">
                <span className="model-name">
                  {getModelDisplayName(highlight.draftProvider)}
                </span>
                {highlight.isAdopted && <span className="adopted-star">⭐</span>}
              </div>
            ))}
          </div>

          {/* 内容行 */}
          <div className="reference-paragraphs">
            {highlights.map((highlight) => (
              <div key={highlight.id} className="reference-paragraph">
                <div className="paragraph-content">
                  {highlight.content}
                </div>
                <div className="paragraph-actions">
                  <button
                    className="insert-button"
                    onClick={() => onInsert(highlight)}
                    title="插入到光标位置"
                  >
                    插入
                  </button>
                  <div
                    className="drag-handle"
                    draggable
                    onDragStart={(e) => handleDragStart(e, highlight)}
                    title="拖拽到编辑器"
                  >
                    ⋮⋮
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
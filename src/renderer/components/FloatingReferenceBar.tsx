/**
 * 浮动参考条组件 - 浮动在编辑器顶部
 */

import React, { useState, useEffect, useRef } from 'react';
import { HighlightReferenceBar, HighlightedItem } from './HighlightReferenceBar';
import './FloatingReferenceBar.css';

export interface FloatingReferenceBarProps {
  highlights: HighlightedItem[];
  onInsert: (highlight: HighlightedItem) => void;
  editorElement?: HTMLElement | null;
}

export function FloatingReferenceBar({
  highlights,
  onInsert,
  editorElement,
}: FloatingReferenceBarProps) {
  const [position, setPosition] = useState({ top: 0, left: 0, width: 0 });
  const [isFixed, setIsFixed] = useState(false);
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const updatePosition = () => {
      if (!editorElement || !barRef.current) return;

      const editorRect = editorElement.getBoundingClientRect();
      const barRect = barRef.current.getBoundingClientRect();
      const scrollTop = window.pageYOffset || document.documentElement.scrollTop;

      // 判断是否需要固定在顶部
      const shouldBeFixed = editorRect.top <= 60; // 当编辑器接近顶部时固定

      if (shouldBeFixed) {
        setPosition({
          top: 10,
          left: editorRect.left,
          width: editorRect.width,
        });
        setIsFixed(true);
      } else {
        setPosition({
          top: 0,
          left: 0,
          width: 0,
        });
        setIsFixed(false);
      }
    };

    // 初始化位置
    updatePosition();

    // 监听滚动和窗口大小变化
    const handleScroll = () => updatePosition();
    const handleResize = () => updatePosition();

    window.addEventListener('scroll', handleScroll);
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleResize);
    };
  }, [editorElement]);

  // 处理拖拽插入
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();

    try {
      const highlightData = e.dataTransfer.getData('highlight');
      if (highlightData) {
        const highlight = JSON.parse(highlightData) as HighlightedItem;
        onInsert(highlight);
      }
    } catch (error) {
      console.error('处理拖拽插入失败:', error);
    }
  };

  if (highlights.length === 0) {
    return null;
  }

  return (
    <>
      {/* 正常位置的参考条 */}
      {!isFixed && (
        <HighlightReferenceBar
          highlights={highlights}
          onInsert={onInsert}
          compact={true}
        />
      )}

      {/* 固定在顶部的浮动参考条 */}
      {isFixed && (
        <div
          ref={barRef}
          className="floating-reference-bar"
          style={{
            position: 'fixed',
            top: `${position.top}px`,
            left: `${position.left}px`,
            width: `${position.width}px`,
            zIndex: 1000,
          }}
          onDragOver={handleDragOver}
          onDrop={handleDrop}
        >
          <HighlightReferenceBar
            highlights={highlights}
            onInsert={onInsert}
            compact={true}
          />
        </div>
      )}
    </>
  );
}
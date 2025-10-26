/**
 * Canvas 节点右键菜单
 */

import React, { useEffect, useRef } from 'react';

interface ContextMenuProps {
  x: number;
  y: number;
  node: any;
  onClose: () => void;
  onGenerateDownstream: () => void;
  onLink: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onPublishTrack?: () => void;
}

export function ContextMenu({
  x,
  y,
  node,
  onClose,
  onGenerateDownstream,
  onLink,
  onEdit,
  onDelete,
  onPublishTrack,
}: ContextMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);

  // 点击外部关闭菜单
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        onClose();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [onClose]);

  // 根据节点类型显示不同的菜单项
  const nodeType = node.id.split('-')[0];
  const canGenerateDownstream = ['source', 'topic', 'draft'].includes(nodeType);
  const isArticle = nodeType === 'article';

  return (
    <div
      ref={menuRef}
      style={{
        position: 'fixed',
        top: y,
        left: x,
        background: 'white',
        border: '1px solid #d0d7de',
        borderRadius: '8px',
        boxShadow: '0 8px 24px rgba(0,0,0,0.15)',
        zIndex: 1000,
        minWidth: '200px',
        padding: '4px',
      }}
    >
      {canGenerateDownstream && (
        <MenuItem
          icon="🤖"
          label="AI生成下游内容"
          onClick={() => {
            onGenerateDownstream();
            onClose();
          }}
        />
      )}

      {isArticle && onPublishTrack && (
        <MenuItem
          icon="📊"
          label="发布跟踪"
          onClick={() => {
            onPublishTrack();
            onClose();
          }}
        />
      )}

      <MenuItem
        icon="🔗"
        label="链接到..."
        onClick={() => {
          onLink();
          onClose();
        }}
      />

      <MenuItem
        icon="✏️"
        label="编辑"
        onClick={() => {
          onEdit();
          onClose();
        }}
      />

      <div
        style={{
          height: '1px',
          background: '#d0d7de',
          margin: '4px 8px',
        }}
      />

      <MenuItem
        icon="🗑️"
        label="删除"
        onClick={() => {
          onDelete();
          onClose();
        }}
        danger
      />
    </div>
  );
}

interface MenuItemProps {
  icon: string;
  label: string;
  onClick: () => void;
  danger?: boolean;
}

function MenuItem({ icon, label, onClick, danger }: MenuItemProps) {
  const [hover, setHover] = React.useState(false);

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        padding: '8px 12px',
        cursor: 'pointer',
        borderRadius: '6px',
        background: hover ? '#f6f8fa' : 'transparent',
        color: danger ? '#d1242f' : '#1f2328',
      }}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onClick={onClick}
    >
      <span style={{ fontSize: '16px' }}>{icon}</span>
      <span style={{ fontSize: '14px' }}>{label}</span>
    </div>
  );
}

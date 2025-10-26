/**
 * 信源创建/编辑对话框
 */

import React, { useState, useEffect } from 'react';
import { api } from '../api';

interface SourceDialogProps {
  isOpen: boolean;
  mode: 'create' | 'edit';
  initialData?: {
    id?: number;
    content: string;
    source_type?: string;
    url?: string;
    author?: string;
    publish_time?: string;
    tags?: string;
  };
  onClose: () => void;
  onSubmit: (data: any) => void;
}

export function SourceDialog({
  isOpen,
  mode,
  initialData,
  onClose,
  onSubmit,
}: SourceDialogProps) {
  const [formData, setFormData] = useState({
    content: '',
    source_type: '',
    url: '',
    author: '',
    publish_time: '',
    tags: '',
  });

  useEffect(() => {
    if (initialData) {
      setFormData({
        content: initialData.content || '',
        source_type: initialData.source_type || '',
        url: initialData.url || '',
        author: initialData.author || '',
        publish_time: initialData.publish_time || '',
        tags: initialData.tags || '',
      });
    } else {
      setFormData({
        content: '',
        source_type: '',
        url: '',
        author: '',
        publish_time: '',
        tags: '',
      });
    }
  }, [initialData, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const submitData = {
      ...formData,
      ...(mode === 'edit' && initialData?.id ? { id: initialData.id } : {}),
    };
    onSubmit(submitData);
    onClose();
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
          width: '600px',
          maxHeight: '80vh',
          overflow: 'auto',
        }}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <h2 style={{ margin: '0 0 20px 0', fontSize: '18px' }}>
          {mode === 'create' ? '创建信源' : '编辑信源'}
        </h2>

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', marginBottom: '4px', fontSize: '14px' }}>
              内容 *
            </label>
            <textarea
              required
              value={formData.content}
              onChange={(e) => setFormData({ ...formData, content: e.target.value })}
              rows={10}
              style={{
                width: '100%',
                padding: '8px',
                fontSize: '14px',
                border: '1px solid #d0d7de',
                borderRadius: '6px',
                resize: 'vertical',
              }}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div>
              <label style={{ display: 'block', marginBottom: '4px', fontSize: '14px' }}>
                类型
              </label>
              <input
                type="text"
                value={formData.source_type}
                onChange={(e) =>
                  setFormData({ ...formData, source_type: e.target.value })
                }
                placeholder="文章/书籍/报告..."
                style={{
                  width: '100%',
                  padding: '8px',
                  fontSize: '14px',
                  border: '1px solid #d0d7de',
                  borderRadius: '6px',
                }}
              />
            </div>

            <div>
              <label style={{ display: 'block', marginBottom: '4px', fontSize: '14px' }}>
                作者
              </label>
              <input
                type="text"
                value={formData.author}
                onChange={(e) => setFormData({ ...formData, author: e.target.value })}
                style={{
                  width: '100%',
                  padding: '8px',
                  fontSize: '14px',
                  border: '1px solid #d0d7de',
                  borderRadius: '6px',
                }}
              />
            </div>
          </div>

          <div style={{ marginBottom: '16px', marginTop: '16px' }}>
            <label style={{ display: 'block', marginBottom: '4px', fontSize: '14px' }}>
              URL
            </label>
            <input
              type="url"
              value={formData.url}
              onChange={(e) => setFormData({ ...formData, url: e.target.value })}
              style={{
                width: '100%',
                padding: '8px',
                fontSize: '14px',
                border: '1px solid #d0d7de',
                borderRadius: '6px',
              }}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div>
              <label style={{ display: 'block', marginBottom: '4px', fontSize: '14px' }}>
                发布时间
              </label>
              <input
                type="date"
                value={formData.publish_time}
                onChange={(e) =>
                  setFormData({ ...formData, publish_time: e.target.value })
                }
                style={{
                  width: '100%',
                  padding: '8px',
                  fontSize: '14px',
                  border: '1px solid #d0d7de',
                  borderRadius: '6px',
                }}
              />
            </div>

            <div>
              <label style={{ display: 'block', marginBottom: '4px', fontSize: '14px' }}>
                标签
              </label>
              <input
                type="text"
                value={formData.tags}
                onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
                placeholder="多个标签用逗号分隔"
                style={{
                  width: '100%',
                  padding: '8px',
                  fontSize: '14px',
                  border: '1px solid #d0d7de',
                  borderRadius: '6px',
                }}
              />
            </div>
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
              style={{
                padding: '8px 16px',
                fontSize: '14px',
                border: '1px solid #d0d7de',
                borderRadius: '6px',
                background: 'white',
                cursor: 'pointer',
              }}
            >
              取消
            </button>
            <button
              type="submit"
              style={{
                padding: '8px 16px',
                fontSize: '14px',
                border: 'none',
                borderRadius: '6px',
                background: '#2da44e',
                color: 'white',
                cursor: 'pointer',
              }}
            >
              {mode === 'create' ? '创建' : '保存'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

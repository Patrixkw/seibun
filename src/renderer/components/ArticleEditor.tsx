/**
 * 成文编辑器组件
 */

import React, { useState, useEffect } from 'react';
const { ipcRenderer } = window.require('electron');
import './DraftEditor.css'; // 复用Draft编辑器的样式

interface Article {
  id: number;
  draft_id: number;
  content: string;
  title?: string;
  version: string;
  finalized_at: string;
  published_at?: string;
}

interface ArticleEditorProps {
  articleId: number;
  onClose: () => void;
  onSuccess?: () => void;
}

const ArticleEditor: React.FC<ArticleEditorProps> = ({
  articleId,
  onClose,
  onSuccess,
}) => {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [wordCount, setWordCount] = useState(0);

  useEffect(() => {
    loadArticle();
  }, [articleId]);

  useEffect(() => {
    setWordCount(content.length);
  }, [content]);

  const loadArticle = async () => {
    try {
      setLoading(true);
      const article = await ipcRenderer.invoke('article:getById', articleId);
      if (article) {
        setTitle(article.title || '');
        setContent(article.content || '');
      }
    } catch (error) {
      console.error('加载成文失败:', error);
      alert('加载成文失败: ' + (error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!title.trim()) {
      alert('请输入标题');
      return;
    }

    if (!content.trim()) {
      alert('请输入内容');
      return;
    }

    try {
      setSaving(true);
      await ipcRenderer.invoke('article:update', {
        id: articleId,
        title: title.trim(),
        content: content.trim(),
      });

      onSuccess?.();
      onClose();
    } catch (error) {
      console.error('保存失败:', error);
      alert('保存失败: ' + (error as Error).message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="draft-editor-overlay">
        <div className="draft-editor-container">
          <div className="loading-state">加载中...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="draft-editor-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="draft-editor-container">
        <div className="draft-editor-header">
          <div className="draft-header-row">
            <input
              type="text"
              className="draft-title-input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="请输入标题"
              style={{ flex: 1 }}
            />
          </div>
          <div className="draft-editor-toolbar">
            <span className="word-count">{wordCount} 字</span>
            <div style={{ flex: 1 }} />
            <button className="button-primary" onClick={handleSave} disabled={saving}>
              {saving ? '保存中...' : '保存'}
            </button>
            <button className="close-button" onClick={onClose}>
              ✕
            </button>
          </div>
        </div>

        <div className="draft-editor-body">
          <textarea
            className="draft-content-textarea"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="开始写作..."
          />
        </div>
      </div>
    </div>
  );
};

export default ArticleEditor;

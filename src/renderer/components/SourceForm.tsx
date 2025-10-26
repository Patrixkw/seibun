/**
 * 信源创建/编辑表单
 */

import React, { useState, useEffect } from 'react';
const { ipcRenderer } = window.require('electron');
import './SourceForm.css';

interface SourceFormProps {
  sourceId?: number;
  projectId: number;
  onClose: () => void;
  onSuccess?: () => void;
}

const SourceForm: React.FC<SourceFormProps> = ({
  sourceId,
  projectId,
  onClose,
  onSuccess,
}) => {
  const [content, setContent] = useState('');
  const [sourceType, setSourceType] = useState('');
  const [url, setUrl] = useState('');
  const [author, setAuthor] = useState('');
  const [publishTime, setPublishTime] = useState('');
  const [tags, setTags] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (sourceId) {
      loadSource();
    }
  }, [sourceId]);

  const loadSource = async () => {
    try {
      const source = await ipcRenderer.invoke('source:getById', sourceId);
      if (source) {
        setContent(source.content || '');
        setSourceType(source.source_type || '');
        setUrl(source.url || '');
        setAuthor(source.author || '');
        setPublishTime(source.publish_time || '');
        setTags(source.tags || '');
      }
    } catch (error) {
      console.error('加载信源失败:', error);
      alert('加载失败: ' + (error as Error).message);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!content.trim()) {
      alert('请输入信源内容');
      return;
    }

    setLoading(true);

    try {
      if (sourceId) {
        // 更新
        await ipcRenderer.invoke('source:update', {
          id: sourceId,
          content,
          source_type: sourceType || undefined,
          url: url || undefined,
          author: author || undefined,
          publish_time: publishTime || undefined,
          tags: tags || undefined,
        });
      } else {
        // 创建
        await ipcRenderer.invoke('source:create', {
          project_id: projectId,
          content,
          source_type: sourceType || undefined,
          url: url || undefined,
          author: author || undefined,
          publish_time: publishTime || undefined,
          tags: tags || undefined,
        });
      }

      onSuccess?.();
      onClose();
    } catch (error) {
      console.error('保存失败:', error);
      alert('保存失败: ' + (error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="source-form-overlay" onClick={onClose}>
      <div className="source-form-panel" onClick={(e) => e.stopPropagation()}>
        <div className="source-form-header">
          <h2>{sourceId ? '编辑信源' : '创建信源'}</h2>
          <button className="close-button" onClick={onClose}>
            ✕
          </button>
        </div>

        <form className="source-form-content" onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="form-group flex-2">
              <label>内容 *</label>
              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="粘贴或输入信源内容..."
                rows={10}
                required
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>类型</label>
              <select value={sourceType} onChange={(e) => setSourceType(e.target.value)}>
                <option value="">选择类型</option>
                <option value="article">文章</option>
                <option value="news">新闻</option>
                <option value="paper">论文</option>
                <option value="book">书籍</option>
                <option value="video">视频</option>
                <option value="podcast">播客</option>
                <option value="other">其他</option>
              </select>
            </div>

            <div className="form-group">
              <label>作者</label>
              <input
                type="text"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="作者名称"
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group flex-2">
              <label>来源URL</label>
              <input
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://..."
              />
            </div>

            <div className="form-group">
              <label>发布时间</label>
              <input
                type="date"
                value={publishTime}
                onChange={(e) => setPublishTime(e.target.value)}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>标签</label>
              <input
                type="text"
                value={tags}
                onChange={(e) => setTags(e.target.value)}
                placeholder="用逗号分隔，如: AI, 技术, 创业"
              />
            </div>
          </div>

          <div className="form-actions">
            <button type="button" className="button-secondary" onClick={onClose}>
              取消
            </button>
            <button type="submit" className="button-primary" disabled={loading}>
              {loading ? '保存中...' : sourceId ? '更新' : '创建'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default SourceForm;

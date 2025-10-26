/**
 * 选题创建/编辑表单
 */

import React, { useState, useEffect } from 'react';
const { ipcRenderer } = window.require('electron');
import './TopicForm.css';

interface TopicFormProps {
  topicId?: number;
  projectId: number;
  onClose: () => void;
  onSuccess?: () => void;
}

const TopicForm: React.FC<TopicFormProps> = ({ topicId, projectId, onClose, onSuccess }) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<'idea' | 'selected' | 'dropped'>('idea');
  const [priority, setPriority] = useState(5);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (topicId) {
      loadTopic();
    }
  }, [topicId]);

  const loadTopic = async () => {
    try {
      const topic = await ipcRenderer.invoke('topic:getById', topicId);
      if (topic) {
        setTitle(topic.title || '');
        setDescription(topic.description || '');
        setStatus(topic.status || 'idea');
        setPriority(topic.priority || 5);
      }
    } catch (error) {
      console.error('加载选题失败:', error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!title.trim()) {
      alert('请输入选题标题');
      return;
    }

    try {
      setLoading(true);

      const data = {
        project_id: projectId,
        title: title.trim(),
        description: description.trim() || undefined,
        status,
        priority,
      };

      if (topicId) {
        await ipcRenderer.invoke('topic:update', { id: topicId, ...data });
      } else {
        await ipcRenderer.invoke('topic:create', data);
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
    <div className="dialog-overlay" onMouseDown={onClose}>
      <div className="dialog-content topic-form-dialog" onMouseDown={(e) => e.stopPropagation()}>
        <div className="dialog-header">
          <h2>{topicId ? '编辑选题' : '创建选题'}</h2>
          <button className="close-button" onClick={onClose}>
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="dialog-body">
            <div className="form-group">
              <label htmlFor="title">
                标题 <span className="required">*</span>
              </label>
              <input
                id="title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="请输入选题标题"
                required
                autoFocus
              />
            </div>

            <div className="form-group">
              <label htmlFor="description">描述</label>
              <textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="选题的详细描述、目标受众、核心价值等"
                rows={6}
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="status">状态</label>
                <select
                  id="status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as any)}
                >
                  <option value="idea">💡 想法</option>
                  <option value="selected">✓ 已选</option>
                  <option value="dropped">✗ 放弃</option>
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="priority">优先级 ({priority})</label>
                <input
                  id="priority"
                  type="range"
                  min="1"
                  max="10"
                  value={priority}
                  onChange={(e) => setPriority(parseInt(e.target.value))}
                />
              </div>
            </div>
          </div>

          <div className="dialog-footer">
            <button type="button" className="button-secondary" onClick={onClose} disabled={loading}>
              取消
            </button>
            <button type="submit" className="button-primary" disabled={loading}>
              {loading ? '保存中...' : topicId ? '更新' : '创建'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default TopicForm;

/**
 * 初稿编辑器组件
 */

import React, { useState, useEffect } from 'react';
const { ipcRenderer } = window.require('electron');
import './DraftEditor.css';
import { api } from '../api';
import { EvaluationDialog } from './EvaluationDialog';

interface Draft {
  id: number;
  topic_id: number;
  title: string;
  content: string;
  status: string;
  current_version: number;
  version: string; // 语义化版本
  created_at: string;
  updated_at: string;
}

interface DraftEditorProps {
  draftId?: number;
  topicId?: number;
  projectId: number;
  onClose: () => void;
  onSuccess?: () => void;
}

const DraftEditor: React.FC<DraftEditorProps> = ({
  draftId,
  topicId,
  projectId,
  onClose,
  onSuccess,
}) => {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [wordCount, setWordCount] = useState(0);
  const [selectedTopicId, setSelectedTopicId] = useState<number | undefined>(topicId);
  const [topics, setTopics] = useState<any[]>([]);
  const [currentVersion, setCurrentVersion] = useState('1.0');
  const [generatingTitle, setGeneratingTitle] = useState(false);
  const [showEvaluation, setShowEvaluation] = useState(false);

  useEffect(() => {
    if (draftId) {
      loadDraft();
    } else if (!topicId) {
      // 如果没有提供topicId，需要加载选题列表让用户选择
      loadTopics();
    }
  }, [draftId, topicId]);

  const loadTopics = async () => {
    try {
      const data = await ipcRenderer.invoke('topic:getByProject', projectId);
      setTopics(data || []);
    } catch (error) {
      console.error('加载选题失败:', error);
    }
  };

  useEffect(() => {
    setWordCount(content.length);
  }, [content]);

  const loadDraft = async () => {
    try {
      setLoading(true);
      const draft = await ipcRenderer.invoke('draft:getById', draftId);
      if (draft) {
        setTitle(draft.title || '');
        setContent(draft.content || '');
        setCurrentVersion(draft.version || '1.0');
      }
    } catch (error) {
      console.error('加载初稿失败:', error);
      alert('加载初稿失败: ' + (error as Error).message);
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

    if (!draftId && !selectedTopicId) {
      alert('请选择选题');
      return;
    }

    try {
      setSaving(true);

      if (draftId) {
        // 更新现有初稿 - 创建版本历史，不产生新卡片
        await ipcRenderer.invoke('draft:update', {
          id: draftId,
          title: title.trim(),
          content: content.trim(),
          createVersion: true, // 创建版本历史
          incrementVersion: 'minor', // 小版本递增
        });
      } else {
        // 创建新初稿
        await ipcRenderer.invoke('draft:create', {
          topic_id: selectedTopicId,
          title: title.trim(),
          content: content.trim(),
          status: 'draft',
        });
      }

      onSuccess?.();
      onClose();
    } catch (error) {
      console.error('保存失败:', error);
      alert('保存失败: ' + (error as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleFinalize = async () => {
    if (!confirm('确定要定稿吗？将创建成文，初稿仍可继续编辑。')) return;

    try {
      setSaving(true);

      // 调用定稿API
      await ipcRenderer.invoke('draft:finalize', {
        draftId: draftId,
        canvasPosition: { x: 0, y: 0 }, // 可以从画布组件传入更精确的位置
      });

      onSuccess?.();
      onClose();
    } catch (error) {
      console.error('定稿失败:', error);
      alert('定稿失败: ' + (error as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleGenerateTitle = async () => {
    if (!content.trim()) {
      alert('请先输入内容');
      return;
    }

    try {
      setGeneratingTitle(true);

      const prompt = `请根据以下文章内容，生成一个简洁、吸引人的标题（10-20字）。只输出标题文本，不要其他说明。

文章内容：
${content.substring(0, 500)}...`;

      const generatedTitle = await api.ai.generate(prompt, {
        temperature: 0.8,
        maxTokens: 100,
      });

      setTitle(generatedTitle.trim());
    } catch (error) {
      console.error('生成标题失败:', error);
      alert('生成标题失败: ' + (error as Error).message);
    } finally {
      setGeneratingTitle(false);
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
            {!draftId && !topicId && topics.length > 0 && (
              <select
                className="topic-select"
                value={selectedTopicId || ''}
                onChange={(e) => setSelectedTopicId(Number(e.target.value))}
              >
                <option value="">请选择选题</option>
                {topics.map((topic) => (
                  <option key={topic.id} value={topic.id}>
                    {topic.title}
                  </option>
                ))}
              </select>
            )}
            <div style={{ display: 'flex', gap: '8px', flex: 1 }}>
              <input
                type="text"
                className="draft-title-input"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="请输入标题"
                style={{ flex: 1 }}
              />
              <button
                className="button-secondary"
                onClick={handleGenerateTitle}
                disabled={generatingTitle || !content.trim()}
                title="AI生成标题"
              >
                {generatingTitle ? '生成中...' : '✨ 生成标题'}
              </button>
            </div>
          </div>
          <div className="draft-editor-toolbar">
            <span className="word-count">
              {wordCount} 字{draftId && ` · v${currentVersion}`}
            </span>
            {draftId && (
              <>
                <button
                  className="button-secondary"
                  onClick={() => setShowEvaluation(true)}
                  disabled={saving}
                  title="多模型AI评估"
                >
                  🔍 AI评估
                </button>
                <button className="button-secondary" onClick={handleFinalize} disabled={saving}>
                  定稿
                </button>
              </>
            )}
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

      {/* 评估对话框 */}
      {draftId && (
        <EvaluationDialog
          isOpen={showEvaluation}
          draftId={draftId}
          draftContent={content}
          onClose={() => setShowEvaluation(false)}
          onApplyOptimization={(suggestions) => {
            // TODO: 实现优化应用逻辑
            alert(`将应用 ${suggestions.length} 条优化建议:\n${suggestions.slice(0, 3).join('\n')}${suggestions.length > 3 ? '\n...' : ''}`);
          }}
        />
      )}
    </div>
  );
};

export default DraftEditor;

/**
 * 选题列表组件
 */

import React, { useState, useEffect } from 'react';
const { ipcRenderer } = window.require('electron');
import { BrainstormDialog } from './BrainstormDialog';
import TopicForm from './TopicForm';
import GenerateDraftDialog from './GenerateDraftDialog';
import './TopicList.css';

interface Topic {
  id: number;
  title: string;
  description?: string;
  status: 'idea' | 'selected' | 'dropped';
  priority?: number;
  created_at: string;
  updated_at: string;
}

interface TopicListProps {
  projectId: number;
}

const TopicList: React.FC<TopicListProps> = ({ projectId }) => {
  const [topics, setTopics] = useState<Topic[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'created' | 'updated' | 'priority'>('created');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [showBrainstorm, setShowBrainstorm] = useState(false);
  const [selectedSources, setSelectedSources] = useState<number[]>([]);
  const [showTopicForm, setShowTopicForm] = useState(false);
  const [editingTopicId, setEditingTopicId] = useState<number | undefined>();
  const [showGenerateDraft, setShowGenerateDraft] = useState(false);
  const [selectedTopic, setSelectedTopic] = useState<Topic | null>(null);
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');

  useEffect(() => {
    loadTopics();
  }, [projectId]);

  const loadTopics = async () => {
    try {
      setLoading(true);
      const data = await ipcRenderer.invoke('topic:getByProject', projectId);
      setTopics(data || []);
    } catch (error) {
      console.error('加载选题失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('确定要删除这个选题吗？')) return;

    try {
      await ipcRenderer.invoke('topic:delete', id);
      loadTopics();
    } catch (error) {
      console.error('删除失败:', error);
      alert('删除失败: ' + (error as Error).message);
    }
  };

  const handleStatusChange = async (id: number, status: string) => {
    try {
      await ipcRenderer.invoke('topic:update', { id, status });
      loadTopics();
    } catch (error) {
      console.error('更新失败:', error);
    }
  };

  const handleBrainstormClick = async () => {
    // 获取所有信源用于选择
    const sources = await ipcRenderer.invoke('source:getByProject', projectId);
    if (!sources || sources.length === 0) {
      alert('暂无信源，请先创建信源');
      return;
    }
    setSelectedSources(sources.map((s: any) => s.id));
    setShowBrainstorm(true);
  };

  const handleBrainstormSubmit = async (options: any) => {
    try {
      // 获取第一个可用的AI provider
      const config = await ipcRenderer.invoke('config:get');
      let selectedProvider = null;

      if (config.ai) {
        const providers = Object.keys(config.ai);
        if (providers.length > 0) {
          selectedProvider = providers[0];
        }
      }

      await ipcRenderer.invoke('topic:brainstormAndCreate', {
        projectId,
        sourceIds: options.sourceIds,
        domain: options.domain,
        subtype: options.subtype,
        count: options.count,
        provider: selectedProvider,
      });
      loadTopics();
    } catch (error) {
      console.error('头脑风暴失败:', error);
      throw error;
    }
  };

  const filteredTopics = topics
    .filter((topic) => {
      // 状态筛选
      const statusMatch = filterStatus === 'all' || topic.status === filterStatus;
      // 搜索筛选
      const searchMatch =
        !searchQuery ||
        topic.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (topic.description && topic.description.toLowerCase().includes(searchQuery.toLowerCase()));
      return statusMatch && searchMatch;
    })
    .sort((a, b) => {
      // 排序
      let comparison = 0;
      switch (sortBy) {
        case 'created':
          comparison = new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
          break;
        case 'updated':
          comparison = new Date(a.updated_at).getTime() - new Date(b.updated_at).getTime();
          break;
        case 'priority':
          comparison = (a.priority || 0) - (b.priority || 0);
          break;
      }
      return sortOrder === 'asc' ? comparison : -comparison;
    });

  const getStatusBadge = (status: string) => {
    const badges = {
      idea: { text: '💡 想法', color: '#ffd700' },
      selected: { text: '✓ 已选', color: '#4caf50' },
      dropped: { text: '✗ 放弃', color: '#999' },
    };
    return badges[status as keyof typeof badges] || badges.idea;
  };

  return (
    <div className="topic-list">
      <div className="topic-list-header">
        <h3>选题库 ({filteredTopics.length}/{topics.length})</h3>
        <div className="topic-list-actions">
          <input
            type="text"
            className="search-input"
            placeholder="搜索选题..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{ width: '200px', padding: '6px 12px' }}
          />
          <select
            className="filter-select"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            title="排序方式"
          >
            <option value="created">创建时间</option>
            <option value="updated">更新时间</option>
            <option value="priority">优先级</option>
          </select>
          <button
            className="icon-button"
            onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
            title={sortOrder === 'asc' ? '升序' : '降序'}
            style={{ padding: '6px 12px' }}
          >
            {sortOrder === 'asc' ? '↑' : '↓'}
          </button>
          <div className="view-toggle">
            <button
              className={`view-toggle-btn ${viewMode === 'grid' ? 'active' : ''}`}
              onClick={() => setViewMode('grid')}
              title="卡片视图"
            >
              ⊞
            </button>
            <button
              className={`view-toggle-btn ${viewMode === 'table' ? 'active' : ''}`}
              onClick={() => setViewMode('table')}
              title="表格视图"
            >
              ☰
            </button>
          </div>
          <select
            className="filter-select"
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
          >
            <option value="all">全部状态</option>
            <option value="idea">想法</option>
            <option value="selected">已选</option>
            <option value="dropped">已放弃</option>
          </select>
          <button className="button-primary" onClick={handleBrainstormClick}>
            🧠 AI头脑风暴
          </button>
          <button
            className="button-primary"
            onClick={() => {
              setEditingTopicId(undefined);
              setShowTopicForm(true);
            }}
          >
            + 创建选题
          </button>
        </div>
      </div>

      <div className="topic-list-content">
        {loading ? (
          <div className="loading">加载中...</div>
        ) : filteredTopics.length === 0 ? (
          <div className="empty-state">
            <p>暂无选题</p>
            <p className="hint">使用AI头脑风暴功能基于信源生成选题，或手动创建</p>
          </div>
        ) : viewMode === 'grid' ? (
          <div className="topic-grid">
            {filteredTopics.map((topic) => {
              const badge = getStatusBadge(topic.status);
              return (
                <div
                  key={topic.id}
                  className={`topic-card status-${topic.status}`}
                  onDoubleClick={() => {
                    setEditingTopicId(topic.id);
                    setShowTopicForm(true);
                  }}
                >
                  <div className="topic-card-header">
                    <span className="topic-status-badge" style={{ background: badge.color }}>
                      {badge.text}
                    </span>
                    <div className="topic-card-actions">
                      <select
                        className="status-select"
                        value={topic.status}
                        onChange={(e) => handleStatusChange(topic.id, e.target.value)}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <option value="idea">想法</option>
                        <option value="selected">已选</option>
                        <option value="dropped">放弃</option>
                      </select>
                      <button
                        className="icon-button"
                        onClick={() => handleDelete(topic.id)}
                        title="删除"
                      >
                        🗑️
                      </button>
                    </div>
                  </div>
                  <h4 className="topic-title">{topic.title}</h4>
                  {topic.description && (
                    <p className="topic-description">{topic.description}</p>
                  )}
                  <div className="topic-card-footer">
                    {topic.priority && (
                      <span className="topic-priority">优先级: {topic.priority}</span>
                    )}
                    <span className="topic-date">
                      {new Date(topic.created_at).toLocaleDateString()}
                    </span>
                    <button
                      className="button-small"
                      onClick={() => {
                        setSelectedTopic(topic);
                        setShowGenerateDraft(true);
                      }}
                    >
                      生成初稿
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="topic-table-container">
            <table className="topic-table">
              <thead>
                <tr>
                  <th>标题</th>
                  <th>描述</th>
                  <th>状态</th>
                  <th>优先级</th>
                  <th>创建时间</th>
                  <th>操作</th>
                </tr>
              </thead>
              <tbody>
                {filteredTopics.map((topic) => {
                  const badge = getStatusBadge(topic.status);
                  return (
                    <tr
                      key={topic.id}
                      className={`status-${topic.status}`}
                      onDoubleClick={() => {
                        setEditingTopicId(topic.id);
                        setShowTopicForm(true);
                      }}
                      style={{ cursor: 'pointer' }}
                    >
                      <td className="topic-title-cell">{topic.title}</td>
                      <td className="topic-description-cell">
                        {topic.description || '-'}
                      </td>
                      <td>
                        <span className="topic-status-badge" style={{ background: badge.color }}>
                          {badge.text}
                        </span>
                      </td>
                      <td>{topic.priority || '-'}</td>
                      <td>{new Date(topic.created_at).toLocaleDateString()}</td>
                      <td className="topic-actions-cell">
                        <select
                          className="status-select"
                          value={topic.status}
                          onChange={(e) => handleStatusChange(topic.id, e.target.value)}
                        >
                          <option value="idea">想法</option>
                          <option value="selected">已选</option>
                          <option value="dropped">放弃</option>
                        </select>
                        <button
                          className="button-small"
                          onClick={() => {
                            setSelectedTopic(topic);
                            setShowGenerateDraft(true);
                          }}
                        >
                          生成初稿
                        </button>
                        <button
                          className="icon-button"
                          onClick={() => handleDelete(topic.id)}
                          title="删除"
                        >
                          🗑️
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <BrainstormDialog
        isOpen={showBrainstorm}
        projectId={projectId}
        selectedSources={selectedSources}
        onClose={() => setShowBrainstorm(false)}
        onSubmit={handleBrainstormSubmit}
      />

      {showTopicForm && (
        <TopicForm
          topicId={editingTopicId}
          projectId={projectId}
          onClose={() => {
            setShowTopicForm(false);
            setEditingTopicId(undefined);
          }}
          onSuccess={loadTopics}
        />
      )}

      {showGenerateDraft && selectedTopic && (
        <GenerateDraftDialog
          topicId={selectedTopic.id}
          topicTitle={selectedTopic.title}
          onClose={() => {
            setShowGenerateDraft(false);
            setSelectedTopic(null);
          }}
          onSuccess={() => {
            // 可以添加导航到初稿页面的逻辑
            loadTopics();
          }}
        />
      )}
    </div>
  );
};

export default TopicList;

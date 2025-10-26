/**
 * 初稿列表组件
 */

import React, { useState, useEffect } from 'react';
const { ipcRenderer } = window.require('electron');
import DraftEditor from './DraftEditor';
import ArticleView from './ArticleView';
import './DraftList.css';

interface Draft {
  id: number;
  topic_id: number;
  title: string;
  content: string;
  status: string;
  current_version: number;
  created_at: string;
  updated_at: string;
}

interface DraftListProps {
  projectId: number;
}

const DraftList: React.FC<DraftListProps> = ({ projectId }) => {
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [loading, setLoading] = useState(true);
  const [showEditor, setShowEditor] = useState(false);
  const [editingDraftId, setEditingDraftId] = useState<number | undefined>();
  const [showArticleView, setShowArticleView] = useState(false);
  const [viewingDraftId, setViewingDraftId] = useState<number | undefined>();
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'created' | 'updated' | 'wordcount'>('updated');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  useEffect(() => {
    loadDrafts();
  }, [projectId]);

  const loadDrafts = async () => {
    try {
      setLoading(true);
      const data = await ipcRenderer.invoke('draft:getByProject', projectId);
      setDrafts(data || []);
    } catch (error) {
      console.error('加载初稿失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('确定要删除这篇初稿吗？')) return;

    try {
      await ipcRenderer.invoke('draft:delete', id);
      loadDrafts();
    } catch (error) {
      console.error('删除失败:', error);
      alert('删除失败: ' + (error as Error).message);
    }
  };

  const getWordCount = (content: string) => {
    return content.length;
  };

  const filteredDrafts = drafts
    .filter((draft) => {
      // 搜索筛选
      const searchMatch =
        !searchQuery ||
        draft.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        draft.content.toLowerCase().includes(searchQuery.toLowerCase());
      return searchMatch;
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
        case 'wordcount':
          comparison = getWordCount(a.content) - getWordCount(b.content);
          break;
      }
      return sortOrder === 'asc' ? comparison : -comparison;
    });

  return (
    <div className="draft-list">
      <div className="draft-list-header">
        <h3>初稿库 ({filteredDrafts.length}/{drafts.length})</h3>
        <div className="draft-list-actions">
          <input
            type="text"
            className="search-input"
            placeholder="搜索初稿..."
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
            <option value="wordcount">字数</option>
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
          <button
            className="button-primary"
            onClick={() => {
              setEditingDraftId(undefined);
              setShowEditor(true);
            }}
          >
            + 新建初稿
          </button>
        </div>
      </div>

      <div className="draft-list-content">
        {loading ? (
          <div className="loading">加载中...</div>
        ) : filteredDrafts.length === 0 ? (
          <div className="empty-state">
            <p>暂无初稿</p>
            <p className="hint">在选题页面点击"生成初稿"，或手动创建</p>
          </div>
        ) : viewMode === 'grid' ? (
          <div className="draft-grid">
            {filteredDrafts.map((draft) => (
              <div
                key={draft.id}
                className="draft-card"
                onClick={() => {
                  setViewingDraftId(draft.id);
                  setShowArticleView(true);
                }}
              >
                <div className="draft-card-header">
                  <h4 className="draft-title">{draft.title}</h4>
                  <div className="draft-card-actions" onClick={(e) => e.stopPropagation()}>
                    <button
                      className="icon-button"
                      onClick={() => {
                        setEditingDraftId(draft.id);
                        setShowEditor(true);
                      }}
                      title="编辑"
                    >
                      ✏️
                    </button>
                    <button
                      className="icon-button"
                      onClick={() => handleDelete(draft.id)}
                      title="删除"
                    >
                      🗑️
                    </button>
                  </div>
                </div>
                <div className="draft-card-content">
                  <p className="draft-excerpt">
                    {draft.content.substring(0, 200)}
                    {draft.content.length > 200 ? '...' : ''}
                  </p>
                </div>
                <div className="draft-card-footer">
                  <span className="draft-stat">
                    📝 {getWordCount(draft.content)} 字
                  </span>
                  <span className="draft-stat">
                    📅 v{draft.current_version}
                  </span>
                  <span className="draft-date">
                    {new Date(draft.updated_at).toLocaleDateString()}
                  </span>
                  <button
                    className="button-small"
                    onClick={async (e) => {
                      e.stopPropagation();
                      if (!confirm('确定要定稿吗？定稿后将创建成文。')) return;
                      try {
                        await ipcRenderer.invoke('article:create', {
                          draft_id: draft.id,
                          content: draft.content,
                          title: draft.title,
                          finalized_at: new Date().toISOString(),
                        });
                        alert('定稿成功！');
                        loadDrafts();
                      } catch (error) {
                        console.error('定稿失败:', error);
                        alert('定稿失败: ' + (error as Error).message);
                      }
                    }}
                  >
                    定稿
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="draft-table-container">
            <table className="draft-table">
              <thead>
                <tr>
                  <th>标题</th>
                  <th>内容摘要</th>
                  <th>字数</th>
                  <th>版本</th>
                  <th>更新时间</th>
                  <th>操作</th>
                </tr>
              </thead>
              <tbody>
                {filteredDrafts.map((draft) => (
                  <tr
                    key={draft.id}
                    onClick={() => {
                      setViewingDraftId(draft.id);
                      setShowArticleView(true);
                    }}
                    style={{ cursor: 'pointer' }}
                  >
                    <td className="draft-title-cell">{draft.title}</td>
                    <td className="draft-excerpt-cell">
                      {draft.content.substring(0, 100)}
                      {draft.content.length > 100 ? '...' : ''}
                    </td>
                    <td>{getWordCount(draft.content)} 字</td>
                    <td>v{draft.current_version}</td>
                    <td>{new Date(draft.updated_at).toLocaleDateString()}</td>
                    <td className="draft-actions-cell" onClick={(e) => e.stopPropagation()}>
                      <button
                        className="icon-button"
                        onClick={() => {
                          setEditingDraftId(draft.id);
                          setShowEditor(true);
                        }}
                        title="编辑"
                      >
                        ✏️
                      </button>
                      <button
                        className="button-small"
                        onClick={async (e) => {
                          e.stopPropagation();
                          if (!confirm('确定要定稿吗？定稿后将创建成文。')) return;
                          try {
                            await ipcRenderer.invoke('article:create', {
                              draft_id: draft.id,
                              content: draft.content,
                              title: draft.title,
                              finalized_at: new Date().toISOString(),
                            });
                            alert('定稿成功！');
                            loadDrafts();
                          } catch (error) {
                            console.error('定稿失败:', error);
                            alert('定稿失败: ' + (error as Error).message);
                          }
                        }}
                      >
                        定稿
                      </button>
                      <button
                        className="icon-button"
                        onClick={() => handleDelete(draft.id)}
                        title="删除"
                      >
                        🗑️
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showEditor && (
        <DraftEditor
          draftId={editingDraftId}
          projectId={projectId}
          onClose={() => {
            setShowEditor(false);
            setEditingDraftId(undefined);
          }}
          onSuccess={loadDrafts}
        />
      )}

      {showArticleView && viewingDraftId && (
        <ArticleView
          articleId={viewingDraftId}
          onClose={() => {
            setShowArticleView(false);
            setViewingDraftId(undefined);
          }}
          onEdit={() => {
            setShowArticleView(false);
            setEditingDraftId(viewingDraftId);
            setShowEditor(true);
          }}
          onExport={async (format) => {
            try {
              const draft = drafts.find((d) => d.id === viewingDraftId);
              if (!draft) return;

              const handler = `export:${format}`;
              const filePath = await ipcRenderer.invoke(handler, {
                title: draft.title,
                content: draft.content,
                format,
              });

              alert(`导出成功: ${filePath}`);
            } catch (error) {
              console.error('导出失败:', error);
              alert('导出失败: ' + (error as Error).message);
            }
          }}
        />
      )}
    </div>
  );
};

export default DraftList;

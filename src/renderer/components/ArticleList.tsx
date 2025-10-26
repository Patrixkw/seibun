/**
 * 成文列表组件 - 专注于发布数据跟踪
 */

import React, { useState, useEffect } from 'react';
const { ipcRenderer } = window.require('electron');
import ArticleView from './ArticleView';
import ArticleEditor from './ArticleEditor';
import { PublishDataDialog } from './PublishDataDialog';
import './ArticleList.css';

interface Article {
  id: number;
  draft_id: number;
  content: string;
  version: string;
  finalized_at: string;
  published_at?: string;
  title?: string; // 从draft中获取
}

interface ArticleListProps {
  projectId: number;
}

const ArticleList: React.FC<ArticleListProps> = ({ projectId }) => {
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [showArticleView, setShowArticleView] = useState(false);
  const [viewingArticleId, setViewingArticleId] = useState<number | undefined>();
  const [showArticleEditor, setShowArticleEditor] = useState(false);
  const [editingArticleId, setEditingArticleId] = useState<number | undefined>();
  const [showPublishDialog, setShowPublishDialog] = useState(false);
  const [selectedArticle, setSelectedArticle] = useState<Article | null>(null);
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'finalized' | 'published'>('all');
  const [sortBy, setSortBy] = useState<'finalized' | 'published' | 'wordcount'>('finalized');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  useEffect(() => {
    loadArticles();
  }, [projectId]);

  const loadArticles = async () => {
    try {
      setLoading(true);
      const data = await ipcRenderer.invoke('article:getByProject', projectId);
      setArticles(data || []);
    } catch (error) {
      console.error('加载成文失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('确定要删除这篇成文吗？')) return;

    try {
      await ipcRenderer.invoke('article:delete', id);
      loadArticles();
    } catch (error) {
      console.error('删除失败:', error);
      alert('删除失败: ' + (error as Error).message);
    }
  };

  const handlePublishTrack = (article: Article) => {
    setSelectedArticle(article);
    setShowPublishDialog(true);
  };

  const getWordCount = (content: string) => {
    return content.length;
  };

  const getStatusBadge = (article: Article) => {
    if (article.published_at) {
      return <span className="status-badge published">已发布</span>;
    }
    return <span className="status-badge finalized">已定稿</span>;
  };

  const filteredArticles = articles
    .filter((article) => {
      // 状态筛选
      const statusMatch =
        filterStatus === 'all' ||
        (filterStatus === 'published' && article.published_at) ||
        (filterStatus === 'finalized' && !article.published_at);
      // 搜索筛选
      const searchMatch =
        !searchQuery ||
        (article.title && article.title.toLowerCase().includes(searchQuery.toLowerCase())) ||
        article.content.toLowerCase().includes(searchQuery.toLowerCase());
      return statusMatch && searchMatch;
    })
    .sort((a, b) => {
      // 排序
      let comparison = 0;
      switch (sortBy) {
        case 'finalized':
          comparison = new Date(a.finalized_at).getTime() - new Date(b.finalized_at).getTime();
          break;
        case 'published':
          const aTime = a.published_at ? new Date(a.published_at).getTime() : 0;
          const bTime = b.published_at ? new Date(b.published_at).getTime() : 0;
          comparison = aTime - bTime;
          break;
        case 'wordcount':
          comparison = getWordCount(a.content) - getWordCount(b.content);
          break;
      }
      return sortOrder === 'asc' ? comparison : -comparison;
    });

  return (
    <div className="article-list">
      <div className="article-list-header">
        <h3>成文库 ({filteredArticles.length}/{articles.length})</h3>
        <div className="article-list-actions">
          <input
            type="text"
            className="search-input"
            placeholder="搜索成文..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{ width: '200px', padding: '6px 12px' }}
          />
          <select
            className="filter-select"
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value as any)}
          >
            <option value="all">全部状态</option>
            <option value="finalized">已定稿</option>
            <option value="published">已发布</option>
          </select>
          <select
            className="filter-select"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            title="排序方式"
          >
            <option value="finalized">定稿时间</option>
            <option value="published">发布时间</option>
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
        </div>
      </div>

      <div className="article-list-content">
        {loading ? (
          <div className="loading">加载中...</div>
        ) : filteredArticles.length === 0 ? (
          <div className="empty-state">
            <p>暂无成文</p>
            <p className="hint">在初稿页面点击"定稿"来创建成文</p>
          </div>
        ) : viewMode === 'grid' ? (
          <div className="article-grid">
            {filteredArticles.map((article) => (
              <div
                key={article.id}
                className="article-card"
                onClick={() => {
                  setViewingArticleId(article.id);
                  setShowArticleView(true);
                }}
              >
                <div className="article-card-header">
                  <h4 className="article-title">
                    {article.title || article.content.substring(0, 50)}
                  </h4>
                  <div className="article-card-actions" onClick={(e) => e.stopPropagation()}>
                    <button
                      className="icon-button"
                      onClick={() => {
                        setEditingArticleId(article.id);
                        setShowArticleEditor(true);
                      }}
                      title="编辑"
                    >
                      ✏️
                    </button>
                    <button
                      className="icon-button"
                      onClick={() => handlePublishTrack(article)}
                      title="发布跟踪"
                    >
                      📊
                    </button>
                    <button
                      className="icon-button"
                      onClick={() => handleDelete(article.id)}
                      title="删除"
                    >
                      🗑️
                    </button>
                  </div>
                </div>
                <div className="article-card-content">
                  <p className="article-excerpt">
                    {article.content.substring(0, 200)}
                    {article.content.length > 200 ? '...' : ''}
                  </p>
                </div>
                <div className="article-card-footer">
                  {getStatusBadge(article)}
                  <span className="article-stat">
                    📝 {getWordCount(article.content)} 字
                  </span>
                  <span className="article-stat">
                    📌 v{article.version || '1.0'}
                  </span>
                  <span className="article-date">
                    {new Date(article.finalized_at).toLocaleDateString()}
                  </span>
                  {article.published_at && (
                    <span className="article-date published">
                      发布: {new Date(article.published_at).toLocaleDateString()}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="article-table-container">
            <table className="article-table">
              <thead>
                <tr>
                  <th>标题</th>
                  <th>内容摘要</th>
                  <th>状态</th>
                  <th>字数</th>
                  <th>版本</th>
                  <th>定稿时间</th>
                  <th>发布时间</th>
                  <th>操作</th>
                </tr>
              </thead>
              <tbody>
                {filteredArticles.map((article) => (
                  <tr
                    key={article.id}
                    onClick={() => {
                      setViewingArticleId(article.id);
                      setShowArticleView(true);
                    }}
                    style={{ cursor: 'pointer' }}
                  >
                    <td className="article-title-cell">
                      {article.title || article.content.substring(0, 50)}
                    </td>
                    <td className="article-excerpt-cell">
                      {article.content.substring(0, 100)}
                      {article.content.length > 100 ? '...' : ''}
                    </td>
                    <td>{getStatusBadge(article)}</td>
                    <td>{getWordCount(article.content)} 字</td>
                    <td>v{article.version || '1.0'}</td>
                    <td>{new Date(article.finalized_at).toLocaleDateString()}</td>
                    <td>
                      {article.published_at
                        ? new Date(article.published_at).toLocaleDateString()
                        : '-'}
                    </td>
                    <td className="article-actions-cell" onClick={(e) => e.stopPropagation()}>
                      <button
                        className="icon-button"
                        onClick={() => {
                          setEditingArticleId(article.id);
                          setShowArticleEditor(true);
                        }}
                        title="编辑"
                      >
                        ✏️
                      </button>
                      <button
                        className="icon-button"
                        onClick={() => handlePublishTrack(article)}
                        title="发布跟踪"
                      >
                        📊
                      </button>
                      <button
                        className="icon-button"
                        onClick={() => handleDelete(article.id)}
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

      {showArticleView && viewingArticleId && (
        <ArticleView
          articleId={viewingArticleId}
          onClose={() => {
            setShowArticleView(false);
            setViewingArticleId(undefined);
          }}
          onEdit={() => {
            setShowArticleView(false);
            setEditingArticleId(viewingArticleId);
            setShowArticleEditor(true);
          }}
          onExport={async (format) => {
            try {
              const article = articles.find((a) => a.id === viewingArticleId);
              if (!article) return;

              const handler = `export:${format}`;
              const filePath = await ipcRenderer.invoke(handler, {
                title: article.title || article.content.substring(0, 50),
                content: article.content,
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

      {showArticleEditor && editingArticleId && (
        <ArticleEditor
          articleId={editingArticleId}
          onClose={() => {
            setShowArticleEditor(false);
            setEditingArticleId(undefined);
          }}
          onSuccess={loadArticles}
        />
      )}

      {showPublishDialog && selectedArticle && (
        <PublishDataDialog
          isOpen={showPublishDialog}
          articleId={selectedArticle.id}
          articleTitle={selectedArticle.content.substring(0, 50)}
          onClose={() => {
            setShowPublishDialog(false);
            setSelectedArticle(null);
          }}
          onSuccess={() => {
            loadArticles();
          }}
        />
      )}
    </div>
  );
};

export default ArticleList;

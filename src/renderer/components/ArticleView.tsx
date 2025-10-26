/**
 * 文章查看组件（定稿后的展示）
 */

import React, { useState, useEffect } from 'react';
const { ipcRenderer } = window.require('electron');
import './ArticleView.css';
import { VersionHistory } from './VersionHistory';

interface Article {
  id: number;
  topic_id: number;
  title: string;
  content: string;
  status: string;
  current_version: number;
  created_at: string;
  updated_at: string;
}

interface ArticleViewProps {
  articleId: number;
  onClose: () => void;
  onEdit?: () => void;
  onExport?: (format: 'md' | 'html' | 'pdf') => void;
}

const ArticleView: React.FC<ArticleViewProps> = ({ articleId, onClose, onEdit, onExport }) => {
  const [article, setArticle] = useState<Article | null>(null);
  const [loading, setLoading] = useState(true);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [showVersionHistory, setShowVersionHistory] = useState(false);

  useEffect(() => {
    loadArticle();
  }, [articleId]);

  const loadArticle = async () => {
    try {
      setLoading(true);
      const data = await ipcRenderer.invoke('draft:getById', articleId);
      setArticle(data);
    } catch (error) {
      console.error('加载文章失败:', error);
      alert('加载文章失败: ' + (error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleExport = (format: 'md' | 'html' | 'pdf') => {
    setShowExportMenu(false);
    onExport?.(format);
  };

  const getWordCount = (content: string) => {
    return content.length;
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (loading) {
    return (
      <div className="article-view-overlay">
        <div className="article-view-container">
          <div className="loading-state">加载中...</div>
        </div>
      </div>
    );
  }

  if (!article) {
    return (
      <div className="article-view-overlay">
        <div className="article-view-container">
          <div className="error-state">文章不存在</div>
        </div>
      </div>
    );
  }

  return (
    <div className="article-view-overlay" onMouseDown={onClose}>
      <div className="article-view-container" onMouseDown={(e) => e.stopPropagation()}>
        <div className="article-view-header">
          <div className="article-actions">
            {article.status !== 'final' && onEdit && (
              <button className="action-button" onClick={onEdit} title="编辑">
                ✏️ 编辑
              </button>
            )}
            <button
              className="action-button"
              onClick={() => setShowVersionHistory(true)}
              title="版本历史"
            >
              📋 版本历史
            </button>
            <div className="export-dropdown">
              <button
                className="action-button"
                onClick={() => setShowExportMenu(!showExportMenu)}
                title="导出"
              >
                📥 导出
              </button>
              {showExportMenu && (
                <div className="export-menu">
                  <button onClick={() => handleExport('md')}>Markdown (.md)</button>
                  <button onClick={() => handleExport('html')}>HTML (.html)</button>
                  <button onClick={() => handleExport('pdf')}>PDF (.pdf)</button>
                </div>
              )}
            </div>
            <button className="close-button" onClick={onClose}>
              ✕
            </button>
          </div>
        </div>

        <article className="article-content">
          <header className="article-header">
            <h1 className="article-title">{article.title}</h1>
            <div className="article-meta">
              <span className="meta-item">
                {article.status === 'final' ? '✓ 已定稿' : '📝 草稿'}
              </span>
              <span className="meta-item">v{article.current_version}</span>
              <span className="meta-item">{getWordCount(article.content)} 字</span>
              <span className="meta-item">{formatDate(article.updated_at)}</span>
            </div>
          </header>

          <div className="article-body">
            {article.content.split('\n').map((paragraph, index) => {
              if (paragraph.trim() === '') return <br key={index} />;
              return (
                <p key={index} className="article-paragraph">
                  {paragraph}
                </p>
              );
            })}
          </div>

          <footer className="article-footer">
            <div className="footer-info">
              <p>创建于: {formatDate(article.created_at)}</p>
              {article.updated_at !== article.created_at && (
                <p>最后更新: {formatDate(article.updated_at)}</p>
              )}
            </div>
          </footer>
        </article>

        {/* 版本历史 */}
        {showVersionHistory && (
          <VersionHistory
            draftId={articleId}
            currentVersion={article.current_version}
            onClose={() => setShowVersionHistory(false)}
            onRestore={(versionNumber) => {
              loadArticle();
              setShowVersionHistory(false);
            }}
          />
        )}
      </div>
    </div>
  );
};

export default ArticleView;

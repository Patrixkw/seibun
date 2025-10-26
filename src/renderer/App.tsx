/**
 * React 应用主组件
 */

import React, { useState } from 'react';
import Canvas from '../modules/canvas/Canvas';
import Settings from './components/Settings';
import SourceList from './components/SourceList';
import TopicList from './components/TopicList';
import DraftList from './components/DraftList';
import ArticleList from './components/ArticleList';
import { AnalysisReport } from './components/AnalysisReport';
import './App.css';

function App() {
  const [showSettings, setShowSettings] = useState(false);
  const [showAnalysis, setShowAnalysis] = useState(false);
  const [showSidebar, setShowSidebar] = useState(true);
  const [currentView, setCurrentView] = useState<'canvas' | 'sources' | 'topics' | 'drafts' | 'articles'>('canvas');
  const projectId = 1; // 使用默认项目

  return (
    <div className="app">
      <header className="app-header">
        <h1>AI Writer</h1>
        <div className="app-toolbar">
          <div className="view-tabs">
            <button
              className={`tab-button ${currentView === 'canvas' ? 'active' : ''}`}
              onClick={() => setCurrentView('canvas')}
            >
              🎨 画布
            </button>
            <button
              className={`tab-button ${currentView === 'sources' ? 'active' : ''}`}
              onClick={() => setCurrentView('sources')}
            >
              📚 信源
            </button>
            <button
              className={`tab-button ${currentView === 'topics' ? 'active' : ''}`}
              onClick={() => setCurrentView('topics')}
            >
              💡 选题
            </button>
            <button
              className={`tab-button ${currentView === 'drafts' ? 'active' : ''}`}
              onClick={() => setCurrentView('drafts')}
            >
              📝 初稿
            </button>
            <button
              className={`tab-button ${currentView === 'articles' ? 'active' : ''}`}
              onClick={() => setCurrentView('articles')}
            >
              ✅ 成文
            </button>
          </div>
          <button
            className="toolbar-button"
            onClick={() => setShowAnalysis(true)}
            title="效果分析"
          >
            📊 分析
          </button>
          <button
            className="toolbar-button"
            onClick={() => setShowSettings(true)}
            title="设置"
          >
            ⚙️ 设置
          </button>
        </div>
      </header>
      <main className="app-main">
        {currentView === 'canvas' && <Canvas />}
        {currentView === 'sources' && <SourceList projectId={projectId} />}
        {currentView === 'topics' && <TopicList projectId={projectId} />}
        {currentView === 'drafts' && <DraftList projectId={projectId} />}
        {currentView === 'articles' && <ArticleList projectId={projectId} />}
      </main>
      {showSettings && <Settings onClose={() => setShowSettings(false)} />}
      {showAnalysis && <AnalysisReport onClose={() => setShowAnalysis(false)} />}
    </div>
  );
}

export default App;

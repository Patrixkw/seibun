/**
 * 画布组件 - 使用 React Flow
 */

import React, { useCallback, useEffect, useState } from 'react';
import {
  ReactFlow,
  MiniMap,
  Controls,
  Background,
  useNodesState,
  useEdgesState,
  addEdge,
  Connection,
  BackgroundVariant,
  NodeTypes,
  Node,
  Edge,
} from '@xyflow/react';
import dagre from 'dagre';
import '@xyflow/react/dist/style.css';
import './Canvas.css';
import { SourceCard } from '../../renderer/components/SourceCard';
import { SourceDialog } from '../../renderer/components/SourceDialog';
import { TopicCard } from '../../renderer/components/TopicCard';
import { BrainstormDialog } from '../../renderer/components/BrainstormDialog';
import { DraftCard } from '../../renderer/components/DraftCard';
import { ArticleCard } from '../../renderer/components/ArticleCard';
import { GeneratingCard } from '../../renderer/components/GeneratingCard';
import { api } from '../../renderer/api';
import { ContextMenu } from './ContextMenu';
import GenerateDraftDialog from '../../renderer/components/GenerateDraftDialog';
import { PublishDataDialog } from '../../renderer/components/PublishDataDialog';
import DraftEditor from '../../renderer/components/DraftEditor';
import ArticleView from '../../renderer/components/ArticleView';
import ArticleEditor from '../../renderer/components/ArticleEditor';
import TopicForm from '../../renderer/components/TopicForm';

// 注册自定义节点类型
const nodeTypes: NodeTypes = {
  source: SourceCard,
  topic: TopicCard,
  draft: DraftCard,
  article: ArticleCard,
  generating: GeneratingCard,
};

// 默认项目ID（后续从路由或上下文获取）
const DEFAULT_PROJECT_ID = 1;

const initialNodes: Node[] = [];
const initialEdges: any[] = [];

// 生成任务状态
interface GeneratingTask {
  tempId: string;
  type: 'topic' | 'draft' | 'article';
  status: 'generating' | 'failed';
  sourceNodeId?: string;
  error?: string;
}

function Canvas() {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);
  const [selectedNodes, setSelectedNodes] = useState<string[]>([]);

  const [sourceDialogOpen, setSourceDialogOpen] = useState(false);
  const [sourceDialogMode, setSourceDialogMode] = useState<'create' | 'edit'>('create');
  const [editingSource, setEditingSource] = useState<any>(null);

  const [brainstormDialogOpen, setBrainstormDialogOpen] = useState(false);
  const [generateDraftDialogOpen, setGenerateDraftDialogOpen] = useState(false);
  const [selectedTopic, setSelectedTopic] = useState<any>(null);

  const [publishDataDialogOpen, setPublishDataDialogOpen] = useState(false);
  const [selectedArticle, setSelectedArticle] = useState<any>(null);

  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    node: any;
  } | null>(null);

  // 生成任务管理
  const [generatingTasks, setGeneratingTasks] = useState<Map<string, GeneratingTask>>(new Map());
  const [tempIdCounter, setTempIdCounter] = useState(0);

  // 编辑器/查看器状态
  const [showDraftEditor, setShowDraftEditor] = useState(false);
  const [editingDraftId, setEditingDraftId] = useState<number | undefined>();
  const [showArticleView, setShowArticleView] = useState(false);
  const [viewingArticleId, setViewingArticleId] = useState<number | undefined>();
  const [showArticleEditor, setShowArticleEditor] = useState(false);
  const [editingArticleId, setEditingArticleId] = useState<number | undefined>();
  const [showTopicForm, setShowTopicForm] = useState(false);
  const [editingTopicId, setEditingTopicId] = useState<number | undefined>();

  // 加载数据
  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      // 定义每列的X坐标和垂直间距
      const COLUMN_X = {
        source: 100,
        topic: 600,
        draft: 1100,
        article: 1600,
      };
      const VERTICAL_SPACING = 250; // 垂直间距
      const START_Y = 100;

      // 加载信源
      const sources = await api.source.getByProject(DEFAULT_PROJECT_ID);
      const sourceNodes = sources.map((source: any, index: number) => ({
        id: `source-${source.id}`,
        type: 'source',
        position: {
          x: source.canvas_x ?? COLUMN_X.source,
          y: source.canvas_y ?? START_Y + index * VERTICAL_SPACING,
        },
        data: {
          id: source.id,
          content: source.content,
          source_type: source.source_type,
          author: source.author,
          tags: source.tags,
        },
      }));

      // 加载选题
      const topics = await api.topic.getByProject(DEFAULT_PROJECT_ID);
      const topicNodes = topics.map((topic: any, index: number) => ({
        id: `topic-${topic.id}`,
        type: 'topic',
        position: {
          x: topic.canvas_x ?? COLUMN_X.topic,
          y: topic.canvas_y ?? START_Y + index * VERTICAL_SPACING,
        },
        data: {
          id: topic.id,
          title: topic.title,
          description: topic.description,
          status: topic.status,
          priority: topic.priority,
        },
      }));

      // 加载初稿
      const drafts = await api.draft.getByProject(DEFAULT_PROJECT_ID);
      const draftNodes = drafts.map((draft: any, index: number) => ({
        id: `draft-${draft.id}`,
        type: 'draft',
        position: {
          x: draft.canvas_x ?? COLUMN_X.draft,
          y: draft.canvas_y ?? START_Y + index * VERTICAL_SPACING,
        },
        data: {
          id: draft.id,
          title: draft.title,
          content: draft.content,
          status: draft.status,
          version: draft.version || '1.0',
        },
      }));

      // 加载成文
      const articles = await api.article.getByProject(DEFAULT_PROJECT_ID);
      const articleNodes = articles.map((article: any, index: number) => {
        let position = { x: COLUMN_X.article, y: START_Y + index * VERTICAL_SPACING };
        if (article.canvas_position) {
          try {
            position = JSON.parse(article.canvas_position);
          } catch (e) {
            console.warn('Failed to parse canvas_position for article', article.id);
          }
        }
        return {
          id: `article-${article.id}`,
          type: 'article',
          position,
          data: {
            id: article.id,
            content: article.content,
            version: article.version || '1.0',
            published_at: article.published_at,
            finalized_at: article.finalized_at,
          },
        };
      });

      setNodes([...sourceNodes, ...topicNodes, ...draftNodes, ...articleNodes]);

      // 加载连线（信源-选题-初稿-成文关系）
      const relations: any = await api.relations.getSourceTopicRelations(DEFAULT_PROJECT_ID);

      const edges = [];

      // 信源→选题 连线（实线）
      if (relations.sourceTopicRelations) {
        for (const rel of relations.sourceTopicRelations) {
          edges.push({
            id: `source-${rel.source_id}-topic-${rel.topic_id}`,
            source: `source-${rel.source_id}`,
            target: `topic-${rel.topic_id}`,
            type: 'default',
            style: { stroke: '#1a73e8', strokeWidth: 2 },
          });
        }
      }

      // 选题→初稿 连线（实线）
      if (relations.topicDraftRelations) {
        for (const rel of relations.topicDraftRelations) {
          edges.push({
            id: `topic-${rel.topic_id}-draft-${rel.draft_id}`,
            source: `topic-${rel.topic_id}`,
            target: `draft-${rel.draft_id}`,
            type: 'default',
            style: { stroke: '#22c55e', strokeWidth: 2 },
          });
        }
      }

      // 初稿→成文 连线（实线）
      if (relations.draftArticleRelations) {
        for (const rel of relations.draftArticleRelations) {
          edges.push({
            id: `draft-${rel.draft_id}-article-${rel.article_id}`,
            source: `draft-${rel.draft_id}`,
            target: `article-${rel.article_id}`,
            type: 'default',
            style: { stroke: '#a855f7', strokeWidth: 2 },
          });
        }
      }

      setEdges(edges);
    } catch (error) {
      console.error('加载数据失败:', error);
    }
  };

  // 处理节点位置变化
  const handleNodesChange = useCallback(
    (changes: any) => {
      onNodesChange(changes);

      // 保存位置更新
      changes.forEach((change: any) => {
        if (change.type === 'position' && change.dragging === false) {
          const node = nodes.find((n) => n.id === change.id);
          if (node && node.position) {
            if (node.id.startsWith('source-')) {
              const sourceId = parseInt(node.id.replace('source-', ''));
              api.source
                .update({
                  id: sourceId,
                  canvas_x: node.position.x,
                  canvas_y: node.position.y,
                })
                .catch(console.error);
            } else if (node.id.startsWith('topic-')) {
              const topicId = parseInt(node.id.replace('topic-', ''));
              api.topic
                .update({
                  id: topicId,
                  canvas_x: node.position.x,
                  canvas_y: node.position.y,
                })
                .catch(console.error);
            } else if (node.id.startsWith('draft-')) {
              const draftId = parseInt(node.id.replace('draft-', ''));
              api.draft
                .update({
                  id: draftId,
                  canvas_x: node.position.x,
                  canvas_y: node.position.y,
                })
                .catch(console.error);
            } else if (node.id.startsWith('article-')) {
              const articleId = parseInt(node.id.replace('article-', ''));
              api.article
                .update({
                  id: articleId,
                  canvas_x: node.position.x,
                  canvas_y: node.position.y,
                })
                .catch(console.error);
            }
          }
        }

        // 处理节点选择
        if (change.type === 'select') {
          const node = nodes.find((n) => n.id === change.id);
          if (node && change.selected) {
            setSelectedNodes((prev) =>
              prev.includes(change.id) ? prev : [...prev, change.id]
            );
          } else {
            setSelectedNodes((prev) => prev.filter((id) => id !== change.id));
          }
        }
      });
    },
    [nodes, onNodesChange]
  );

  // 处理连线
  const onConnect = useCallback(
    (connection: Connection) => {
      setEdges((eds) => addEdge(connection, eds));
    },
    [setEdges]
  );

  // 创建信源
  const handleCreateSource = () => {
    setSourceDialogMode('create');
    setEditingSource(null);
    setSourceDialogOpen(true);
  };

  // 提交信源表单
  const handleSourceSubmit = async (data: any) => {
    try {
      if (sourceDialogMode === 'create') {
        await api.source.create({
          project_id: DEFAULT_PROJECT_ID,
          ...data,
        });
      } else if (sourceDialogMode === 'edit') {
        await api.source.update(data);
      }
      await loadData();
    } catch (error) {
      console.error('保存信源失败:', error);
      alert('保存失败: ' + (error as Error).message);
    }
  };

  // 打开头脑风暴对话框
  const handleOpenBrainstorm = () => {
    const selectedSourceIds = selectedNodes
      .filter((id) => id.startsWith('source-'))
      .map((id) => parseInt(id.replace('source-', '')));

    if (selectedSourceIds.length === 0) {
      alert('请先选择至少一个信源');
      return;
    }

    setBrainstormDialogOpen(true);
  };

  // 创建占位节点
  const createPlaceholderNode = (
    type: 'topic' | 'draft' | 'article',
    sourceNodeId?: string
  ): string => {
    const tempId = `temp-${type}-${tempIdCounter}`;
    setTempIdCounter((prev) => prev + 1);

    // 计算位置（在源节点右侧）
    let position = { x: 600, y: 100 };
    if (sourceNodeId) {
      const sourceNode = nodes.find((n) => n.id === sourceNodeId);
      if (sourceNode) {
        position = {
          x: sourceNode.position.x + 500,
          y: sourceNode.position.y,
        };
      }
    }

    // 创建占位节点
    const placeholderNode: Node = {
      id: tempId,
      type: 'generating',
      position,
      data: {
        status: 'generating',
        type,
      },
    };

    setNodes((nds) => [...nds, placeholderNode]);

    // 如果有源节点，创建连线
    if (sourceNodeId) {
      const edgeId = `${sourceNodeId}-${tempId}`;
      setEdges((eds) => [
        ...eds,
        {
          id: edgeId,
          source: sourceNodeId,
          target: tempId,
          type: 'default',
          style: { stroke: '#d0d7de', strokeWidth: 2, strokeDasharray: '5,5' },
        },
      ]);
    }

    return tempId;
  };

  // 更新占位节点为失败状态
  const updatePlaceholderToFailed = (tempId: string, error: string) => {
    setNodes((nds) =>
      nds.map((node) => {
        if (node.id === tempId) {
          return {
            ...node,
            data: {
              ...node.data,
              status: 'failed',
              error,
            },
          };
        }
        return node;
      })
    );
  };

  // 移除占位节点
  const removePlaceholderNode = (tempId: string) => {
    setNodes((nds) => nds.filter((n) => n.id !== tempId));
    setEdges((eds) => eds.filter((e) => e.source !== tempId && e.target !== tempId));
  };

  // 执行头脑风暴
  const handleBrainstorm = async (options: any) => {
    // 立即关闭对话框并创建占位节点
    setBrainstormDialogOpen(false);

    const selectedSourceIds = selectedNodes
      .filter((id) => id.startsWith('source-'))
      .map((id) => id);

    // 为每个选中的信源创建一个占位节点（头脑风暴可能生成多个选题）
    const sourceNodeId = selectedSourceIds[0]; // 使用第一个作为参考位置
    const tempId = createPlaceholderNode('topic', sourceNodeId);

    try {
      const position = { x: 600, y: 100 };
      await api.topic.brainstormAndCreate(DEFAULT_PROJECT_ID, options, position);

      // 成功：移除占位节点，重新加载数据
      removePlaceholderNode(tempId);
      await loadData();
    } catch (error) {
      console.error('头脑风暴失败:', error);
      // 失败：更新占位节点为失败状态
      updatePlaceholderToFailed(tempId, (error as Error).message);
    }
  };

  // 处理节点双击
  const handleNodeDoubleClick = useCallback((event: React.MouseEvent, node: Node) => {
    const nodeType = node.id.split('-')[0];
    const nodeId = parseInt(node.id.split('-')[1]);

    if (nodeType === 'source') {
      // 打开信源编辑对话框
      api.source.getById(nodeId).then((source) => {
        setEditingSource(source);
        setSourceDialogMode('edit');
        setSourceDialogOpen(true);
      });
    } else if (nodeType === 'topic') {
      // 打开选题编辑对话框
      setEditingTopicId(nodeId);
      setShowTopicForm(true);
    } else if (nodeType === 'draft') {
      // 打开初稿编辑器
      setEditingDraftId(nodeId);
      setShowDraftEditor(true);
    } else if (nodeType === 'article') {
      // 打开成文编辑器
      setEditingArticleId(nodeId);
      setShowArticleEditor(true);
    }
  }, []);

  // 处理节点右键点击
  const handleNodeContextMenu = useCallback((event: React.MouseEvent, node: Node) => {
    event.preventDefault();
    setContextMenu({
      x: event.clientX,
      y: event.clientY,
      node,
    });
  }, []);

  // 处理生成初稿
  const [currentDraftTempId, setCurrentDraftTempId] = useState<string | null>(null);

  const handleDraftGenerateStart = (options: any) => {
    // 创建占位节点
    const topicNodeId = `topic-${options.topicId}`;
    const tempId = createPlaceholderNode('draft', topicNodeId);
    setCurrentDraftTempId(tempId);
    setContextMenu(null); // 清除右键菜单
  };

  const handleDraftGenerateSuccess = async () => {
    // 生成成功：移除占位节点，重新加载数据
    if (currentDraftTempId) {
      removePlaceholderNode(currentDraftTempId);
      setCurrentDraftTempId(null);
    }
    setSelectedTopic(null);
    await loadData();
  };

  const handleDraftGenerateError = (error: Error) => {
    // 生成失败：更新占位节点为失败状态
    if (currentDraftTempId) {
      updatePlaceholderToFailed(currentDraftTempId, error.message);
      setCurrentDraftTempId(null);
    }
    setSelectedTopic(null);
  };

  // 处理右键菜单操作
  const handleGenerateDownstream = async () => {
    if (!contextMenu) return;

    const nodeType = contextMenu.node.id.split('-')[0];
    const nodeId = parseInt(contextMenu.node.id.split('-')[1]);

    if (nodeType === 'source') {
      // 从信源生成选题 - 打开头脑风暴对话框
      setSelectedNodes([contextMenu.node.id]);
      setBrainstormDialogOpen(true);
      setContextMenu(null);
    } else if (nodeType === 'topic') {
      // 从选题生成初稿 - 打开生成初稿对话框
      const topic = await api.topic.getById(nodeId);
      setSelectedTopic(topic);
      setGenerateDraftDialogOpen(true);
      // 保留 contextMenu，稍后需要用来获取 topicNodeId
    } else if (nodeType === 'draft') {
      // 从初稿创建成文
      if (!confirm('确认将此初稿定稿为成文？')) {
        setContextMenu(null);
        return;
      }

      const draftNodeId = contextMenu.node.id;
      const tempId = createPlaceholderNode('article', draftNodeId);
      setContextMenu(null);

      try {
        const draft = await api.draft.getById(nodeId);
        await api.article.create({
          draft_id: draft.id,
          content: draft.content,
          finalized_at: new Date().toISOString(),
        });

        // 成功：移除占位节点，重新加载数据
        removePlaceholderNode(tempId);
        await loadData();
      } catch (error) {
        console.error('创建成文失败:', error);
        // 失败：更新占位节点为失败状态
        updatePlaceholderToFailed(tempId, (error as Error).message);
      }
    }
  };

  const handleLink = () => {
    alert('链接功能 - 待实现');
  };

  const handleEdit = () => {
    if (!contextMenu) return;

    const nodeType = contextMenu.node.id.split('-')[0];
    const nodeId = parseInt(contextMenu.node.id.split('-')[1]);

    if (nodeType === 'source') {
      api.source.getById(nodeId).then((source) => {
        setEditingSource(source);
        setSourceDialogMode('edit');
        setSourceDialogOpen(true);
        setContextMenu(null);
      });
    } else if (nodeType === 'topic') {
      setEditingTopicId(nodeId);
      setShowTopicForm(true);
      setContextMenu(null);
    } else if (nodeType === 'draft') {
      setEditingDraftId(nodeId);
      setShowDraftEditor(true);
      setContextMenu(null);
    } else if (nodeType === 'article') {
      setViewingArticleId(nodeId);
      setShowArticleView(true);
      setContextMenu(null);
    }
  };

  const handleDelete = async () => {
    if (!contextMenu) return;

    if (!confirm('确定要删除这个节点吗？')) return;

    const nodeType = contextMenu.node.id.split('-')[0];
    const nodeId = parseInt(contextMenu.node.id.split('-')[1]);

    try {
      if (nodeType === 'source') {
        await api.source.delete(nodeId);
      } else if (nodeType === 'topic') {
        await api.topic.delete(nodeId);
      } else if (nodeType === 'draft') {
        await api.draft.delete(nodeId);
      } else if (nodeType === 'article') {
        await api.article.delete(nodeId);
      }
      await loadData();
    } catch (error) {
      console.error('删除失败:', error);
      alert('删除失败: ' + (error as Error).message);
    }
  };

  const handlePublishTrack = async () => {
    if (!contextMenu) return;

    const nodeId = parseInt(contextMenu.node.id.split('-')[1]);

    try {
      const article = await api.article.getById(nodeId);
      setSelectedArticle(article);
      setPublishDataDialogOpen(true);
      setContextMenu(null);
    } catch (error) {
      console.error('打开发布跟踪失败:', error);
      alert('打开失败: ' + (error as Error).message);
    }
  };

  // 自动布局（使用 Dagre）
  const handleAutoLayout = () => {
    const dagreGraph = new dagre.graphlib.Graph();
    dagreGraph.setDefaultEdgeLabel(() => ({}));

    // 配置布局参数
    dagreGraph.setGraph({
      rankdir: 'LR', // Left to Right
      nodesep: 100,
      ranksep: 250,
      edgesep: 50,
    });

    // 添加节点
    nodes.forEach((node) => {
      dagreGraph.setNode(node.id, { width: 300, height: 150 });
    });

    // 添加边
    edges.forEach((edge) => {
      dagreGraph.setEdge(edge.source, edge.target);
    });

    // 计算布局
    dagre.layout(dagreGraph);

    // 更新节点位置
    const layoutedNodes = nodes.map((node) => {
      const nodeWithPosition = dagreGraph.node(node.id);
      return {
        ...node,
        position: {
          x: nodeWithPosition.x - 150, // 居中节点
          y: nodeWithPosition.y - 75,
        },
      };
    });

    setNodes(layoutedNodes);

    // 保存新位置到数据库
    layoutedNodes.forEach((node) => {
      if (node.id.startsWith('source-')) {
        const sourceId = parseInt(node.id.replace('source-', ''));
        api.source.update({
          id: sourceId,
          canvas_x: node.position.x,
          canvas_y: node.position.y,
        }).catch(console.error);
      } else if (node.id.startsWith('topic-')) {
        const topicId = parseInt(node.id.replace('topic-', ''));
        api.topic.update({
          id: topicId,
          canvas_x: node.position.x,
          canvas_y: node.position.y,
        }).catch(console.error);
      } else if (node.id.startsWith('draft-')) {
        const draftId = parseInt(node.id.replace('draft-', ''));
        api.draft.update({
          id: draftId,
          canvas_x: node.position.x,
          canvas_y: node.position.y,
        }).catch(console.error);
      } else if (node.id.startsWith('article-')) {
        const articleId = parseInt(node.id.replace('article-', ''));
        api.article.update({
          id: articleId,
          canvas_x: node.position.x,
          canvas_y: node.position.y,
        }).catch(console.error);
      }
    });
  };

  return (
    <div className="canvas-container">
      {/* 工具栏 */}
      <div
        style={{
          position: 'absolute',
          top: '16px',
          left: '16px',
          zIndex: 10,
          display: 'flex',
          gap: '8px',
        }}
      >
        <button
          onClick={handleCreateSource}
          style={{
            padding: '8px 16px',
            fontSize: '14px',
            border: 'none',
            borderRadius: '6px',
            background: '#2da44e',
            color: 'white',
            cursor: 'pointer',
            boxShadow: '0 1px 3px rgba(0,0,0,0.12)',
          }}
        >
          + 创建信源
        </button>

        <button
          onClick={handleOpenBrainstorm}
          disabled={selectedNodes.filter((id) => id.startsWith('source-')).length === 0}
          style={{
            padding: '8px 16px',
            fontSize: '14px',
            border: 'none',
            borderRadius: '6px',
            background:
              selectedNodes.filter((id) => id.startsWith('source-')).length > 0
                ? '#0969da'
                : '#6c757d',
            color: 'white',
            cursor:
              selectedNodes.filter((id) => id.startsWith('source-')).length > 0
                ? 'pointer'
                : 'not-allowed',
            boxShadow: '0 1px 3px rgba(0,0,0,0.12)',
          }}
        >
          💡 头脑风暴
          {selectedNodes.filter((id) => id.startsWith('source-')).length > 0 &&
            ` (${selectedNodes.filter((id) => id.startsWith('source-')).length})`}
        </button>

        <button
          onClick={handleAutoLayout}
          disabled={nodes.length === 0}
          style={{
            padding: '8px 16px',
            fontSize: '14px',
            border: 'none',
            borderRadius: '6px',
            background: nodes.length > 0 ? '#8b5cf6' : '#6c757d',
            color: 'white',
            cursor: nodes.length > 0 ? 'pointer' : 'not-allowed',
            boxShadow: '0 1px 3px rgba(0,0,0,0.12)',
          }}
        >
          📐 自动排列
        </button>
      </div>

      {/* 画布 */}
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={handleNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onNodeDoubleClick={handleNodeDoubleClick}
        onNodeContextMenu={handleNodeContextMenu}
        onPaneClick={() => setContextMenu(null)}
        nodeTypes={nodeTypes}
        fitView
      >
        <Controls />
        <MiniMap />
        <Background variant={BackgroundVariant.Dots} gap={12} size={1} />
      </ReactFlow>

      {/* 右键菜单 */}
      {contextMenu && (
        <ContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          node={contextMenu.node}
          onClose={() => setContextMenu(null)}
          onGenerateDownstream={handleGenerateDownstream}
          onLink={handleLink}
          onEdit={handleEdit}
          onDelete={handleDelete}
          onPublishTrack={handlePublishTrack}
        />
      )}

      {/* 对话框 */}
      <SourceDialog
        isOpen={sourceDialogOpen}
        mode={sourceDialogMode}
        initialData={editingSource}
        onClose={() => setSourceDialogOpen(false)}
        onSubmit={handleSourceSubmit}
      />

      <BrainstormDialog
        isOpen={brainstormDialogOpen}
        projectId={DEFAULT_PROJECT_ID}
        selectedSources={selectedNodes
          .filter((id) => id.startsWith('source-'))
          .map((id) => parseInt(id.replace('source-', '')))}
        onClose={() => setBrainstormDialogOpen(false)}
        onSubmit={handleBrainstorm}
      />

      {selectedTopic && generateDraftDialogOpen && (
        <GenerateDraftDialog
          topicId={selectedTopic.id}
          topicTitle={selectedTopic.title}
          onClose={() => {
            setGenerateDraftDialogOpen(false);
            setSelectedTopic(null);
            setContextMenu(null);
          }}
          onStartGenerate={handleDraftGenerateStart}
          onSuccess={handleDraftGenerateSuccess}
          onError={handleDraftGenerateError}
        />
      )}

      {selectedArticle && (
        <PublishDataDialog
          isOpen={publishDataDialogOpen}
          articleId={selectedArticle.id}
          articleTitle={selectedArticle.content.substring(0, 50)}
          onClose={() => {
            setPublishDataDialogOpen(false);
            setSelectedArticle(null);
          }}
          onSuccess={() => {
            alert('发布数据保存成功！');
          }}
        />
      )}

      {/* 初稿编辑器 */}
      {showDraftEditor && (
        <DraftEditor
          draftId={editingDraftId}
          projectId={DEFAULT_PROJECT_ID}
          onClose={() => {
            setShowDraftEditor(false);
            setEditingDraftId(undefined);
          }}
          onSuccess={loadData}
        />
      )}

      {/* 成文查看器 */}
      {showArticleView && viewingArticleId && (
        <ArticleView
          articleId={viewingArticleId}
          onClose={() => {
            setShowArticleView(false);
            setViewingArticleId(undefined);
          }}
          onEdit={() => {
            // 打开成文编辑器
            setShowArticleView(false);
            setEditingArticleId(viewingArticleId);
            setShowArticleEditor(true);
          }}
          onExport={async (format) => {
            try {
              const article: any = await api.article.getById(viewingArticleId);
              const { ipcRenderer } = window.require('electron');
              const handler = `export:${format}`;
              const filePath = await ipcRenderer.invoke(handler, {
                title: article.content.substring(0, 50),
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

      {/* 成文编辑器 */}
      {showArticleEditor && editingArticleId && (
        <ArticleEditor
          articleId={editingArticleId}
          onClose={() => {
            setShowArticleEditor(false);
            setEditingArticleId(undefined);
          }}
          onSuccess={loadData}
        />
      )}

      {/* 选题编辑 */}
      {showTopicForm && (
        <TopicForm
          topicId={editingTopicId}
          projectId={DEFAULT_PROJECT_ID}
          onClose={() => {
            setShowTopicForm(false);
            setEditingTopicId(undefined);
          }}
          onSuccess={loadData}
        />
      )}
    </div>
  );
}

export default Canvas;

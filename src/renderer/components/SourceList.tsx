/**
 * 信源列表组件
 */

import React, { useState, useEffect, useMemo } from 'react';
const { ipcRenderer } = window.require('electron');
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  flexRender,
  createColumnHelper,
  SortingState,
  ColumnFiltersState,
} from '@tanstack/react-table';
import SourceForm from './SourceForm';
import './SourceList.css';

interface Source {
  id: number;
  title?: string;
  content: string;
  source_type?: string;
  author?: string;
  created_at: string;
}

interface SourceListProps {
  projectId: number;
}

const columnHelper = createColumnHelper<Source>();

const SourceList: React.FC<SourceListProps> = ({ projectId }) => {
  const [sources, setSources] = useState<Source[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | undefined>();
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'card' | 'table'>('card');
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);

  useEffect(() => {
    loadSources();
  }, [projectId]);

  const loadSources = async () => {
    try {
      setLoading(true);
      const data = await ipcRenderer.invoke('source:getByProject', projectId);
      setSources(data || []);
    } catch (error) {
      console.error('加载信源失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('确定要删除这个信源吗？')) return;

    try {
      await ipcRenderer.invoke('source:delete', id);
      loadSources();
    } catch (error) {
      console.error('删除失败:', error);
      alert('删除失败: ' + (error as Error).message);
    }
  };

  const handleEdit = (id: number) => {
    setEditingId(id);
    setShowForm(true);
  };

  const handleCreate = () => {
    setEditingId(undefined);
    setShowForm(true);
  };

  const handleFormClose = () => {
    setShowForm(false);
    setEditingId(undefined);
  };

  const handleFormSuccess = () => {
    loadSources();
  };

  const filteredSources = sources.filter((source) =>
    searchQuery
      ? source.content.toLowerCase().includes(searchQuery.toLowerCase())
      : true
  );

  // 定义表格列
  const columns = useMemo(
    () => [
      columnHelper.accessor('content', {
        header: '内容',
        cell: (info) => {
          const content = info.getValue();
          return content.length > 150 ? content.substring(0, 150) + '...' : content;
        },
      }),
      columnHelper.accessor('source_type', {
        header: '类型',
        cell: (info) => info.getValue() || '-',
      }),
      columnHelper.accessor('author', {
        header: '作者',
        cell: (info) => info.getValue() || '-',
      }),
      columnHelper.accessor('created_at', {
        header: '创建时间',
        cell: (info) => new Date(info.getValue()).toLocaleDateString(),
      }),
      columnHelper.display({
        id: 'actions',
        header: '操作',
        cell: ({ row }) => (
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              className="table-button"
              onClick={() => handleEdit(row.original.id)}
            >
              编辑
            </button>
            <button
              className="table-button danger"
              onClick={() => handleDelete(row.original.id)}
            >
              删除
            </button>
          </div>
        ),
      }),
    ],
    []
  );

  // 创建表格实例
  const table = useReactTable({
    data: filteredSources,
    columns,
    state: {
      sorting,
      columnFilters,
    },
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });

  return (
    <div className="source-list">
      <div className="source-list-header">
        <h3>信源库 ({sources.length})</h3>
        <div className="source-list-actions">
          <div className="view-toggle">
            <button
              className={`toggle-button ${viewMode === 'card' ? 'active' : ''}`}
              onClick={() => setViewMode('card')}
              title="卡片视图"
            >
              🔲
            </button>
            <button
              className={`toggle-button ${viewMode === 'table' ? 'active' : ''}`}
              onClick={() => setViewMode('table')}
              title="表格视图"
            >
              📋
            </button>
          </div>
          <input
            type="text"
            className="search-input"
            placeholder="搜索信源..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <button className="button-primary" onClick={handleCreate}>
            + 创建信源
          </button>
        </div>
      </div>

      <div className="source-list-content">
        {loading ? (
          <div className="loading">加载中...</div>
        ) : filteredSources.length === 0 ? (
          <div className="empty-state">
            <p>暂无信源</p>
            <button className="button-primary" onClick={handleCreate}>
              创建第一个信源
            </button>
          </div>
        ) : viewMode === 'card' ? (
          <div className="source-grid">
            {filteredSources.map((source) => (
              <div key={source.id} className="source-card">
                <div className="source-card-header">
                  <div className="source-card-actions">
                    <button
                      className="icon-button"
                      onClick={() => handleEdit(source.id)}
                      title="编辑"
                    >
                      ✏️
                    </button>
                    <button
                      className="icon-button"
                      onClick={() => handleDelete(source.id)}
                      title="删除"
                    >
                      🗑️
                    </button>
                  </div>
                </div>
                <div className="source-card-content">
                  <p className="source-excerpt">
                    {source.content.substring(0, 250)}
                    {source.content.length > 250 ? '...' : ''}
                  </p>
                </div>
                <div className="source-card-footer">
                  {source.source_type && (
                    <span className="source-tag">{source.source_type}</span>
                  )}
                  {source.author && (
                    <span className="source-author">作者: {source.author}</span>
                  )}
                  <span className="source-date">
                    {new Date(source.created_at).toLocaleDateString()}
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="table-container">
            <table className="data-table">
              <thead>
                {table.getHeaderGroups().map((headerGroup) => (
                  <tr key={headerGroup.id}>
                    {headerGroup.headers.map((header) => (
                      <th key={header.id}>
                        {header.isPlaceholder ? null : (
                          <div
                            className={header.column.getCanSort() ? 'sortable' : ''}
                            onClick={header.column.getToggleSortingHandler()}
                          >
                            {flexRender(
                              header.column.columnDef.header,
                              header.getContext()
                            )}
                            {{
                              asc: ' 🔼',
                              desc: ' 🔽',
                            }[header.column.getIsSorted() as string] ?? null}
                          </div>
                        )}
                      </th>
                    ))}
                  </tr>
                ))}
              </thead>
              <tbody>
                {table.getRowModel().rows.map((row) => (
                  <tr key={row.id}>
                    {row.getVisibleCells().map((cell) => (
                      <td key={cell.id}>
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="table-pagination">
              <button
                onClick={() => table.previousPage()}
                disabled={!table.getCanPreviousPage()}
                className="pagination-button"
              >
                上一页
              </button>
              <span className="pagination-info">
                第 {table.getState().pagination.pageIndex + 1} 页，共{' '}
                {table.getPageCount()} 页
              </span>
              <button
                onClick={() => table.nextPage()}
                disabled={!table.getCanNextPage()}
                className="pagination-button"
              >
                下一页
              </button>
            </div>
          </div>
        )}
      </div>

      {showForm && (
        <SourceForm
          sourceId={editingId}
          projectId={projectId}
          onClose={handleFormClose}
          onSuccess={handleFormSuccess}
        />
      )}
    </div>
  );
};

export default SourceList;

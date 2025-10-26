/**
 * 富文本编辑器组件
 * 基于 Tiptap
 */

import React from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import Link from '@tiptap/extension-link';
import Image from '@tiptap/extension-image';
import TaskList from '@tiptap/extension-task-list';
import TaskItem from '@tiptap/extension-task-item';
import './Editor.css';

interface EditorProps {
  content: string;
  onChange: (content: string) => void;
  placeholder?: string;
  editable?: boolean;
}

export function Editor({ content, onChange, placeholder, editable = true }: EditorProps) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: {
          levels: [1, 2, 3, 4],
        },
      }),
      Placeholder.configure({
        placeholder: placeholder || '开始写作...',
      }),
      Link.configure({
        openOnClick: false,
      }),
      Image,
      TaskList,
      TaskItem.configure({
        nested: true,
      }),
    ],
    content,
    editable,
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML());
    },
  });

  if (!editor) {
    return null;
  }

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        border: '1px solid #d0d7de',
        borderRadius: '6px',
        overflow: 'hidden',
      }}
    >
      {/* 工具栏 */}
      {editable && (
        <div
          style={{
            display: 'flex',
            gap: '4px',
            padding: '8px',
            borderBottom: '1px solid #d0d7de',
            background: '#f6f8fa',
            flexWrap: 'wrap',
          }}
        >
          {/* 标题 */}
          <select
            onChange={(e) => {
              const level = parseInt(e.target.value);
              if (level === 0) {
                editor.chain().focus().setParagraph().run();
              } else {
                editor.chain().focus().toggleHeading({ level: level as any }).run();
              }
            }}
            style={{
              padding: '4px 8px',
              fontSize: '13px',
              border: '1px solid #d0d7de',
              borderRadius: '4px',
              background: 'white',
            }}
          >
            <option value="0">正文</option>
            <option value="1">标题 1</option>
            <option value="2">标题 2</option>
            <option value="3">标题 3</option>
            <option value="4">标题 4</option>
          </select>

          {/* 分隔符 */}
          <div style={{ width: '1px', background: '#d0d7de', margin: '0 4px' }} />

          {/* 粗体 */}
          <button
            onClick={() => editor.chain().focus().toggleBold().run()}
            className={editor.isActive('bold') ? 'is-active' : ''}
            style={{
              padding: '4px 8px',
              fontSize: '13px',
              border: '1px solid #d0d7de',
              borderRadius: '4px',
              background: editor.isActive('bold') ? '#ddf4ff' : 'white',
              cursor: 'pointer',
              fontWeight: 'bold',
            }}
          >
            B
          </button>

          {/* 斜体 */}
          <button
            onClick={() => editor.chain().focus().toggleItalic().run()}
            className={editor.isActive('italic') ? 'is-active' : ''}
            style={{
              padding: '4px 8px',
              fontSize: '13px',
              border: '1px solid #d0d7de',
              borderRadius: '4px',
              background: editor.isActive('italic') ? '#ddf4ff' : 'white',
              cursor: 'pointer',
              fontStyle: 'italic',
            }}
          >
            I
          </button>

          {/* 删除线 */}
          <button
            onClick={() => editor.chain().focus().toggleStrike().run()}
            className={editor.isActive('strike') ? 'is-active' : ''}
            style={{
              padding: '4px 8px',
              fontSize: '13px',
              border: '1px solid #d0d7de',
              borderRadius: '4px',
              background: editor.isActive('strike') ? '#ddf4ff' : 'white',
              cursor: 'pointer',
              textDecoration: 'line-through',
            }}
          >
            S
          </button>

          {/* 分隔符 */}
          <div style={{ width: '1px', background: '#d0d7de', margin: '0 4px' }} />

          {/* 无序列表 */}
          <button
            onClick={() => editor.chain().focus().toggleBulletList().run()}
            className={editor.isActive('bulletList') ? 'is-active' : ''}
            style={{
              padding: '4px 8px',
              fontSize: '13px',
              border: '1px solid #d0d7de',
              borderRadius: '4px',
              background: editor.isActive('bulletList') ? '#ddf4ff' : 'white',
              cursor: 'pointer',
            }}
          >
            • 列表
          </button>

          {/* 有序列表 */}
          <button
            onClick={() => editor.chain().focus().toggleOrderedList().run()}
            className={editor.isActive('orderedList') ? 'is-active' : ''}
            style={{
              padding: '4px 8px',
              fontSize: '13px',
              border: '1px solid #d0d7de',
              borderRadius: '4px',
              background: editor.isActive('orderedList') ? '#ddf4ff' : 'white',
              cursor: 'pointer',
            }}
          >
            1. 列表
          </button>

          {/* 任务列表 */}
          <button
            onClick={() => editor.chain().focus().toggleTaskList().run()}
            className={editor.isActive('taskList') ? 'is-active' : ''}
            style={{
              padding: '4px 8px',
              fontSize: '13px',
              border: '1px solid #d0d7de',
              borderRadius: '4px',
              background: editor.isActive('taskList') ? '#ddf4ff' : 'white',
              cursor: 'pointer',
            }}
          >
            ☑ 任务
          </button>

          {/* 分隔符 */}
          <div style={{ width: '1px', background: '#d0d7de', margin: '0 4px' }} />

          {/* 引用 */}
          <button
            onClick={() => editor.chain().focus().toggleBlockquote().run()}
            className={editor.isActive('blockquote') ? 'is-active' : ''}
            style={{
              padding: '4px 8px',
              fontSize: '13px',
              border: '1px solid #d0d7de',
              borderRadius: '4px',
              background: editor.isActive('blockquote') ? '#ddf4ff' : 'white',
              cursor: 'pointer',
            }}
          >
            " 引用
          </button>

          {/* 代码块 */}
          <button
            onClick={() => editor.chain().focus().toggleCodeBlock().run()}
            className={editor.isActive('codeBlock') ? 'is-active' : ''}
            style={{
              padding: '4px 8px',
              fontSize: '13px',
              border: '1px solid #d0d7de',
              borderRadius: '4px',
              background: editor.isActive('codeBlock') ? '#ddf4ff' : 'white',
              cursor: 'pointer',
              fontFamily: 'monospace',
            }}
          >
            {'</>'}
          </button>

          {/* 分隔符 */}
          <div style={{ width: '1px', background: '#d0d7de', margin: '0 4px' }} />

          {/* 撤销 */}
          <button
            onClick={() => editor.chain().focus().undo().run()}
            disabled={!editor.can().undo()}
            style={{
              padding: '4px 8px',
              fontSize: '13px',
              border: '1px solid #d0d7de',
              borderRadius: '4px',
              background: 'white',
              cursor: editor.can().undo() ? 'pointer' : 'not-allowed',
              opacity: editor.can().undo() ? 1 : 0.5,
            }}
          >
            ↶ 撤销
          </button>

          {/* 重做 */}
          <button
            onClick={() => editor.chain().focus().redo().run()}
            disabled={!editor.can().redo()}
            style={{
              padding: '4px 8px',
              fontSize: '13px',
              border: '1px solid #d0d7de',
              borderRadius: '4px',
              background: 'white',
              cursor: editor.can().redo() ? 'pointer' : 'not-allowed',
              opacity: editor.can().redo() ? 1 : 0.5,
            }}
          >
            ↷ 重做
          </button>
        </div>
      )}

      {/* 编辑器内容 */}
      <div
        style={{
          flex: 1,
          overflow: 'auto',
          padding: '16px',
        }}
      >
        <EditorContent
          editor={editor}
          style={{
            minHeight: '100%',
          }}
        />
      </div>
    </div>
  );
}

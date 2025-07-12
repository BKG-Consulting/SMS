import React, { useEffect } from 'react';
// @ts-ignore
import { EditorContent, useEditor } from '@tiptap/react';
// @ts-ignore
import StarterKit from '@tiptap/starter-kit';

interface RichTextEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  editable?: boolean;
  className?: string;
}

export const RichTextEditor: React.FC<RichTextEditorProps> = ({
  value,
  onChange,
  placeholder = 'Enter text...',
  editable = true,
  className = '',
}) => {
  // Defensive: If Tiptap is not installed, show error
  if (!EditorContent || !useEditor || !StarterKit) {
    return <div style={{ color: 'red' }}>Tiptap is not installed. Please run <code>npm install @tiptap/react @tiptap/starter-kit</code>.</div>;
  }

  const editor = useEditor({
    extensions: [
      StarterKit,
    ],
    content: value,
    editable,
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML());
    },
    editorProps: {
      attributes: {
        class: 'prose min-h-[120px] p-2 outline-none',
        placeholder,
      },
    },
  });

  // Keep editor in sync with value prop
  useEffect(() => {
    if (editor && value !== editor.getHTML()) {
      editor.commands.setContent(value || '<p></p>', false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  if (!editor) return <div>Loading editor...</div>;

  return (
    <div className={`border rounded bg-white ${className}`}>
      {/* Toolbar */}
      <div className="flex gap-2 border-b px-2 py-1 bg-gray-50">
        <button type="button" onClick={() => editor.chain().focus().toggleBold().run()} className={editor.isActive('bold') ? 'font-bold text-blue-600' : ''}>
          <b>B</b>
        </button>
        <button type="button" onClick={() => editor.chain().focus().toggleItalic().run()} className={editor.isActive('italic') ? 'italic text-blue-600' : ''}>
          <i>I</i>
        </button>
        <button type="button" onClick={() => editor.chain().focus().toggleBulletList().run()} className={editor.isActive('bulletList') ? 'text-blue-600' : ''}>
          • List
        </button>
        <button type="button" onClick={() => editor.chain().focus().toggleOrderedList().run()} className={editor.isActive('orderedList') ? 'text-blue-600' : ''}>
          1. List
        </button>
        <button type="button" onClick={() => editor.chain().focus().undo().run()} title="Undo">
          ⎌
        </button>
        <button type="button" onClick={() => editor.chain().focus().redo().run()} title="Redo">
          ↻
        </button>
      </div>
      {/* Editor Content */}
      <EditorContent editor={editor} />
    </div>
  );
};

export default RichTextEditor; 
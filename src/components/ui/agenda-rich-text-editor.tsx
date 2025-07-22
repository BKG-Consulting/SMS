"use client";

import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import TextAlign from '@tiptap/extension-text-align';
import Highlight from '@tiptap/extension-highlight';
import Link from '@tiptap/extension-link';
import { Button } from '@/components/ui/button';
import { 
  Bold, 
  Italic, 
  List, 
  ListOrdered, 
  Link as LinkIcon,
  Highlighter as HighlightIcon,
  AlignLeft,
  AlignCenter,
  AlignRight
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useState } from 'react';

interface AgendaRichTextEditorProps {
  readonly value: string;
  readonly onChange: (value: string) => void;
  readonly placeholder?: string;
  readonly editable?: boolean;
  readonly className?: string;
  readonly compact?: boolean;
}

export function AgendaRichTextEditor({
  value,
  onChange,
  placeholder = "Enter agenda item...",
  editable = true,
  className = "",
  compact = false
}: AgendaRichTextEditorProps) {
  const [showLinkInput, setShowLinkInput] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: false, // Disable headings for agenda items
        blockquote: false, // Disable blockquotes
        codeBlock: false, // Disable code blocks
        horizontalRule: false, // Disable horizontal rules
      }),
      Placeholder.configure({
        placeholder,
      }),
      TextAlign.configure({
        types: ['paragraph'],
      }),
      Highlight.configure({
        HTMLAttributes: {
          class: 'bg-yellow-200 px-1 rounded',
        },
      }),
      Link.configure({
        openOnClick: false,
        HTMLAttributes: {
          class: 'text-blue-600 underline cursor-pointer',
        },
      }),
    ],
    content: value,
    editable,
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML());
    },
    editorProps: {
      attributes: {
        class: cn(
          'prose prose-sm max-w-none focus:outline-none',
          compact ? 'min-h-[60px] p-2' : 'min-h-[80px] p-3',
          'text-gray-900 leading-relaxed border rounded-md border-gray-200',
          'focus-within:border-blue-400 focus-within:ring-1 focus-within:ring-blue-400',
          className
        ),
      },
    },
  });

  const toggleBold = () => editor?.chain().focus().toggleBold().run();
  const toggleItalic = () => editor?.chain().focus().toggleItalic().run();
  const toggleBulletList = () => editor?.chain().focus().toggleBulletList().run();
  const toggleOrderedList = () => editor?.chain().focus().toggleOrderedList().run();
  const toggleHighlight = () => editor?.chain().focus().toggleHighlight().run();

  const handleLinkToggle = () => {
    if (editor?.isActive('link')) {
      editor.chain().focus().unsetLink().run();
    } else {
      setShowLinkInput(true);
    }
  };

  const addLink = () => {
    if (linkUrl) {
      editor?.chain().focus().setLink({ href: linkUrl }).run();
    }
    setLinkUrl('');
    setShowLinkInput(false);
  };

  const setAlignment = (align: 'left' | 'center' | 'right') => {
    editor?.chain().focus().setTextAlign(align).run();
  };

  if (!editable) {
    return (
      <div 
        className={cn(
          "prose prose-sm max-w-none",
          compact ? "p-2" : "p-3",
          "text-gray-900 leading-relaxed",
          className
        )}
        dangerouslySetInnerHTML={{ __html: value }}
      />
    );
  }

  return (
    <div className="border border-gray-200 rounded-md overflow-hidden">
      {/* Toolbar */}
      <div className="flex items-center gap-1 p-2 bg-gray-50 border-b border-gray-200">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={toggleBold}
          className={cn(
            "h-7 w-7 p-0",
            editor?.isActive('bold') && "bg-blue-100 text-blue-600"
          )}
          title="Bold"
        >
          <Bold className="h-3.5 w-3.5" />
        </Button>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={toggleItalic}
          className={cn(
            "h-7 w-7 p-0",
            editor?.isActive('italic') && "bg-blue-100 text-blue-600"
          )}
          title="Italic"
        >
          <Italic className="h-3.5 w-3.5" />
        </Button>

        <div className="w-px h-5 bg-gray-300 mx-1" />

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={toggleBulletList}
          className={cn(
            "h-7 w-7 p-0",
            editor?.isActive('bulletList') && "bg-blue-100 text-blue-600"
          )}
          title="Bullet List"
        >
          <List className="h-3.5 w-3.5" />
        </Button>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={toggleOrderedList}
          className={cn(
            "h-7 w-7 p-0",
            editor?.isActive('orderedList') && "bg-blue-100 text-blue-600"
          )}
          title="Numbered List"
        >
          <ListOrdered className="h-3.5 w-3.5" />
        </Button>

        <div className="w-px h-5 bg-gray-300 mx-1" />

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => setAlignment('left')}
          className={cn(
            "h-7 w-7 p-0",
            editor?.isActive({ textAlign: 'left' }) && "bg-blue-100 text-blue-600"
          )}
          title="Align Left"
        >
          <AlignLeft className="h-3.5 w-3.5" />
        </Button>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => setAlignment('center')}
          className={cn(
            "h-7 w-7 p-0",
            editor?.isActive({ textAlign: 'center' }) && "bg-blue-100 text-blue-600"
          )}
          title="Align Center"
        >
          <AlignCenter className="h-3.5 w-3.5" />
        </Button>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => setAlignment('right')}
          className={cn(
            "h-7 w-7 p-0",
            editor?.isActive({ textAlign: 'right' }) && "bg-blue-100 text-blue-600"
          )}
          title="Align Right"
        >
          <AlignRight className="h-3.5 w-3.5" />
        </Button>

        <div className="w-px h-5 bg-gray-300 mx-1" />

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={toggleHighlight}
          className={cn(
            "h-7 w-7 p-0",
            editor?.isActive('highlight') && "bg-blue-100 text-blue-600"
          )}
          title="Highlight"
        >
          <HighlightIcon className="h-3.5 w-3.5" />
        </Button>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={handleLinkToggle}
          className={cn(
            "h-7 w-7 p-0",
            editor?.isActive('link') && "bg-blue-100 text-blue-600"
          )}
          title={editor?.isActive('link') ? "Remove Link" : "Add Link"}
        >
          <LinkIcon className="h-3.5 w-3.5" />
        </Button>

        {showLinkInput && (
          <div className="flex items-center gap-2 ml-2">
            <input
              type="url"
              placeholder="Enter URL"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              className="px-2 py-1 border border-gray-300 rounded text-sm w-32"
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  addLink();
                }
              }}
              autoFocus
            />
            <Button
              type="button"
              size="sm"
              onClick={addLink}
              className="h-6 px-2 text-xs"
            >
              Add
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setShowLinkInput(false);
                setLinkUrl('');
              }}
              className="h-6 px-2 text-xs"
            >
              Cancel
            </Button>
          </div>
        )}
      </div>

      {/* Editor */}
      <EditorContent editor={editor} />
    </div>
  );
}

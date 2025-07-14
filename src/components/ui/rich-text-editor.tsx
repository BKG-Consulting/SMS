"use client";

import React, { useEffect, useRef } from 'react';
import { useEditor, EditorContent, BubbleMenu, FloatingMenu } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Table from '@tiptap/extension-table';
import TableRow from '@tiptap/extension-table-row';
import TableCell from '@tiptap/extension-table-cell';
import TableHeader from '@tiptap/extension-table-header';
import CodeBlock from '@tiptap/extension-code-block';
import Link from '@tiptap/extension-link';
import Image from '@tiptap/extension-image';
import TextAlign from '@tiptap/extension-text-align';
import Underline from '@tiptap/extension-underline';
import Strike from '@tiptap/extension-strike';
import Highlight from '@tiptap/extension-highlight';
import { 
  Bold, 
  Italic, 
  Underline as UnderlineIcon, 
  Strikethrough, 
  List, 
  ListOrdered, 
  AlignLeft, 
  AlignCenter, 
  AlignRight, 
  AlignJustify,
  Code,
  Quote,
  Table as TableIcon,
  Link as LinkIcon,
  Image as ImageIcon,
  Highlighter,
  Undo,
  Redo,
  Heading1,
  Heading2,
  Heading3,
  Minus,
  X
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

interface RichTextEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  editable?: boolean;
  className?: string;
  minHeight?: string;
  showToolbar?: boolean;
  variant?: 'default' | 'minimal' | 'full';
}

const MenuButton = ({ 
  isActive, 
  onClick, 
  children, 
  title,
  disabled = false 
}: {
  isActive?: boolean;
  onClick: () => void;
  children: React.ReactNode;
  title?: string;
  disabled?: boolean;
}) => (
  <Button
    type="button"
    variant="ghost"
    size="sm"
    onClick={onClick}
    disabled={disabled}
    className={cn(
      "h-8 w-8 p-0 hover:bg-gray-100",
      isActive && "bg-blue-50 text-blue-600 hover:bg-blue-100",
      disabled && "opacity-50 cursor-not-allowed"
    )}
    title={title}
  >
    {children}
  </Button>
);

const Divider = () => <div className="w-px h-6 bg-gray-200 mx-1" />;

export const RichTextEditor: React.FC<RichTextEditorProps> = ({
  value,
  onChange,
  placeholder = 'Start writing...',
  editable = true,
  className = '',
  minHeight = '200px',
  showToolbar = true,
  variant = 'default'
}) => {
  const linkInputRef = useRef<HTMLInputElement>(null);
  const [showLinkInput, setShowLinkInput] = React.useState(false);
  const [linkUrl, setLinkUrl] = React.useState('');

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: {
          levels: [1, 2, 3]
        }
      }),
      Table.configure({
        resizable: true,
      }),
      TableRow,
      TableHeader,
      TableCell,
      CodeBlock.configure({
        HTMLAttributes: {
          class: 'bg-gray-50 rounded p-3 font-mono text-sm'
        }
      }),
      Link.configure({
        openOnClick: false,
        HTMLAttributes: {
          class: 'text-blue-600 underline cursor-pointer'
        }
      }),
      Image.configure({
        HTMLAttributes: {
          class: 'max-w-full h-auto rounded'
        }
      }),
      TextAlign.configure({
        types: ['heading', 'paragraph']
      }),
      Underline,
      Strike,
      Highlight.configure({
        HTMLAttributes: {
          class: 'bg-yellow-200'
        }
      })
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
          'min-h-[120px] p-4',
          'text-gray-900 leading-relaxed'
        ),
        placeholder,
      },
    },
  });

  // Keep editor in sync with value prop
  useEffect(() => {
    if (editor && value !== editor.getHTML()) {
      editor.commands.setContent(value || '<p></p>', false);
    }
  }, [value, editor]);

  const setLink = () => {
    if (linkUrl === '') {
      editor?.chain().focus().extendMarkRange('link').unsetLink().run();
      setShowLinkInput(false);
      return;
    }

    editor?.chain().focus().extendMarkRange('link').setLink({ href: linkUrl }).run();
    setShowLinkInput(false);
    setLinkUrl('');
  };

  const addImage = () => {
    const url = window.prompt('Enter image URL');
    if (url) {
      editor?.chain().focus().setImage({ src: url }).run();
    }
  };

  if (!editor) {
    return (
      <div className={cn(
        "border border-gray-200 rounded-lg bg-white",
        "flex items-center justify-center",
        "min-h-[200px] text-gray-500",
        className
      )}>
        <div className="flex items-center space-x-2">
          <div className="w-4 h-4 border-2 border-gray-300 border-t-blue-600 rounded-full animate-spin" />
          <span>Loading editor...</span>
        </div>
      </div>
    );
  }

  const toolbarItems = {
    text: [
      <MenuButton
        key="bold"
        isActive={editor.isActive('bold')}
        onClick={() => editor.chain().focus().toggleBold().run()}
        title="Bold"
      >
        <Bold className="h-4 w-4" />
      </MenuButton>,
      <MenuButton
        key="italic"
        isActive={editor.isActive('italic')}
        onClick={() => editor.chain().focus().toggleItalic().run()}
        title="Italic"
      >
        <Italic className="h-4 w-4" />
      </MenuButton>,
      <MenuButton
        key="underline"
        isActive={editor.isActive('underline')}
        onClick={() => editor.chain().focus().toggleUnderline().run()}
        title="Underline"
      >
        <UnderlineIcon className="h-4 w-4" />
      </MenuButton>,
      <MenuButton
        key="strike"
        isActive={editor.isActive('strike')}
        onClick={() => editor.chain().focus().toggleStrike().run()}
        title="Strikethrough"
      >
        <Strikethrough className="h-4 w-4" />
      </MenuButton>,
      <MenuButton
        key="highlight"
        isActive={editor.isActive('highlight')}
        onClick={() => editor.chain().focus().toggleHighlight().run()}
        title="Highlight"
      >
        <Highlighter className="h-4 w-4" />
      </MenuButton>
    ],
    headings: [
      <MenuButton
        key="h1"
        isActive={editor.isActive('heading', { level: 1 })}
        onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
        title="Heading 1"
      >
        <Heading1 className="h-4 w-4" />
      </MenuButton>,
      <MenuButton
        key="h2"
        isActive={editor.isActive('heading', { level: 2 })}
        onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
        title="Heading 2"
      >
        <Heading2 className="h-4 w-4" />
      </MenuButton>,
      <MenuButton
        key="h3"
        isActive={editor.isActive('heading', { level: 3 })}
        onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
        title="Heading 3"
      >
        <Heading3 className="h-4 w-4" />
      </MenuButton>
    ],
    lists: [
      <MenuButton
        key="bullet"
        isActive={editor.isActive('bulletList')}
        onClick={() => editor.chain().focus().toggleBulletList().run()}
        title="Bullet List"
      >
        <List className="h-4 w-4" />
      </MenuButton>,
      <MenuButton
        key="ordered"
        isActive={editor.isActive('orderedList')}
        onClick={() => editor.chain().focus().toggleOrderedList().run()}
        title="Numbered List"
      >
        <ListOrdered className="h-4 w-4" />
      </MenuButton>
    ],
    alignment: [
      <MenuButton
        key="left"
        isActive={editor.isActive({ textAlign: 'left' })}
        onClick={() => editor.chain().focus().setTextAlign('left').run()}
        title="Align Left"
      >
        <AlignLeft className="h-4 w-4" />
      </MenuButton>,
      <MenuButton
        key="center"
        isActive={editor.isActive({ textAlign: 'center' })}
        onClick={() => editor.chain().focus().setTextAlign('center').run()}
        title="Align Center"
      >
        <AlignCenter className="h-4 w-4" />
      </MenuButton>,
      <MenuButton
        key="right"
        isActive={editor.isActive({ textAlign: 'right' })}
        onClick={() => editor.chain().focus().setTextAlign('right').run()}
        title="Align Right"
      >
        <AlignRight className="h-4 w-4" />
      </MenuButton>,
      <MenuButton
        key="justify"
        isActive={editor.isActive({ textAlign: 'justify' })}
        onClick={() => editor.chain().focus().setTextAlign('justify').run()}
        title="Justify"
      >
        <AlignJustify className="h-4 w-4" />
      </MenuButton>
    ],
    blocks: [
      <MenuButton
        key="code"
        isActive={editor.isActive('codeBlock')}
        onClick={() => editor.chain().focus().toggleCodeBlock().run()}
        title="Code Block"
      >
        <Code className="h-4 w-4" />
      </MenuButton>,
      <MenuButton
        key="quote"
        isActive={editor.isActive('blockquote')}
        onClick={() => editor.chain().focus().toggleBlockquote().run()}
        title="Quote"
      >
        <Quote className="h-4 w-4" />
      </MenuButton>,
      <MenuButton
        key="table"
        onClick={() => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}
        title="Insert Table"
      >
        <TableIcon className="h-4 w-4" />
      </MenuButton>
    ],
    links: [
      <MenuButton
        key="link"
        isActive={editor.isActive('link')}
        onClick={() => setShowLinkInput(true)}
        title="Add Link"
      >
        <LinkIcon className="h-4 w-4" />
      </MenuButton>,
      <MenuButton
        key="image"
        onClick={addImage}
        title="Add Image"
      >
        <ImageIcon className="h-4 w-4" />
      </MenuButton>
    ],
    history: [
      <MenuButton
        key="undo"
        onClick={() => editor.chain().focus().undo().run()}
        disabled={!editor.can().undo()}
        title="Undo"
      >
        <Undo className="h-4 w-4" />
      </MenuButton>,
      <MenuButton
        key="redo"
        onClick={() => editor.chain().focus().redo().run()}
        disabled={!editor.can().redo()}
        title="Redo"
      >
        <Redo className="h-4 w-4" />
      </MenuButton>
    ]
  };

  const getToolbarItems = () => {
    switch (variant) {
      case 'minimal':
        return [...toolbarItems.text, <Divider key="div1" />, ...toolbarItems.lists];
      case 'full':
        return [
          ...toolbarItems.text,
          <Divider key="div1" />,
          ...toolbarItems.headings,
          <Divider key="div2" />,
          ...toolbarItems.lists,
          <Divider key="div3" />,
          ...toolbarItems.alignment,
          <Divider key="div4" />,
          ...toolbarItems.blocks,
          <Divider key="div5" />,
          ...toolbarItems.links,
          <Divider key="div6" />,
          ...toolbarItems.history
        ];
      default:
        return [
          ...toolbarItems.text,
          <Divider key="div1" />,
          ...toolbarItems.headings,
          <Divider key="div2" />,
          ...toolbarItems.lists,
          <Divider key="div3" />,
          ...toolbarItems.blocks,
          <Divider key="div4" />,
          ...toolbarItems.links
        ];
    }
  };

  return (
    <div className={cn(
      "border border-gray-200 rounded-lg bg-white overflow-hidden",
      "focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-blue-500",
      "transition-all duration-200",
      className
    )}>
      {/* Toolbar */}
      {showToolbar && (
        <div className="border-b border-gray-200 bg-gray-50 px-3 py-2">
          <div className="flex items-center gap-1 flex-wrap">
            {getToolbarItems()}
          </div>
          
          {/* Link Input */}
          {showLinkInput && (
            <div className="flex items-center gap-2 mt-2 p-2 bg-white rounded border">
              <Input
                ref={linkInputRef}
                type="url"
                placeholder="Enter URL..."
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    setLink();
                  }
                  if (e.key === 'Escape') {
                    setShowLinkInput(false);
                    setLinkUrl('');
                  }
                }}
                className="flex-1"
                autoFocus
              />
              <Button size="sm" onClick={setLink} className="h-8">
                Add
              </Button>
              <Button 
                size="sm" 
                variant="ghost" 
                onClick={() => {
                  setShowLinkInput(false);
                  setLinkUrl('');
                }}
                className="h-8 w-8 p-0"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          )}
        </div>
      )}

      {/* Editor Content */}
      <div style={{ minHeight }}>
        <EditorContent editor={editor} />
      </div>

      {/* Bubble Menu for selected text */}
      {editor && (
        <BubbleMenu 
          editor={editor} 
          tippyOptions={{ duration: 100 }}
          className="bg-white border border-gray-200 rounded-lg shadow-lg p-1 flex items-center gap-1"
        >
          <MenuButton
            isActive={editor.isActive('bold')}
            onClick={() => editor.chain().focus().toggleBold().run()}
          >
            <Bold className="h-4 w-4" />
          </MenuButton>
          <MenuButton
            isActive={editor.isActive('italic')}
            onClick={() => editor.chain().focus().toggleItalic().run()}
          >
            <Italic className="h-4 w-4" />
          </MenuButton>
          <MenuButton
            isActive={editor.isActive('link')}
            onClick={() => setShowLinkInput(true)}
          >
            <LinkIcon className="h-4 w-4" />
          </MenuButton>
        </BubbleMenu>
      )}

      {/* Floating Menu for empty paragraphs */}
      {editor && (
        <FloatingMenu 
          editor={editor} 
          tippyOptions={{ duration: 100 }}
          className="bg-white border border-gray-200 rounded-lg shadow-lg p-1 flex items-center gap-1"
        >
          <MenuButton
            onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
          >
            <Heading1 className="h-4 w-4" />
          </MenuButton>
          <MenuButton
            onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
          >
            <Heading2 className="h-4 w-4" />
          </MenuButton>
          <MenuButton
            onClick={() => editor.chain().focus().toggleBulletList().run()}
          >
            <List className="h-4 w-4" />
          </MenuButton>
          <MenuButton
            onClick={() => editor.chain().focus().toggleOrderedList().run()}
          >
            <ListOrdered className="h-4 w-4" />
          </MenuButton>
          <MenuButton
            onClick={() => editor.chain().focus().toggleBlockquote().run()}
          >
            <Quote className="h-4 w-4" />
          </MenuButton>
        </FloatingMenu>
      )}
    </div>
  );
};

export default RichTextEditor; 
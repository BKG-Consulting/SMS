'use client';

import React from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Heading from '@tiptap/extension-heading';
import Highlight from '@tiptap/extension-highlight';
import TextAlign from '@tiptap/extension-text-align';
import Link from '@tiptap/extension-link';
import { cn } from '@/lib/utils';

interface RichTextDisplayProps {
  content: string;
  className?: string;
  label?: string;
}

export const RichTextDisplay: React.FC<RichTextDisplayProps> = ({
  content,
  className,
  label
}) => {
  const editor = useEditor({
    extensions: [
      StarterKit,
      Heading.configure({
        levels: [1, 2, 3],
      }),
      Highlight,
      TextAlign.configure({
        types: ['heading', 'paragraph'],
      }),
      Link.configure({
        openOnClick: true,
        HTMLAttributes: {
          class: 'text-blue-600 underline cursor-pointer',
        },
      }),
    ],
    content: content || '<p>No content available</p>',
    editable: false, // Make it read-only
  });

  return (
    <div className={cn("w-full", className)}>
      {label && (
        <label className="block text-sm font-medium text-gray-700 mb-2">
          {label}
        </label>
      )}
      
      <div className="border border-gray-200 rounded-lg bg-gray-50">
        <div className="relative">
          <EditorContent 
            editor={editor} 
            className="p-4 min-h-[120px] prose prose-sm sm:prose-base max-w-none focus:outline-none rich-text-display"
          />
        </div>
      </div>
    </div>
  );
}; 
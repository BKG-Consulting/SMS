"use client";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Reply, 
  ReplyAll, 
  Forward, 
  Trash2, 
  Archive, 
  Star, 
  MoreHorizontal,
  Paperclip,
  Download,
  Calendar,
  User,
  Mail,
  Clock,
  ChevronLeft,
  ChevronRight
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Message } from "./MessageList";
import Link from "next/link";

interface MessageViewProps {
  message: Message | null;
  onClose: () => void;
  onReply: (messageId: string) => void;
  onReplyAll: (messageId: string) => void;
  onForward: (messageId: string) => void;
  onDelete: (messageId: string) => void;
  onArchive: (messageId: string) => void;
  onStar: (messageId: string) => void;
  onPrevious: () => void;
  onNext: () => void;
  hasPrevious: boolean;
  hasNext: boolean;
}

export function MessageView({
  message,
  onClose,
  onReply,
  onReplyAll,
  onForward,
  onDelete,
  onArchive,
  onStar,
  onPrevious,
  onNext,
  hasPrevious,
  hasNext,
}: MessageViewProps) {
  if (!message) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-gray-900">
        <Mail className="h-16 w-16 mb-4 opacity-50" />
        <p className="text-xl font-medium">Select a message</p>
        <p className="text-sm">Choose a message from the list to view its contents</p>
      </div>
    );
  }

  const formatDate = (timestamp: string) => {
    const date = new Date(timestamp);
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(word => word.charAt(0))
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  // Helper to render structured General Audit Notification
  const renderAuditNotification = (metadata: any) => {
    if (!metadata?.header) return null;
    const { header, body, footer } = metadata;
    
    return (
      <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4 mb-4">
        <div className="flex items-center gap-2 mb-3">
          <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
          <h3 className="text-lg font-semibold text-blue-900 dark:text-blue-100">
            General Audit Notification
          </h3>
        </div>
        
        {/* Header Info */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4 text-sm">
          {header?.program && (
            <div className="flex items-center gap-2">
              <span className="font-medium text-gray-700 dark:text-gray-300">Program:</span>
              <span className="text-gray-900 dark:text-white">{header.program}</span>
            </div>
          )}
          {header?.auditNo && (
            <div className="flex items-center gap-2">
              <span className="font-medium text-gray-700 dark:text-gray-300">Audit No:</span>
              <span className="text-gray-900 dark:text-white">{header.auditNo}</span>
            </div>
          )}
          {header?.dates && (
            <div className="flex items-center gap-2 md:col-span-2">
              <span className="font-medium text-gray-700 dark:text-gray-300">Dates:</span>
              <span className="text-gray-900 dark:text-white">{header.dates}</span>
            </div>
          )}
        </div>

        {/* Body */}
        <div className="text-gray-800 dark:text-gray-200 whitespace-pre-line text-sm leading-relaxed mb-4">
          {body}
        </div>

        {/* Footer */}
        {footer && (
          <div className="pt-3 border-t border-blue-200 dark:border-blue-800 text-xs text-gray-600 dark:text-gray-400 whitespace-pre-line">
            {footer}
          </div>
        )}
      </div>
    );
  };

  // Helper to render message body with Next.js <Link> for markdown links
  function renderMessageBodyWithLinks(body: string) {
    const regex = /\[([^\]]+)\]\(([^)]+)\)/g;
    const parts: React.ReactNode[] = [];
    let lastIndex = 0;
    let match;
    while ((match = regex.exec(body)) !== null) {
      if (match.index > lastIndex) {
        parts.push(body.slice(lastIndex, match.index));
      }
      parts.push(
        <Link
          key={match[2] + match.index}
          href={match[2]}
          className="text-blue-600 underline hover:text-blue-800"
        >
          {match[1]}
        </Link>
      );
      lastIndex = regex.lastIndex;
    }
    if (lastIndex < body.length) {
      parts.push(body.slice(lastIndex));
    }
    return parts;
  }

  return (
    <div className="flex flex-col h-full bg-white dark:bg-gray-900">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="md:hidden"
          >
            <ChevronLeft className="h-5 w-5" />
          </Button>
          
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={onPrevious}
              disabled={!hasPrevious}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={onNext}
              disabled={!hasNext}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onStar(message.id)}
            className={cn(
              message.starred && "text-yellow-400 fill-current"
            )}
          >
            <Star className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onArchive(message.id)}
          >
            <Archive className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onDelete(message.id)}
            className="text-red-600 dark:text-red-400"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="sm">
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Message Content */}
      <div className="flex-1 overflow-y-auto">
        <div className="p-6">
          {/* Subject */}
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
              {message.subject}
            </h1>
            <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
              <Clock className="h-4 w-4" />
              {formatDate(message.timestamp)}
            </div>
          </div>

          {/* Audit Link Button */}
          {message.metadata?.link && (
            <div className="mb-4">
              <Link href={message.metadata.link} legacyBehavior>
                <a className="inline-block px-4 py-2 bg-primary text-white rounded hover:bg-primary/90 transition">
                  View Audit
                </a>
              </Link>
            </div>
          )}

          {/* Sender Info */}
          <div className="flex items-start gap-4 mb-6 p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
            <div className="flex-shrink-0">
              <div className="w-12 h-12 rounded-full bg-blue-100 dark:bg-blue-900 flex items-center justify-center text-blue-600 dark:text-blue-300 font-medium">
                {getInitials(message.from)}
              </div>
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <span className="font-medium text-gray-900 dark:text-white">
                  {message.from}
                </span>
                {message.unread && (
                  <Badge variant="secondary" className="text-xs">
                    New
                  </Badge>
                )}
              </div>
              <div className="text-sm text-gray-500 dark:text-gray-400">
                To: {message.to}
              </div>
            </div>
          </div>

          {/* Attachments */}
          {message.hasAttachments && (
            <div className="mb-6 p-4 border border-gray-200 dark:border-gray-700 rounded-lg">
              <div className="flex items-center gap-2 mb-3">
                <Paperclip className="h-4 w-4 text-gray-400" />
                <span className="font-medium text-gray-900 dark:text-white">Attachments</span>
              </div>
              <div className="flex items-center gap-2 p-2 bg-gray-50 dark:bg-gray-800 rounded">
                <Paperclip className="h-4 w-4 text-gray-400" />
                <span className="text-sm text-gray-600 dark:text-gray-400">document.pdf</span>
                <Button size="sm" variant="ghost" className="ml-auto">
                  <Download className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}

          {/* Message Body */}
          <div className="prose prose-gray dark:prose-invert max-w-none">
            {message.metadata?.header ? (
              renderAuditNotification(message.metadata)
            ) : (
              <div className="whitespace-pre-wrap text-gray-800 dark:text-gray-200 leading-relaxed">
                {renderMessageBodyWithLinks(message.body)}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Action Bar */}
      <div className="p-4 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800">
        <div className="flex items-center gap-2">
          <Button
            onClick={() => onReply(message.id)}
            className="flex items-center gap-2"
          >
            <Reply className="h-4 w-4" />
            Reply
          </Button>
          <Button
            variant="outline"
            onClick={() => onReplyAll(message.id)}
            className="flex items-center gap-2"
          >
            <ReplyAll className="h-4 w-4" />
            Reply All
          </Button>
          <Button
            variant="outline"
            onClick={() => onForward(message.id)}
            className="flex items-center gap-2"
          >
            <Forward className="h-4 w-4" />
            Forward
          </Button>
        </div>
      </div>
    </div>
  );
} 
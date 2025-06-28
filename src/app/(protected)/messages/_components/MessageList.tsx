"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { 
  Inbox, 
  Send, 
  Trash2, 
  Star, 
  Archive, 
  MoreHorizontal, 
  Search,
  Filter,
  RefreshCw,
  ChevronDown,
  Mail,
  Clock,
  User,
  Paperclip
} from "lucide-react";
import { cn } from "@/lib/utils";

export interface Message {
  id: string;
  folder: string;
  from: string;
  to: string;
  subject: string;
  preview: string;
  body: string;
  timestamp: string;
  unread: boolean;
  starred?: boolean;
  hasAttachments?: boolean;
  metadata?: any;
  senderName?: string;
  recipientName?: string;
}

interface MessageListProps {
  messages: Message[];
  selectedMessageId: string | null;
  onMessageSelect: (messageId: string) => void;
  onMessageStar: (messageId: string) => void;
  onMessageArchive: (messageId: string) => void;
  onMessageDelete: (messageId: string) => void;
  selectedIds: string[];
  onToggleSelect: (messageId: string) => void;
  onSelectAll: () => void;
  onClearSelection: () => void;
  onBulkDelete: () => void;
  onBulkArchive: () => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  currentFolder: string;
  onFolderChange: (folder: string) => void;
}

const FOLDERS = [
  { key: "inbox", label: "Inbox", icon: Inbox, count: 0 },
  { key: "sent", label: "Sent", icon: Send, count: 0 },
  { key: "starred", label: "Starred", icon: Star, count: 0 },
  { key: "archive", label: "Archive", icon: Archive, count: 0 },
  { key: "trash", label: "Trash", icon: Trash2, count: 0 },
];

export function MessageList({
  messages,
  selectedMessageId,
  onMessageSelect,
  onMessageStar,
  onMessageArchive,
  onMessageDelete,
  selectedIds,
  onToggleSelect,
  onSelectAll,
  onClearSelection,
  onBulkDelete,
  onBulkArchive,
  searchQuery,
  onSearchChange,
  currentFolder,
  onFolderChange,
}: MessageListProps) {
  const [showMoreOptions, setShowMoreOptions] = useState<string | null>(null);

  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffInHours = (now.getTime() - date.getTime()) / (1000 * 60 * 60);
    
    if (diffInHours < 24) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } else if (diffInHours < 48) {
      return 'Yesterday';
    } else {
      return date.toLocaleDateString();
    }
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(word => word.charAt(0))
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const hasSelection = selectedIds.length > 0;
  const allSelected = selectedIds.length === messages.length && messages.length > 0;

  return (
    <div className="flex flex-col h-full bg-white dark:bg-gray-900">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center gap-3">
          <h1 className="text-xl font-semibold text-gray-900 dark:text-white">Messages</h1>
          <Badge variant="secondary" className="text-xs">
            {messages.length}
          </Badge>
        </div>
        <div className="flex items-center gap-2">
          <Button size="sm" variant="ghost" className="h-8 w-8 p-0">
            <RefreshCw className="h-4 w-4" />
          </Button>
          <Button size="sm" variant="ghost" className="h-8 w-8 p-0">
            <Filter className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Search Bar */}
      <div className="p-4 border-b border-gray-200 dark:border-gray-700">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            placeholder="Search messages..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="pl-10 bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700"
          />
        </div>
      </div>

      {/* Folder Navigation */}
      <div className="flex border-b border-gray-200 dark:border-gray-700">
        {FOLDERS.map((folder) => (
          <button
            key={folder.key}
            onClick={() => onFolderChange(folder.key)}
            className={cn(
              "flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors",
              currentFolder === folder.key
                ? "border-blue-500 text-blue-600 dark:text-blue-400"
                : "border-transparent text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
            )}
          >
            <folder.icon className="h-4 w-4" />
            {folder.label}
            {folder.count > 0 && (
              <Badge variant="secondary" className="text-xs">
                {folder.count}
              </Badge>
            )}
          </button>
        ))}
      </div>

      {/* Bulk Actions */}
      {hasSelection && (
        <div className="flex items-center justify-between p-3 bg-blue-50 dark:bg-blue-900/20 border-b border-blue-200 dark:border-blue-800">
          <div className="flex items-center gap-3">
            <span className="text-sm text-blue-700 dark:text-blue-300">
              {selectedIds.length} selected
            </span>
            <Button size="sm" variant="ghost" onClick={onClearSelection}>
              Clear
            </Button>
          </div>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="ghost" onClick={onBulkArchive}>
              <Archive className="h-4 w-4 mr-1" />
              Archive
            </Button>
            <Button size="sm" variant="ghost" onClick={onBulkDelete}>
              <Trash2 className="h-4 w-4 mr-1" />
              Delete
            </Button>
          </div>
        </div>
      )}

      {/* Message List */}
      <div className="flex-1 overflow-y-auto">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-gray-500 dark:text-gray-400">
            <Mail className="h-12 w-12 mb-4 opacity-50" />
            <p className="text-lg font-medium">No messages</p>
            <p className="text-sm">Messages will appear here</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-200 dark:divide-gray-700">
            {messages.map((message) => (
              <div
                key={message.id}
                className={cn(
                  "group relative flex items-start gap-3 p-4 cursor-pointer transition-colors hover:bg-gray-50 dark:hover:bg-gray-800",
                  selectedMessageId === message.id && "bg-blue-50 dark:bg-blue-900/20",
                  message.unread && "bg-gray-50 dark:bg-gray-800"
                )}
                onClick={() => onMessageSelect(message.id)}
              >
                {/* Checkbox */}
                <input
                  type="checkbox"
                  checked={selectedIds.includes(message.id)}
                  onChange={(e) => {
                    e.stopPropagation();
                    onToggleSelect(message.id);
                  }}
                  className="mt-1 h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                />

                {/* Star Button */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onMessageStar(message.id);
                  }}
                  className={cn(
                    "mt-1 h-4 w-4 transition-colors",
                    message.starred
                      ? "text-yellow-400 fill-current"
                      : "text-gray-400 hover:text-yellow-400"
                  )}
                >
                  <Star className="h-4 w-4" />
                </button>

                {/* Avatar */}
                <div className="flex-shrink-0 mt-1">
                  <div className={cn(
                    "w-8 h-8 rounded-full flex items-center justify-center text-xs font-medium",
                    message.unread
                      ? "bg-blue-100 text-blue-600 dark:bg-blue-900 dark:text-blue-300"
                      : "bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300"
                  )}>
                    {getInitials(message.from)}
                  </div>
                </div>

                {/* Message Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className={cn(
                          "text-sm font-medium truncate",
                          message.unread
                            ? "text-gray-900 dark:text-white"
                            : "text-gray-700 dark:text-gray-300"
                        )}>
                          {message.from}
                        </span>
                        {message.hasAttachments && (
                          <Paperclip className="h-3 w-3 text-gray-400" />
                        )}
                      </div>
                      <div className={cn(
                        "text-sm truncate mb-1",
                        message.unread
                          ? "text-gray-900 dark:text-white font-medium"
                          : "text-gray-600 dark:text-gray-400"
                      )}>
                        {message.subject}
                      </div>
                      <div className="text-sm text-gray-500 dark:text-gray-500 truncate">
                        {message.preview}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-gray-400 whitespace-nowrap">
                        {formatTime(message.timestamp)}
                      </span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setShowMoreOptions(showMoreOptions === message.id ? null : message.id);
                        }}
                        className="opacity-0 group-hover:opacity-100 transition-opacity p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded"
                      >
                        <MoreHorizontal className="h-4 w-4 text-gray-400" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* More Options Dropdown */}
                {showMoreOptions === message.id && (
                  <div className="absolute right-2 top-12 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg z-10 min-w-[120px]">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onMessageArchive(message.id);
                        setShowMoreOptions(null);
                      }}
                      className="w-full px-3 py-2 text-left text-sm hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center gap-2"
                    >
                      <Archive className="h-4 w-4" />
                      Archive
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onMessageDelete(message.id);
                        setShowMoreOptions(null);
                      }}
                      className="w-full px-3 py-2 text-left text-sm hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center gap-2 text-red-600 dark:text-red-400"
                    >
                      <Trash2 className="h-4 w-4" />
                      Delete
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Select All Checkbox */}
      {messages.length > 0 && (
        <div className="p-3 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800">
          <label className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
            <input
              type="checkbox"
              checked={allSelected}
              onChange={(e) => e.target.checked ? onSelectAll() : onClearSelection()}
              className="h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
            />
            Select all
          </label>
        </div>
      )}
    </div>
  );
} 
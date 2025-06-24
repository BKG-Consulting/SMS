"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Plus, Inbox, Send, Trash2, X, Mail, Menu } from "lucide-react";
import { cn } from "@/lib/utils";

const FOLDERS = [
  { key: "inbox", label: "Inbox", icon: Inbox },
  { key: "sent", label: "Sent", icon: Send },
  { key: "trash", label: "Trash", icon: Trash2 },
  // { key: "starred", label: "Starred", icon: Star },
];

// Add a type for Message that allows for optional metadata
interface Message {
  id: string;
  folder: string;
  from: string;
  to: string;
  subject: string;
  preview: string;
  body: string;
  timestamp: string;
  unread: boolean;
  metadata?: any;
}

const PLACEHOLDER_MESSAGES: Message[] = [
  {
    id: "1",
    folder: "inbox",
    from: "System Admin",
    to: "You",
    subject: "Welcome to the Messaging Center",
    preview: "This is a sample message. Click to view details.",
    body: "Welcome to your new messaging center! Here you can view, send, and manage your messages.",
    timestamp: "2024-07-01T10:00:00Z",
    unread: true,
  },
  {
    id: "2",
    folder: "inbox",
    from: "Management Representative",
    to: "You",
    subject: "General Audit Notification",
    preview: "This is to notify you that the above mentioned audit shall be undertaken...",
    body: "GENERAL AUDIT NOTIFICATION\nAUDIT PROGRAMME : Test Program\nAUDIT NO : 1st Internal Audit\nAUDIT DATE(S) : 9th Jul 2025 to 30th Dec 2025\nRE: GENERAL AUDIT NOTIFICATION\n\nThis is to notify you that the above mentioned audit shall be undertaken on the mentioned dates and as per the audit programme.\n\nThe audit plan indicating the scope, objectives, criteria and the audit team shall be circulated by the audit team leader.\n\nKindly prepare accordingly.\n\nYours Faithfully\nManagement Representative",
    timestamp: "2024-07-01T09:00:00Z",
    unread: false,
    metadata: {
      header: {
        program: "Test Program",
        auditNo: "1st Internal Audit",
        dates: "9th Jul 2025 to 30th Dec 2025",
      },
      body: "This is to notify you that the above mentioned audit shall be undertaken on the mentioned dates and as per the audit programme.\n\nThe audit plan indicating the scope, objectives, criteria and the audit team shall be circulated by the audit team leader.\n\nKindly prepare accordingly.",
      footer: "Yours Faithfully\nManagement Representative",
    },
  },
  {
    id: "3",
    folder: "sent",
    from: "You",
    to: "System Admin",
    subject: "Test Message",
    preview: "This is a test message you sent.",
    body: "This is a test message you sent to the System Admin.",
    timestamp: "2024-06-30T15:30:00Z",
    unread: false,
  },
  {
    id: "4",
    folder: "trash",
    from: "System Admin",
    to: "You",
    subject: "Trashed Message",
    preview: "This message was deleted.",
    body: "This is a message you deleted.",
    timestamp: "2024-06-29T12:00:00Z",
    unread: false,
  },
];

function formatTime(ts: string) {
  const d = new Date(ts);
  return d.toLocaleString();
}

// Helper to render structured General Audit Notification
function GeneralAuditNotificationView({ metadata }: { metadata: any }) {
  if (!metadata) return null;
  const { header, body, footer } = metadata;
  return (
    <div className="flex flex-col gap-4">
      {/* Header */}
      <div className="border-b pb-2 mb-2">
        <div className="text-lg font-bold text-primary">General Audit Notification</div>
        {header?.program && (
          <div className="text-base font-semibold mt-1">Programme: <span className="font-normal">{header.program}</span></div>
        )}
        {header?.auditNo && (
          <div className="text-base font-semibold">Audit No: <span className="font-normal">{header.auditNo}</span></div>
        )}
        {header?.dates && (
          <div className="text-base font-semibold">Dates: <span className="font-normal">{header.dates}</span></div>
        )}
      </div>
      {/* Body */}
      <div className="text-gray-800 dark:text-gray-100 whitespace-pre-line text-sm leading-relaxed">
        {body}
      </div>
      {/* Footer */}
      {footer && (
        <div className="mt-4 pt-2 border-t text-xs text-gray-500 dark:text-gray-400 whitespace-pre-line">{footer}</div>
      )}
    </div>
  );
}

export default function MessagesPage() {
  const [selectedFolder, setSelectedFolder] = useState("inbox");
  const [selectedMessageId, setSelectedMessageId] = useState<string | null>(null);
  const [showCompose, setShowCompose] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [showFoldersMobile, setShowFoldersMobile] = useState(false);
  const [search, setSearch] = useState("");

  const messages = PLACEHOLDER_MESSAGES.filter(
    (m) => m.folder === selectedFolder && (m.subject.toLowerCase().includes(search.toLowerCase()) || m.from.toLowerCase().includes(search.toLowerCase()) || m.preview.toLowerCase().includes(search.toLowerCase()))
  );
  const selectedMessage = PLACEHOLDER_MESSAGES.find((m) => m.id === selectedMessageId) || null;

  // Bulk select logic
  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]);
  };
  const selectAll = () => setSelectedIds(messages.map((m) => m.id));
  const clearAll = () => setSelectedIds([]);

  // Responsive: show folders as dropdown on mobile
  const isMobile = typeof window !== "undefined" && window.innerWidth < 768;

  return (
    <div className="relative min-h-[80vh] max-w-5xl mx-auto bg-white dark:bg-dark-2 rounded-xl shadow-lg mt-8 flex flex-col">
      {/* Top Bar */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 dark:border-dark-4 bg-white dark:bg-dark-2 sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <Mail className="h-6 w-6 text-primary" />
          <h1 className="text-2xl font-bold">Messages</h1>
        </div>
        <div className="flex-1 flex justify-center">
          <Input
            className="max-w-xs rounded-full bg-gray-50 dark:bg-dark-3 border-none focus:ring-2 focus:ring-primary"
            placeholder="Search messages..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <Button className="flex items-center gap-2" onClick={() => setShowCompose(true)}>
          <Plus className="h-4 w-4" /> Compose
        </Button>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Folders - Slim vertical menu */}
        <nav
          className={cn(
            "hidden md:flex flex-col items-center gap-2 py-6 px-2 bg-transparent border-r border-gray-100 dark:border-dark-4",
            "w-16 shrink-0"
          )}
        >
          {FOLDERS.map((f) => (
            <button
              key={f.key}
              className={cn(
                "flex flex-col items-center gap-1 p-2 rounded-lg transition",
                selectedFolder === f.key
                  ? "bg-primary text-white shadow"
                  : "text-gray-500 hover:bg-gray-100 dark:hover:bg-dark-3"
              )}
              onClick={() => {
                setSelectedFolder(f.key);
                setSelectedMessageId(null);
                setSelectedIds([]);
              }}
              title={f.label}
            >
              <f.icon className="h-6 w-6" />
              <span className="text-xs font-medium">{f.label}</span>
            </button>
          ))}
        </nav>

        {/* Folders - Mobile dropdown */}
        <div className="md:hidden flex items-center gap-2 px-4 py-2 border-b border-gray-100 dark:border-dark-4 bg-white dark:bg-dark-2">
          <Button size="icon" variant="ghost" onClick={() => setShowFoldersMobile((v) => !v)}>
            <Menu className="h-5 w-5" />
          </Button>
          <span className="font-semibold text-gray-700 dark:text-gray-200">{FOLDERS.find(f => f.key === selectedFolder)?.label}</span>
          {showFoldersMobile && (
            <div className="absolute left-4 top-14 bg-white dark:bg-dark-2 rounded-lg shadow-lg z-20 flex flex-col w-40">
              {FOLDERS.map((f) => (
                <button
                  key={f.key}
                  className={cn(
                    "flex items-center gap-2 px-4 py-2 rounded-lg transition",
                    selectedFolder === f.key
                      ? "bg-primary text-white shadow"
                      : "text-gray-500 hover:bg-gray-100 dark:hover:bg-dark-3"
                  )}
                  onClick={() => {
                    setSelectedFolder(f.key);
                    setSelectedMessageId(null);
                    setSelectedIds([]);
                    setShowFoldersMobile(false);
                  }}
                >
                  <f.icon className="h-5 w-5" />
                  <span>{f.label}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Message List */}
        <section className="flex-1 overflow-y-auto px-0 md:px-6 py-4">
          <div className="flex items-center justify-between mb-2 px-2">
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={selectedIds.length === messages.length && messages.length > 0}
                onChange={e => e.target.checked ? selectAll() : clearAll()}
              />
              <span className="text-sm text-gray-700 dark:text-gray-200">{selectedIds.length > 0 ? `${selectedIds.length} selected` : ""}</span>
            </div>
            <div className="flex gap-2">
              <Button size="icon" variant="ghost" className="p-1" title="Delete" disabled={selectedIds.length === 0}>
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </div>
          <ul className="space-y-2">
            {messages.length === 0 ? (
              <li className="py-8 text-center text-gray-400">No messages</li>
            ) : (
              messages.map((m) => (
                <li
                  key={m.id}
                  className={cn(
                    "flex items-center gap-2 px-4 py-3 cursor-pointer rounded-lg transition shadow-sm bg-white dark:bg-dark-3 hover:bg-blue-50 dark:hover:bg-dark-4 border border-transparent hover:border-primary",
                    m.unread && "font-semibold bg-blue-50 dark:bg-dark-4",
                    selectedMessageId === m.id && "border-primary bg-blue-100 dark:bg-dark-5"
                  )}
                  onClick={() => setSelectedMessageId(m.id)}
                >
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(m.id)}
                    onChange={e => { e.stopPropagation(); toggleSelect(m.id); }}
                    className="mr-2"
                  />
                  <Mail className="h-5 w-5 text-gray-400" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="truncate text-sm text-gray-900 dark:text-white">{m.subject}</span>
                      <span className="text-xs text-gray-500 ml-2">{formatTime(m.timestamp)}</span>
                    </div>
                    <div className="truncate text-xs text-gray-500 dark:text-gray-300">{m.preview}</div>
                  </div>
                </li>
              ))
            )}
          </ul>
        </section>

        {/* Message View Panel (desktop) */}
        <aside className={cn(
          "hidden md:flex flex-col w-[420px] border-l border-gray-100 dark:border-dark-4 bg-white dark:bg-dark-2 p-6 transition-all duration-200",
          selectedMessage ? "" : "opacity-0 pointer-events-none"
        )}>
          {selectedMessage ? (
            <>
              <button className="absolute top-3 right-3" onClick={() => setSelectedMessageId(null)}>
                <X className="h-5 w-5 text-gray-400" />
              </button>
              <h2 className="text-xl font-bold mb-2 flex items-center gap-2">
                <Mail className="h-5 w-5 text-primary" /> {selectedMessage.subject}
              </h2>
              <div className="flex items-center gap-2 mb-4 text-xs text-gray-500">
                <span>From: {selectedMessage.from}</span>
                <span>To: {selectedMessage.to}</span>
                <span>{formatTime(selectedMessage.timestamp)}</span>
              </div>
              <div className="flex-1 overflow-y-auto">
                {/* Render structured General Audit Notification if present */}
                {selectedMessage.metadata?.header ? (
                  <GeneralAuditNotificationView metadata={selectedMessage.metadata} />
                ) : (
                  <pre className="whitespace-pre-wrap text-sm text-gray-800 dark:text-gray-100">{selectedMessage.body}</pre>
                )}
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-gray-400">
              <Mail className="h-12 w-12 mb-4" />
              <span className="text-lg">Select a message to view</span>
            </div>
          )}
        </aside>

        {/* Message Drawer (mobile overlay) */}
        {selectedMessage && (
          <div className="fixed inset-0 z-40 bg-black/30 flex md:hidden" onClick={() => setSelectedMessageId(null)}>
            <div
              className="bg-white dark:bg-dark-2 shadow-2xl w-full h-full p-6 relative flex flex-col"
              onClick={e => e.stopPropagation()}
            >
              <button className="absolute top-3 right-3" onClick={() => setSelectedMessageId(null)}>
                <X className="h-5 w-5 text-gray-400" />
              </button>
              <h2 className="text-xl font-bold mb-2 flex items-center gap-2">
                <Mail className="h-5 w-5 text-primary" /> {selectedMessage.subject}
              </h2>
              <div className="flex items-center gap-2 mb-4 text-xs text-gray-500">
                <span>From: {selectedMessage.from}</span>
                <span>To: {selectedMessage.to}</span>
                <span>{formatTime(selectedMessage.timestamp)}</span>
              </div>
              <div className="flex-1 overflow-y-auto">
                {/* Render structured General Audit Notification if present */}
                {selectedMessage.metadata?.header ? (
                  <GeneralAuditNotificationView metadata={selectedMessage.metadata} />
                ) : (
                  <pre className="whitespace-pre-wrap text-sm text-gray-800 dark:text-gray-100">{selectedMessage.body}</pre>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Compose Modal */}
      {showCompose && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white dark:bg-dark-2 rounded-xl shadow-2xl w-full max-w-lg p-6 relative">
            <button className="absolute top-3 right-3" onClick={() => setShowCompose(false)}>
              <X className="h-5 w-5 text-gray-400" />
            </button>
            <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
              <Plus className="h-5 w-5" /> Compose Message
            </h2>
            <form className="flex flex-col gap-4">
              <Input placeholder="To" disabled />
              <Input placeholder="Subject" disabled />
              <Textarea placeholder="Message" rows={6} disabled />
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setShowCompose(false)} type="button">Cancel</Button>
                <Button disabled>Send</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
} 
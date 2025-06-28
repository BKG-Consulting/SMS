"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MessageIcon } from "./icons";
import { Dropdown, DropdownContent, DropdownTrigger } from "@/components/ui/dropdown";
import { useAuthStore } from '@/store/authStore';
import { io, Socket } from "socket.io-client";

interface Message {
  id: string;
  subject: string;
  from: string;
  timestamp: string;
  unread: boolean;
}

export function MessageDropdown() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const accessToken = useAuthStore((s) => s.accessToken);
  const user = useAuthStore((s) => s.user);
  const socketRef = useRef<Socket | null>(null);
  const router = useRouter();
  const messageServiceUrl = process.env.NEXT_PUBLIC_API_URL || 'https://auth-mfby.onrender.com';

  // Compute unread count
  const unreadCount = messages.filter((m) => m.unread).length;
  const hasUnread = unreadCount > 0;

  // Setup WebSocket connection for messages
  useEffect(() => {
    if (!user?.tenantId || !accessToken || !user?.id) return;
    if (socketRef.current) {
      socketRef.current.disconnect();
    }
    const socket = io(messageServiceUrl, {
      query: {
        tenantId: user.tenantId,
        userId: user.id,
      },
      transports: ["websocket"],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
      auth: { token: accessToken },
    });
    socketRef.current = socket;
    socket.on("connect", () => {
      socket.emit("join", { tenantId: user.tenantId, userId: user.id });
    });
    
    // Listen for new messages
    socket.on("messageCreated", (message: any) => {
      // Only add if for this user
      if (message.recipientId === user.id) {
        setMessages((prev) => {
          if (prev.some((m) => m.id === message.id)) return prev;
          // Minimal message object
          const minimal = {
            id: message.id || `message-${Date.now()}-${Math.random()}`,
            subject: message.subject,
            from: message.senderName || "System",
            timestamp: message.createdAt || new Date().toISOString(),
            unread: true,
          };
          return [minimal, ...prev].slice(0, 5);
        });
      }
    });

    // Listen for message updates (read, starred, etc.)
    socket.on("messageUpdated", (updatedMessage: any) => {
      setMessages((prev) => prev.map(msg => 
        msg.id === updatedMessage.id 
          ? { ...msg, ...updatedMessage }
          : msg
      ));
    });

    // Listen for message deletions
    socket.on("messageDeleted", (messageId: string) => {
      setMessages((prev) => prev.filter(msg => msg.id !== messageId));
    });

    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
  }, [user?.tenantId, user?.id, accessToken, messageServiceUrl]);

  // Fetch initial messages
  useEffect(() => {
    if (!accessToken || !user?.id) return;
    setLoading(true);
    setError(null);
    fetch(`${messageServiceUrl}/api/messages?folder=inbox&limit=5`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    })
      .then((res) => {
        if (!res.ok) throw new Error('Failed to fetch messages');
        return res.json();
      })
      .then((data) => {
        const msgs = (data.messages || data).map((m: any, index: number) => ({
          id: m.id || `message-${Date.now()}-${index}-${Math.random()}`,
          subject: m.subject,
          from: m.senderName || "System",
          timestamp: m.createdAt || new Date().toISOString(),
          unread: !m.isRead, // Fix: use isRead field properly
        }));
        setMessages(msgs.slice(0, 5));
      })
      .catch(() => {
        setError('Could not load messages. Please try again later.');
        setMessages([]);
      })
      .finally(() => setLoading(false));
  }, [accessToken, user?.id, messageServiceUrl]);

  return (
    <Dropdown isOpen={isOpen} setIsOpen={setIsOpen}>
      <DropdownTrigger
        className="relative grid size-11 place-items-center rounded-full border border-gray-200 bg-white/80 shadow-sm text-dark transition-colors outline-none hover:bg-blue-50 hover:text-primary focus-visible:ring-2 focus-visible:ring-primary focus-visible:border-primary dark:border-dark-4 dark:bg-dark-3 dark:text-white dark:hover:bg-blue-900/20 dark:focus-visible:ring-primary"
        aria-label="View Messages"
      >
        <span className="relative">
          <MessageIcon />
          {hasUnread && (
            <span className="absolute -right-1 -top-1 z-10 flex h-4 w-4 items-center justify-center rounded-full bg-blue-600 text-white text-xs font-bold ring-2 ring-white dark:ring-dark-3 shadow">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </span>
        <span className="sr-only">View Messages</span>
      </DropdownTrigger>
      <DropdownContent className="w-80 max-w-xs p-0 rounded-xl shadow-lg bg-white dark:bg-dark-2 border border-gray-100 dark:border-dark-4">
        <div className="flex items-center gap-2 p-4 border-b bg-gray-50 dark:bg-dark-3 dark:border-dark-4 rounded-t-xl">
          <MessageIcon className="text-blue-600" width={22} height={22} />
          <span className="font-bold text-lg text-gray-900 dark:text-white">Messages</span>
        </div>
        <div className="max-h-80 overflow-y-auto">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-10 text-gray-400">
              <svg className="animate-spin h-6 w-6 mb-2 text-blue-500" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"></path></svg>
              <span className="text-sm font-medium">Loading messages...</span>
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center py-10 text-red-500">
              <svg className="h-8 w-8 mb-2 text-red-400" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.5" /><path d="M12 8v4m0 4h.01" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
              <span className="text-sm font-medium">{error}</span>
            </div>
          ) : messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-gray-400">
              <svg className="h-8 w-8 mb-2" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24"><rect x="3" y="6" width="18" height="12" rx="2" stroke="currentColor" strokeWidth="1.5" /><path d="M5 8l7 6 7-6" stroke="currentColor" strokeWidth="1.5" fill="none" /></svg>
              <span className="text-sm font-medium">No messages</span>
            </div>
          ) : (
            <ul className="divide-y divide-gray-100 dark:divide-dark-4">
              {messages.map((msg, index) => (
                <li
                  key={msg.id || `message-${index}-${Date.now()}`}
                  className={`group flex items-start gap-3 px-4 py-3 cursor-pointer transition bg-white dark:bg-dark-2 hover:bg-blue-50 dark:hover:bg-dark-4 rounded-none ${msg.unread ? 'relative bg-blue-50/60 dark:bg-blue-900/20' : ''}`}
                  onClick={() => {
                    setIsOpen(false);
                    router.push('/messages');
                  }}
                  title={msg.subject}
                >
                  <div className="flex-shrink-0 mt-1">
                    <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold text-base">
                      {msg.from ? msg.from.charAt(0).toUpperCase() : 'S'}
                    </div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className={`truncate text-sm ${msg.unread ? 'font-semibold text-gray-900 dark:text-white' : 'text-gray-700 dark:text-gray-200'}`}>{msg.subject}</span>
                      <span className="text-xs text-gray-400 ml-2 whitespace-nowrap">{new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-xs text-gray-500 dark:text-gray-400 truncate max-w-[100px]">From: {msg.from}</span>
                      {msg.unread && <span className="ml-1 w-2 h-2 rounded-full bg-blue-500 inline-block" title="Unread"></span>}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="border-t dark:border-dark-4 p-3 text-center bg-gray-50 dark:bg-dark-3 rounded-b-xl">
          <button
            className="inline-block px-4 py-2 rounded-md bg-blue-600 text-white text-sm font-semibold shadow hover:bg-blue-700 transition"
            onClick={() => {
              setIsOpen(false);
              router.push('/messages');
            }}
          >
            View all messages
          </button>
        </div>
      </DropdownContent>
    </Dropdown>
  );
} 
import { useState, useEffect, useRef } from 'react';
import { useAuthStore } from '@/store/authStore';
import { io, Socket } from "socket.io-client";
import { Message } from './MessageList';

export function useMessageState() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [lastSocketError, setLastSocketError] = useState<string | null>(null);
  
  const accessToken = useAuthStore((s) => s.accessToken);
  const user = useAuthStore((s) => s.user);
  const socketRef = useRef<Socket | null>(null);
  const messageServiceUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

  // Setup WebSocket connection
  useEffect(() => {
    if (!user?.tenantId || !accessToken || !user?.id) return;
    
    if (socketRef.current) {
      socketRef.current.disconnect();
    }

    setIsConnecting(true);
    setLastSocketError(null);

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
      console.log("Socket connected to messages");
      setIsConnected(true);
      setIsConnecting(false);
      setLastSocketError(null);
      socket.emit("join", { tenantId: user.tenantId, userId: user.id });
    });

    socket.on("disconnect", () => {
      console.log("Socket disconnected from messages");
      setIsConnected(false);
      setIsConnecting(false);
    });

    socket.on("connect_error", (error) => {
      console.error("Socket connection error:", error);
      setIsConnecting(false);
      setIsConnected(false);
      setLastSocketError(error.message);
    });

    socket.on("messageCreated", (newMessage: any) => {
      console.log("New message received:", newMessage);
      
      if (newMessage.recipientId === user.id && !messages.some(m => m.id === newMessage.id)) {
        const transformedMessage: Message = {
          id: newMessage.id,
          folder: "inbox",
          from: newMessage.senderName || "System",
          to: "You",
          subject: newMessage.subject || "No Subject",
          preview: newMessage.body?.substring(0, 100) + "..." || "",
          body: newMessage.body || "",
          timestamp: newMessage.createdAt || new Date().toISOString(),
          unread: true,
          starred: false,
          hasAttachments: newMessage.attachments?.length > 0,
          metadata: newMessage.metadata,
          senderName: newMessage.senderName,
          recipientName: "You",
        };

        setMessages(prev => [transformedMessage, ...prev]);
      }
    });

    socket.on("messageUpdated", (updatedMessage: any) => {
      console.log("Message updated:", updatedMessage);
      setMessages(prev => prev.map(msg => 
        msg.id === updatedMessage.id 
          ? { ...msg, ...updatedMessage }
          : msg
      ));
    });

    socket.on("messageDeleted", (messageId: string) => {
      console.log("Message deleted:", messageId);
      setMessages(prev => prev.filter(msg => msg.id !== messageId));
    });

    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
  }, [user?.tenantId, user?.id, accessToken, messageServiceUrl]);

  // Load messages from API
  const loadMessages = async (folder: string = 'inbox', limit: number = 50) => {
    if (!accessToken || !user?.id) return;
    
    setLoading(true);
    setError(null);
    
    try {
      const response = await fetch(`${messageServiceUrl}/api/messages?folder=${folder}&limit=${limit}`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch messages: ${response.statusText}`);
      }

      const data = await response.json();
      const apiMessages = data.messages.map((msg: any) => ({
        id: msg.id,
        folder: msg.recipientId ? 'inbox' : 'sent',
        from: msg.senderName || 'System',
        to: msg.recipientName || 'You',
        subject: msg.subject || 'No Subject',
        preview: msg.body?.substring(0, 100) + '...' || '',
        body: msg.body || '',
        timestamp: msg.createdAt,
        unread: !msg.isRead,
        starred: msg.starred || false,
        hasAttachments: msg.attachments?.length > 0,
        metadata: msg.metadata,
        senderName: msg.senderName,
        recipientName: msg.recipientName,
      }));
      
      setMessages(apiMessages);
    } catch (err) {
      console.error('Error loading messages:', err);
      setError('Failed to load messages. Please try again.');
      setMessages([]);
    } finally {
      setLoading(false);
    }
  };

  // Get unread count
  const unreadCount = messages.filter(m => m.unread).length;

  return {
    messages,
    setMessages,
    loading,
    error,
    isConnected,
    isConnecting,
    lastSocketError,
    loadMessages,
    unreadCount,
  };
} 
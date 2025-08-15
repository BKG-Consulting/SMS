import { useState, useEffect, useCallback } from 'react';
import { useAuthStore } from '@/store/authStore';
import { useSocket } from '@/context/SocketContext';
import { messageService } from '@/app/(protected)/messages/_components/messageService';
import { Message } from '@/components/Messages/types';

interface UseMessagesOptions {
  folder?: string;
  limit?: number;
  autoRefresh?: boolean;
  refreshInterval?: number;
}

export function useMessages(options: UseMessagesOptions = {}) {
  const {
    folder = 'inbox',
    limit = 20,
    autoRefresh = true,
    refreshInterval = 30000 // 30 seconds
  } = options;

  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);
  
  const accessToken = useAuthStore((s) => s.accessToken);
  const user = useAuthStore((s) => s.user);
  const socket = useSocket();

  // Fetch messages
  const fetchMessages = useCallback(async () => {
    if (!accessToken || !user?.id) return;
    
    setLoading(true);
    setError(null);
    
    try {
      const fetchedMessages = await messageService.listMessages(folder, limit);
      setMessages(fetchedMessages);
      
      // Update unread count
      const unread = fetchedMessages.filter(msg => msg.unread && !msg.isRead).length;
      setUnreadCount(unread);
    } catch (err) {
      console.error('Failed to fetch messages:', err);
      setError('Failed to load messages');
    } finally {
      setLoading(false);
    }
  }, [accessToken, user?.id, folder, limit]);

  // Mark message as read
  const markAsRead = useCallback(async (messageId: string) => {
    try {
      await messageService.markAsRead(messageId);
      
      // Update local state immediately
      setMessages(prev => prev.map(msg => 
        msg.id === messageId 
          ? { ...msg, unread: false, isRead: true }
          : msg
      ));
      
      // Update unread count
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (error) {
      console.error('Failed to mark message as read:', error);
    }
  }, []);

  // Mark message as unread
  const markAsUnread = useCallback(async (messageId: string) => {
    try {
      await messageService.markAsUnread(messageId);
      
      // Update local state immediately
      setMessages(prev => prev.map(msg => 
        msg.id === messageId 
          ? { ...msg, unread: true, isRead: false }
          : msg
      ));
      
      // Update unread count
      setUnreadCount(prev => prev + 1);
    } catch (error) {
      console.error('Failed to mark message as unread:', error);
    }
  }, []);

  // Star message
  const starMessage = useCallback(async (messageId: string) => {
    try {
      await messageService.starMessage(messageId);
      
      setMessages(prev => prev.map(msg => 
        msg.id === messageId 
          ? { ...msg, starred: !msg.starred }
          : msg
      ));
    } catch (error) {
      console.error('Failed to star message:', error);
    }
  }, []);

  // Archive message
  const archiveMessage = useCallback(async (messageId: string) => {
    try {
      await messageService.archiveMessage(messageId);
      
      setMessages(prev => prev.filter(msg => msg.id !== messageId));
      
      // Recalculate unread count
      setUnreadCount(prev => {
        const message = messages.find(m => m.id === messageId);
        return message && message.unread && !message.isRead ? Math.max(0, prev - 1) : prev;
      });
    } catch (error) {
      console.error('Failed to archive message:', error);
    }
  }, [messages]);

  // Delete message
  const deleteMessage = useCallback(async (messageId: string) => {
    try {
      await messageService.deleteMessage(messageId);
      
      setMessages(prev => prev.filter(msg => msg.id !== messageId));
      
      // Recalculate unread count
      setUnreadCount(prev => {
        const message = messages.find(m => m.id === messageId);
        return message && message.unread && !message.isRead ? Math.max(0, prev - 1) : prev;
      });
    } catch (error) {
      console.error('Failed to delete message:', error);
    }
  }, [messages]);

  // Send message
  const sendMessage = useCallback(async (composeMessage: any) => {
    try {
      const newMessage = await messageService.sendMessage(composeMessage);
      
      // Add to sent folder if we're viewing sent messages
      if (folder === 'sent') {
        setMessages(prev => [newMessage, ...prev]);
      }
      
      return newMessage;
    } catch (error) {
      console.error('Failed to send message:', error);
      throw error;
    }
  }, [folder]);

  // Setup WebSocket listeners
  useEffect(() => {
    if (!socket || !user?.id) return;

    const onConnect = () => {
      socket.emit("join", { tenantId: user.tenantId, userId: user.id });
    };

    const onMessageCreated = (newMessage: any) => {
      if (newMessage.recipientId === user.id && folder === 'inbox') {
        const transformedMessage: Message = {
          id: newMessage.id,
          folder: 'inbox',
          from: newMessage.senderName || 'System',
          to: 'You',
          subject: newMessage.subject || 'No Subject',
          preview: newMessage.body?.substring(0, 100) + '...' || '',
          body: newMessage.body || '',
          timestamp: newMessage.createdAt || new Date().toISOString(),
          unread: true,
          isRead: false,
          starred: false,
          hasAttachments: newMessage.attachments?.length > 0,
          metadata: newMessage.metadata,
          senderName: newMessage.senderName,
          recipientName: 'You',
          senderId: newMessage.senderId,
          recipientId: newMessage.recipientId,
          createdAt: newMessage.createdAt,
        };

        setMessages(prev => [transformedMessage, ...prev.slice(0, limit - 1)]);
        setUnreadCount(prev => prev + 1);
      }
    };

    const onMessageUpdated = (updatedMessage: any) => {
      setMessages(prev => prev.map(msg =>
        msg.id === updatedMessage.id
          ? { 
              ...msg, 
              unread: updatedMessage.unread !== undefined ? updatedMessage.unread : msg.unread,
              isRead: updatedMessage.isRead !== undefined ? updatedMessage.isRead : msg.isRead,
              starred: updatedMessage.starred !== undefined ? updatedMessage.starred : msg.starred,
            }
          : msg
      ));
      
      // Update unread count if needed
      if (updatedMessage.isRead !== undefined) {
        setUnreadCount(prev => {
          const message = messages.find(m => m.id === updatedMessage.id);
          if (!message) return prev;
          
          const wasUnread = message.unread && !message.isRead;
          const isNowUnread = !updatedMessage.isRead;
          
          if (wasUnread && !isNowUnread) return Math.max(0, prev - 1);
          if (!wasUnread && isNowUnread) return prev + 1;
          return prev;
        });
      }
    };

    const onMessageDeleted = (messageId: string) => {
      setMessages(prev => {
        const message = prev.find(m => m.id === messageId);
        if (message && message.unread && !message.isRead) {
          setUnreadCount(count => Math.max(0, count - 1));
        }
        return prev.filter(msg => msg.id !== messageId);
      });
    };

    socket.on("connect", onConnect);
    socket.on("messageCreated", onMessageCreated);
    socket.on("messageUpdated", onMessageUpdated);
    socket.on("messageDeleted", onMessageDeleted);

    return () => {
      socket.off("connect", onConnect);
      socket.off("messageCreated", onMessageCreated);
      socket.off("messageUpdated", onMessageUpdated);
      socket.off("messageDeleted", onMessageDeleted);
    };
  }, [socket, user?.id, user?.tenantId, folder, limit, messages]);

  // Setup custom event listeners for real-time updates
  useEffect(() => {
    const handleMessageStateChanged = (event: CustomEvent) => {
      const { messageId, isRead } = event.detail;
      
      setMessages(prev => prev.map(msg =>
        msg.id === messageId
          ? { ...msg, unread: !isRead, isRead }
          : msg
      ));
      
      if (isRead !== undefined) {
        setUnreadCount(prev => {
          const message = messages.find(m => m.id === messageId);
          if (!message) return prev;
          
          const wasUnread = message.unread && !message.isRead;
          const isNowUnread = !isRead;
          
          if (wasUnread && !isNowUnread) return Math.max(0, prev - 1);
          if (!wasUnread && isNowUnread) return prev + 1;
          return prev;
        });
      }
    };

    window.addEventListener('messageStateChanged', handleMessageStateChanged as EventListener);

    return () => {
      window.removeEventListener('messageStateChanged', handleMessageStateChanged as EventListener);
    };
  }, [messages]);

  // Auto-refresh
  useEffect(() => {
    if (!autoRefresh) return;

    const interval = setInterval(fetchMessages, refreshInterval);
    return () => clearInterval(interval);
  }, [fetchMessages, autoRefresh, refreshInterval]);

  // Initial fetch
  useEffect(() => {
    fetchMessages();
  }, [fetchMessages]);

  return {
    messages,
    loading,
    error,
    unreadCount,
    fetchMessages,
    markAsRead,
    markAsUnread,
    starMessage,
    archiveMessage,
    deleteMessage,
    sendMessage,
  };
} 
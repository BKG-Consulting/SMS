"use client";

import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Plus, Mail } from "lucide-react";
import { MessageList, Message } from "./_components/MessageList";
import { MessageView } from "./_components/MessageView";
import { ComposeModal, ComposeMessage } from "./_components/ComposeModal";
import { ConnectionStatus } from "./_components/ConnectionStatus";
import { messageService } from "./_components/messageService";
import { useAuthStore } from '@/store/authStore';
import { io, Socket } from "socket.io-client";

export default function MessagesPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [selectedMessageId, setSelectedMessageId] = useState<string | null>(null);
  const [currentFolder, setCurrentFolder] = useState("inbox");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [showCompose, setShowCompose] = useState(false);
  const [composeReplyTo, setComposeReplyTo] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [lastSocketError, setLastSocketError] = useState<string | undefined>(undefined);
  
  const accessToken = useAuthStore((s) => s.accessToken);
  const user = useAuthStore((s) => s.user);
  const socketRef = useRef<Socket | null>(null);
  const messageServiceUrl = process.env.NEXT_PUBLIC_API_URL || 'https://auth-mfby.onrender.com/api';

  // Filter messages based on search
  const filteredMessages = messages.filter(message => {
    const matchesSearch = searchQuery === "" || 
      message.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
      message.from.toLowerCase().includes(searchQuery.toLowerCase()) ||
      message.preview.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesSearch;
  });

  const selectedMessage = messages.find(m => m.id === selectedMessageId) || null;
  const currentMessageIndex = filteredMessages.findIndex(m => m.id === selectedMessageId);
  const hasPrevious = currentMessageIndex > 0;
  const hasNext = currentMessageIndex < filteredMessages.length - 1;

  // Setup WebSocket connection for real-time updates
  useEffect(() => {
    if (!user?.tenantId || !accessToken || !user?.id) return;
    
    if (socketRef.current) {
      socketRef.current.disconnect();
    }

    setIsConnecting(true);
    setLastSocketError(undefined);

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
      setLastSocketError(undefined);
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
      
      // Only add if for this user and not already in the list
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
        
        // Show notification for new messages (optional)
        if (Notification.permission === "granted") {
          new Notification("New Message", {
            body: `${newMessage.senderName}: ${newMessage.subject}`,
            icon: "/favicon.ico",
          });
        }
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
      if (selectedMessageId === messageId) {
        setSelectedMessageId(null);
      }
    });

    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
  }, [user?.tenantId, user?.id, accessToken, messageServiceUrl]);

  // Load messages from API
  const loadMessages = async () => {
    if (!accessToken || !user?.id) return;
    
    setLoading(true);
    setError(null);
    
    try {
      const apiMessages = await messageService.listMessages(currentFolder, 50);
      setMessages(apiMessages);
    } catch (err) {
      console.error('Error loading messages:', err);
      setError('Failed to load messages. Please try again.');
      setMessages([]);
    } finally {
      setLoading(false);
    }
  };

  // Load messages when folder changes or component mounts
  useEffect(() => {
    loadMessages();
  }, [currentFolder, accessToken, user?.id]);

  // Message actions
  const handleMessageSelect = (messageId: string) => {
    setSelectedMessageId(messageId);
    // Mark as read when selected
    const message = messages.find(m => m.id === messageId);
    if (message && message.unread) {
      messageService.markAsRead(messageId).then(() => {
        setMessages(prev => prev.map(msg => 
          msg.id === messageId ? { ...msg, unread: false } : msg
        ));
      }).catch(console.error);
    }
  };

  const handleMessageStar = async (messageId: string) => {
    try {
      await messageService.starMessage(messageId);
      setMessages(prev => prev.map(msg => 
        msg.id === messageId ? { ...msg, starred: !msg.starred } : msg
      ));
    } catch (error) {
      console.error('Error starring message:', error);
    }
  };

  const handleMessageArchive = async (messageId: string) => {
    try {
      await messageService.archiveMessage(messageId);
      setMessages(prev => prev.map(msg => 
        msg.id === messageId ? { ...msg, folder: "archive" } : msg
      ));
      if (selectedMessageId === messageId) {
        setSelectedMessageId(null);
      }
    } catch (error) {
      console.error('Error archiving message:', error);
    }
  };

  const handleMessageDelete = async (messageId: string) => {
    try {
      await messageService.deleteMessage(messageId);
      setMessages(prev => prev.map(msg => 
        msg.id === messageId ? { ...msg, folder: "trash" } : msg
      ));
      if (selectedMessageId === messageId) {
        setSelectedMessageId(null);
      }
    } catch (error) {
      console.error('Error deleting message:', error);
    }
  };

  const handleToggleSelect = (messageId: string) => {
    setSelectedIds(prev => 
      prev.includes(messageId) 
        ? prev.filter(id => id !== messageId)
        : [...prev, messageId]
    );
  };

  const handleSelectAll = () => {
    setSelectedIds(filteredMessages.map(m => m.id));
  };

  const handleClearSelection = () => {
    setSelectedIds([]);
  };

  const handleBulkDelete = async () => {
    try {
      await Promise.all(selectedIds.map(id => messageService.deleteMessage(id)));
      setMessages(prev => prev.map(msg => 
        selectedIds.includes(msg.id) ? { ...msg, folder: "trash" } : msg
      ));
      setSelectedIds([]);
      if (selectedMessageId && selectedIds.includes(selectedMessageId)) {
        setSelectedMessageId(null);
      }
    } catch (error) {
      console.error('Error bulk deleting messages:', error);
    }
  };

  const handleBulkArchive = async () => {
    try {
      await Promise.all(selectedIds.map(id => messageService.archiveMessage(id)));
      setMessages(prev => prev.map(msg => 
        selectedIds.includes(msg.id) ? { ...msg, folder: "archive" } : msg
      ));
      setSelectedIds([]);
      if (selectedMessageId && selectedIds.includes(selectedMessageId)) {
        setSelectedMessageId(null);
      }
    } catch (error) {
      console.error('Error bulk archiving messages:', error);
    }
  };

  const handleReply = (messageId: string) => {
    const message = messages.find(m => m.id === messageId);
    if (message) {
      setComposeReplyTo({
        messageId,
        subject: message.subject,
        from: message.from,
      });
      setShowCompose(true);
    }
  };

  const handleReplyAll = (messageId: string) => {
    // Similar to reply but include all recipients
    handleReply(messageId);
  };

  const handleForward = (messageId: string) => {
    const message = messages.find(m => m.id === messageId);
    if (message) {
      setComposeReplyTo({
        messageId,
        subject: `Fwd: ${message.subject}`,
        from: message.from,
      });
      setShowCompose(true);
    }
  };

  const handleSendMessage = async (composeMessage: ComposeMessage) => {
    try {
      const newMessage = await messageService.sendMessage(composeMessage);
      
      // Add the new message to the sent folder
      const sentMessage: Message = {
        id: newMessage.id,
        folder: "sent",
        from: "You",
        to: composeMessage.to.join(", "),
        subject: composeMessage.subject,
        preview: composeMessage.body.substring(0, 100) + "...",
        body: composeMessage.body,
        timestamp: new Date().toISOString(),
        unread: false,
        starred: false,
        hasAttachments: composeMessage.attachments.length > 0,
      };
      
      setMessages(prev => [sentMessage, ...prev]);
      setComposeReplyTo(null);
    } catch (error) {
      console.error('Error sending message:', error);
      // You might want to show an error toast here
    }
  };

  const handlePrevious = () => {
    if (hasPrevious) {
      setSelectedMessageId(filteredMessages[currentMessageIndex - 1].id);
    }
  };

  const handleNext = () => {
    if (hasNext) {
      setSelectedMessageId(filteredMessages[currentMessageIndex + 1].id);
    }
  };

  const handleCloseMessage = () => {
    setSelectedMessageId(null);
  };

  // Auto-select first message if none selected and messages exist
  useEffect(() => {
    if (!selectedMessageId && filteredMessages.length > 0) {
      setSelectedMessageId(filteredMessages[0].id);
    }
  }, [currentFolder, filteredMessages]);

  if (loading && messages.length === 0) {
    return (
      <div className="h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading messages...</p>
        </div>
      </div>
    );
  }

  if (error && messages.length === 0) {
    return (
      <div className="h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="text-red-500 mb-4">
            <svg className="h-12 w-12 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
          </div>
          <p className="text-gray-600 mb-4">{error}</p>
          <Button onClick={loadMessages}>Try Again</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col bg-gray-50 dark:bg-gray-900">
      {/* Top Bar */}
      <div className="flex items-center justify-between p-4 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center gap-3">
          <Mail className="h-6 w-6 text-blue-600" />
          <h1 className="text-xl font-semibold text-gray-900 dark:text-white">Messages</h1>
          {/* Connection Status */}
          <ConnectionStatus 
            isConnected={isConnected}
            isConnecting={isConnecting}
            lastError={lastSocketError}
          />
        </div>
        <Button 
          onClick={() => setShowCompose(true)}
          className="flex items-center gap-2"
        >
          <Plus className="h-4 w-4" />
          Compose
        </Button>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Message List */}
        <div className="w-full md:w-1/2 lg:w-2/5 border-r border-gray-200 dark:border-gray-700">
          <MessageList
            messages={filteredMessages}
            selectedMessageId={selectedMessageId}
            onMessageSelect={handleMessageSelect}
            onMessageStar={handleMessageStar}
            onMessageArchive={handleMessageArchive}
            onMessageDelete={handleMessageDelete}
            selectedIds={selectedIds}
            onToggleSelect={handleToggleSelect}
            onSelectAll={handleSelectAll}
            onClearSelection={handleClearSelection}
            onBulkDelete={handleBulkDelete}
            onBulkArchive={handleBulkArchive}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            currentFolder={currentFolder}
            onFolderChange={setCurrentFolder}
          />
        </div>

        {/* Message View */}
        <div className="hidden md:flex flex-1">
          <MessageView
            message={selectedMessage}
            onClose={handleCloseMessage}
            onReply={handleReply}
            onReplyAll={handleReplyAll}
            onForward={handleForward}
            onDelete={handleMessageDelete}
            onArchive={handleMessageArchive}
            onStar={handleMessageStar}
            onPrevious={handlePrevious}
            onNext={handleNext}
            hasPrevious={hasPrevious}
            hasNext={hasNext}
          />
        </div>
      </div>

      {/* Mobile Message View Overlay */}
      {selectedMessage && (
        <div className="fixed inset-0 z-40 md:hidden">
          <MessageView
            message={selectedMessage}
            onClose={handleCloseMessage}
            onReply={handleReply}
            onReplyAll={handleReplyAll}
            onForward={handleForward}
            onDelete={handleMessageDelete}
            onArchive={handleMessageArchive}
            onStar={handleMessageStar}
            onPrevious={handlePrevious}
            onNext={handleNext}
            hasPrevious={hasPrevious}
            hasNext={hasNext}
          />
        </div>
      )}

      {/* Compose Modal */}
      <ComposeModal
        isOpen={showCompose}
        onClose={() => {
          setShowCompose(false);
          setComposeReplyTo(null);
        }}
        onSend={handleSendMessage}
        replyTo={composeReplyTo}
      />
    </div>
  );
} 
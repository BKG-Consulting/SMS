export interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  avatar?: string;
  isOnline?: boolean;
  lastSeen?: string;
}

export interface Message {
  id: string;
  folder: string;
  from: User;
  to: User[];
  subject: string;
  preview: string;
  body: string;
  timestamp: string;
  unread: boolean;
  metadata?: any;
  senderId?: string;
  recipientId?: string;
  type?: string;
  createdAt?: string;
  isRead?: boolean;
  isStarred?: boolean;
  isArchived?: boolean;
  attachments?: Array<{
    id: string;
    name: string;
    size: number;
    type: string;
    url: string;
  }>;
  threadId?: string;
  replies?: Message[];
  conversationId?: string;
}

export interface Conversation {
  id: string;
  participants: User[];
  lastMessage: Message;
  unreadCount: number;
  isGroup: boolean;
  groupName?: string;
  groupAvatar?: string;
}

export interface ComposeData {
  to: User[];
  subject: string;
  body: string;
  attachments: File[];
} 
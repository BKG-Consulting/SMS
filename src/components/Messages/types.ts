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
  from: string;
  to: string;
  subject: string;
  preview: string;
  body: string;
  timestamp: string;
  unread: boolean;
  isRead?: boolean;
  starred?: boolean;
  hasAttachments?: boolean;
  metadata?: any;
  senderName?: string;
  recipientName?: string;
  senderId?: string;
  recipientId?: string;
  conversationId?: string;
  createdAt?: string;
  updatedAt?: string;
  type?: 'GENERAL_AUDIT_NOTIFICATION' | 'PLANNING_MEETING_NOTIFICATION' | 'MANAGEMENT_REVIEW_INVITATION' | 'TEAM_APPOINTMENT' | 'SYSTEM';
}

export interface Conversation {
  id: string;
  participants: User[];
  lastMessage: Message;
  unreadCount: number;
  isGroup: boolean;
  groupName?: string;
  updatedAt?: string;
}

export interface ComposeMessage {
  to: string[];
  subject: string;
  body: string;
  attachments: File[];
  replyTo?: string;
  forwardFrom?: string;
}

export interface MessageNotification {
  id: string;
  type: 'GENERAL_AUDIT_NOTIFICATION' | 'PLANNING_MEETING_NOTIFICATION' | 'MANAGEMENT_REVIEW_INVITATION' | 'TEAM_APPOINTMENT' | 'SYSTEM';
  title: string;
  message: string;
  metadata?: any;
  link?: string;
  timestamp: string;
  unread: boolean;
} 
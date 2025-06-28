export interface Conversation {
  id: string;
  participants: any[];
  lastMessage: any;
  unreadCount: number;
  isGroup: boolean;
  groupName?: string;
  groupAvatar?: string;
  subject?: string;
  type?: string;
  metadata?: Record<string, any>;
} 
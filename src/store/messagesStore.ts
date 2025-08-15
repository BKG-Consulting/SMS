import { create } from 'zustand';
import { Message, Conversation } from '@/components/Messages/types';

interface MessagesState {
  messages: Message[];
  conversations: Conversation[];
  selectedConversationId: string | null;
  unreadCounts: Record<string, number>; // conversationId -> count
  setMessages: (messages: Message[]) => void;
  setConversations: (conversations: Conversation[]) => void;
  addMessage: (message: Message) => void;
  selectConversation: (conversationId: string) => void;
  markConversationRead: (conversationId: string) => void;
  markMessageRead: (messageId: string) => void;
}

export const useMessagesStore = create<MessagesState>((set, get) => ({
  messages: [],
  conversations: [],
  selectedConversationId: null,
  unreadCounts: {},
  setMessages: (messages) => set({ messages }),
  setConversations: (conversations) => set({ conversations }),
  addMessage: (message) => {
    set((state) => {
      const messages = [...state.messages, message];
      let conversations = [...state.conversations];
      // Always use message.conversationId as the key, fallback to '' if undefined
      const key: string = message.conversationId || '';
      if (!key) return { messages, conversations, unreadCounts: { ...state.unreadCounts } };
      let convIdx = conversations.findIndex((c) => c.id === key);
      if (convIdx === -1) {
        conversations.unshift({
          id: key,
          participants: [
            { id: message.senderId || '', firstName: message.from, lastName: '', email: '' },
            ...(message.to ? [{ id: '', firstName: message.to, lastName: '', email: '' }] : [])
          ],
          lastMessage: message,
          unreadCount: 1,
          // isGroup: infer from participants length
          isGroup: ([message.from, ...(message.to ?? [])].length > 2),
        });
      } else {
        conversations[convIdx] = {
          ...conversations[convIdx],
          lastMessage: message,
          unreadCount: (conversations[convIdx].unreadCount || 0) + 1,
        };
      }
      const unreadCounts = { ...state.unreadCounts };
      unreadCounts[key] = (unreadCounts[key] || 0) + 1;
      return { messages, conversations, unreadCounts };
    });
  },
  selectConversation: (conversationId) => set({ selectedConversationId: conversationId }),
  markConversationRead: (conversationId) => {
    set((state) => {
      const unreadCounts = { ...state.unreadCounts };
      unreadCounts[conversationId] = 0;
      // Optionally, mark all messages in this conversation as read
      const messages = state.messages.map((msg) => {
        if (msg.conversationId === conversationId) {
          return { ...msg, isRead: true, unread: false };
        }
        return msg;
      });
      // Also update conversations
      const conversations = state.conversations.map((c) =>
        c.id === conversationId ? { ...c, unreadCount: 0 } : c
      );
      return { unreadCounts, messages, conversations };
    });
  },
  markMessageRead: (messageId) => {
    set((state) => {
      const messages = state.messages.map((msg) =>
        msg.id === messageId ? { ...msg, isRead: true, unread: false } : msg
      );
      return { messages };
    });
  },
})); 
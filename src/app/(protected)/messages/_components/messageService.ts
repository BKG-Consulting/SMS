import { useAuthStore } from '@/store/authStore';
import { Message, ComposeMessage } from '@/components/Messages/types';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://dualdauth.onrender.com/api';

class MessageService {
  private getAuthHeaders() {
    const accessToken = useAuthStore.getState().accessToken;
    return {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    };
  }

  async listMessages(folder: string = 'inbox', limit: number = 20): Promise<Message[]> {
    try {
      const response = await fetch(`${API_BASE_URL}/messages?folder=${folder}&limit=${limit}`, {
        headers: this.getAuthHeaders(),
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch messages: ${response.statusText}`);
      }

      const data = await response.json();
      return data.messages.map((msg: any) => ({
        id: msg.id,
        folder: msg.recipientId ? 'inbox' : 'sent',
        from: msg.senderName || 'System',
        to: msg.recipientName || 'You',
        subject: msg.subject || 'No Subject',
        preview: msg.body?.substring(0, 100) + '...' || '',
        body: msg.body || '',
        timestamp: msg.createdAt,
        unread: !msg.isRead,
        isRead: msg.isRead || false,
        starred: msg.starred || false,
        hasAttachments: msg.attachments?.length > 0,
        metadata: msg.metadata,
        senderName: msg.senderName,
        recipientName: msg.recipientName,
        senderId: msg.senderId,
        recipientId: msg.recipientId,
        createdAt: msg.createdAt,
        updatedAt: msg.updatedAt,
      }));
    } catch (error) {
      console.error('Error fetching messages:', error);
      throw error;
    }
  }

  async sendMessage(composeMessage: ComposeMessage): Promise<Message> {
    try {
      const formData = new FormData();
      formData.append('recipientId', composeMessage.to[0]); // For now, just use first recipient
      formData.append('subject', composeMessage.subject);
      formData.append('body', composeMessage.body);
      
      // Add attachments
      composeMessage.attachments.forEach((file, index) => {
        formData.append('attachments', file);
      });

      const response = await fetch(`${API_BASE_URL}/messages`, {
        method: 'POST',
        headers: {
          'Authorization': this.getAuthHeaders().Authorization,
          // Don't set Content-Type for FormData
        },
        body: formData,
      });

      if (!response.ok) {
        throw new Error(`Failed to send message: ${response.statusText}`);
      }

      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Error sending message:', error);
      throw error;
    }
  }

  async markAsRead(messageId: string): Promise<void> {
    try {
      const response = await fetch(`${API_BASE_URL}/messages/${messageId}/read`, {
        method: 'PATCH',
        headers: this.getAuthHeaders(),
      });

      if (!response.ok) {
        throw new Error(`Failed to mark message as read: ${response.statusText}`);
      }

      // Emit custom event for real-time updates
      window.dispatchEvent(new CustomEvent('messageRead', { 
        detail: { messageId, isRead: true } 
      }));
    } catch (error) {
      console.error('Error marking message as read:', error);
      throw error;
    }
  }

  async markAsUnread(messageId: string): Promise<void> {
    try {
      const response = await fetch(`${API_BASE_URL}/messages/${messageId}/unread`, {
        method: 'PATCH',
        headers: this.getAuthHeaders(),
      });

      if (!response.ok) {
        throw new Error(`Failed to mark message as unread: ${response.statusText}`);
      }

      window.dispatchEvent(new CustomEvent('messageRead', { 
        detail: { messageId, isRead: false } 
      }));
    } catch (error) {
      console.error('Error marking message as unread:', error);
      throw error;
    }
  }

  async starMessage(messageId: string): Promise<void> {
    try {
      const response = await fetch(`${API_BASE_URL}/messages/${messageId}/star`, {
        method: 'PATCH',
        headers: this.getAuthHeaders(),
      });

      if (!response.ok) {
        throw new Error(`Failed to star message: ${response.statusText}`);
      }

      window.dispatchEvent(new CustomEvent('messageStarred', { 
        detail: { messageId } 
      }));
    } catch (error) {
      console.error('Error starring message:', error);
      throw error;
    }
  }

  async archiveMessage(messageId: string): Promise<void> {
    try {
      const response = await fetch(`${API_BASE_URL}/messages/${messageId}/archive`, {
        method: 'PATCH',
        headers: this.getAuthHeaders(),
      });

      if (!response.ok) {
        throw new Error(`Failed to archive message: ${response.statusText}`);
      }

      window.dispatchEvent(new CustomEvent('messageArchived', { 
        detail: { messageId } 
      }));
    } catch (error) {
      console.error('Error archiving message:', error);
      throw error;
    }
  }

  async deleteMessage(messageId: string): Promise<void> {
    try {
      const response = await fetch(`${API_BASE_URL}/messages/${messageId}`, {
        method: 'DELETE',
        headers: this.getAuthHeaders(),
      });

      if (!response.ok) {
        throw new Error(`Failed to delete message: ${response.statusText}`);
      }

      window.dispatchEvent(new CustomEvent('messageDeleted', { 
        detail: { messageId } 
      }));
    } catch (error) {
      console.error('Error deleting message:', error);
      throw error;
    }
  }

  async getUnreadCount(): Promise<number> {
    try {
      const response = await fetch(`${API_BASE_URL}/messages?folder=inbox&limit=100`, {
        headers: this.getAuthHeaders(),
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch unread count: ${response.statusText}`);
      }

      const data = await response.json();
      const unreadMessages = data.messages.filter((msg: any) => !msg.isRead);
      return unreadMessages.length;
    } catch (error) {
      console.error('Error fetching unread count:', error);
      return 0;
    }
  }

  // Real-time event listeners
  setupEventListeners() {
    const handleMessageRead = (event: CustomEvent) => {
      // This will be handled by components that need to update their state
      window.dispatchEvent(new CustomEvent('messageStateChanged', { 
        detail: event.detail 
      }));
    };

    window.addEventListener('messageRead', handleMessageRead as EventListener);
    window.addEventListener('messageStarred', handleMessageRead as EventListener);
    window.addEventListener('messageArchived', handleMessageRead as EventListener);
    window.addEventListener('messageDeleted', handleMessageRead as EventListener);

    return () => {
      window.removeEventListener('messageRead', handleMessageRead as EventListener);
      window.removeEventListener('messageStarred', handleMessageRead as EventListener);
      window.removeEventListener('messageArchived', handleMessageRead as EventListener);
      window.removeEventListener('messageDeleted', handleMessageRead as EventListener);
    };
  }
}

export const messageService = new MessageService(); 

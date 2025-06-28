import { useAuthStore } from '@/store/authStore';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://auth-mfby.onrender.com';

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
  starred?: boolean;
  hasAttachments?: boolean;
  metadata?: any;
  senderName?: string;
  recipientName?: string;
}

export interface ComposeMessage {
  to: string[];
  subject: string;
  body: string;
  attachments: File[];
}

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
      const response = await fetch(`${API_BASE_URL}/api/messages?folder=${folder}&limit=${limit}`, {
        headers: this.getAuthHeaders(),
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch messages: ${response.statusText}`);
      }

      const data = await response.json();
      return data.messages.map((msg: any) => ({
        id: msg.id,
        folder: msg.recipientId ? 'inbox' : 'sent', // Determine folder based on recipient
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

      const response = await fetch(`${API_BASE_URL}/api/messages`, {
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
      const response = await fetch(`${API_BASE_URL}/api/messages/${messageId}/read`, {
        method: 'PATCH',
        headers: this.getAuthHeaders(),
      });

      if (!response.ok) {
        throw new Error(`Failed to mark message as read: ${response.statusText}`);
      }
    } catch (error) {
      console.error('Error marking message as read:', error);
      throw error;
    }
  }

  async starMessage(messageId: string): Promise<void> {
    try {
      const response = await fetch(`${API_BASE_URL}/api/messages/${messageId}/star`, {
        method: 'PATCH',
        headers: this.getAuthHeaders(),
      });

      if (!response.ok) {
        throw new Error(`Failed to star message: ${response.statusText}`);
      }
    } catch (error) {
      console.error('Error starring message:', error);
      throw error;
    }
  }

  async archiveMessage(messageId: string): Promise<void> {
    try {
      const response = await fetch(`${API_BASE_URL}/api/messages/${messageId}/archive`, {
        method: 'PATCH',
        headers: this.getAuthHeaders(),
      });

      if (!response.ok) {
        throw new Error(`Failed to archive message: ${response.statusText}`);
      }
    } catch (error) {
      console.error('Error archiving message:', error);
      throw error;
    }
  }

  async deleteMessage(messageId: string): Promise<void> {
    try {
      const response = await fetch(`${API_BASE_URL}/api/messages/${messageId}`, {
        method: 'DELETE',
        headers: this.getAuthHeaders(),
      });

      if (!response.ok) {
        throw new Error(`Failed to delete message: ${response.statusText}`);
      }
    } catch (error) {
      console.error('Error deleting message:', error);
      throw error;
    }
  }
}

export const messageService = new MessageService(); 
import { toast } from 'react-toastify';

export interface Notification {
  id: string;
  type: string;
  title: string;
  message: string;
  link?: string;
  metadata?: any;
  createdAt: string;
  updatedAt: string;
  isRead: boolean;
  targetUserId: string;
  tenantId?: string;
  userId?: string; // For backward compatibility with existing code
}

export interface NotificationFilters {
  isRead?: boolean;
  type?: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  limit?: number;
}

export interface NotificationResponse {
  notifications: Notification[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

const API_BASE_URL = 'https://dualdauth.onrender.com/api';

class NotificationService {
  private getHeaders(token: string) {
    return {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    };
  }

  async getNotifications(token: string, filters: NotificationFilters = {}): Promise<NotificationResponse> {
    try {
      const params = new URLSearchParams();
      
      if (filters.isRead !== undefined) params.append('isRead', filters.isRead.toString());
      if (filters.type) params.append('type', filters.type);
      if (filters.startDate) params.append('startDate', filters.startDate);
      if (filters.endDate) params.append('endDate', filters.endDate);
      if (filters.page) params.append('page', filters.page.toString());
      if (filters.limit) params.append('limit', filters.limit.toString());

      const response = await fetch(`${API_BASE_URL}/notifications?${params}`, {
        headers: this.getHeaders(token),
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch notifications: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error fetching notifications:', error);
      throw error;
    }
  }

  async markNotificationsRead(token: string, notificationIds: string[]): Promise<void> {
    try {
      const response = await fetch(`${API_BASE_URL}/notifications/read`, {
        method: 'POST',
        headers: this.getHeaders(token),
        body: JSON.stringify({ notificationIds }),
      });

      if (!response.ok) {
        throw new Error(`Failed to mark notifications as read: ${response.statusText}`);
      }
    } catch (error) {
      console.error('Error marking notifications as read:', error);
      throw error;
    }
  }

  async markAllNotificationsRead(token: string): Promise<void> {
    try {
      const response = await fetch(`${API_BASE_URL}/notifications/read-all`, {
        method: 'POST',
        headers: this.getHeaders(token),
      });

      if (!response.ok) {
        throw new Error(`Failed to mark all notifications as read: ${response.statusText}`);
      }
    } catch (error) {
      console.error('Error marking all notifications as read:', error);
      throw error;
    }
  }

  async deleteNotification(token: string, notificationId: string): Promise<void> {
    try {
      const response = await fetch(`${API_BASE_URL}/notifications/${notificationId}`, {
        method: 'DELETE',
        headers: this.getHeaders(token),
      });

      if (!response.ok) {
        throw new Error(`Failed to delete notification: ${response.statusText}`);
      }
    } catch (error) {
      console.error('Error deleting notification:', error);
      throw error;
    }
  }

  async deleteMultipleNotifications(token: string, notificationIds: string[]): Promise<void> {
    try {
      const response = await fetch(`${API_BASE_URL}/notifications/delete-multiple`, {
        method: 'DELETE',
        headers: this.getHeaders(token),
        body: JSON.stringify({ notificationIds }),
      });

      if (!response.ok) {
        throw new Error(`Failed to delete notifications: ${response.statusText}`);
      }
    } catch (error) {
      console.error('Error deleting notifications:', error);
      throw error;
    }
  }

  getNotificationTypeInfo(type: string) {
    const typeInfo = {
      WELCOME: { label: 'Welcome', color: 'bg-blue-100 text-blue-800', icon: '👋' },
      USER_CREATED: { label: 'User Created', color: 'bg-green-100 text-green-800', icon: '👤' },
      USER_UPDATED: { label: 'User Updated', color: 'bg-yellow-100 text-yellow-800', icon: '✏️' },
      USER_ROLES_UPDATED: { label: 'Roles Updated', color: 'bg-purple-100 text-purple-800', icon: '🔑' },
      DEPARTMENT_HEAD_UPDATED: { label: 'Department Head', color: 'bg-indigo-100 text-indigo-800', icon: '🏢' },
      ROLE_CREATED: { label: 'Role Created', color: 'bg-emerald-100 text-emerald-800', icon: '➕' },
      ROLE_UPDATED: { label: 'Role Updated', color: 'bg-orange-100 text-orange-800', icon: '🔄' },
      ROLE_DELETED: { label: 'Role Deleted', color: 'bg-red-100 text-red-800', icon: '🗑️' },
      PROFILE_COMPLETED: { label: 'Profile Completed', color: 'bg-teal-100 text-teal-800', icon: '✅' },
      DEPARTMENT_CREATED: { label: 'Department Created', color: 'bg-cyan-100 text-cyan-800', icon: '🏛️' },
      DOCUMENT_UPDATED: { label: 'Document Updated', color: 'bg-green-100 text-green-800', icon: '📄' },
      CHANGE_REQUEST_HOD: { label: 'Change Request', color: 'bg-amber-100 text-amber-800', icon: '📝' },
      CHANGE_REQUEST: { label: 'Change Request', color: 'bg-amber-100 text-amber-800', icon: '📝' },
      HOD_APPROVAL_PENDING: { label: 'Approval Pending', color: 'bg-yellow-100 text-yellow-800', icon: '⏳' },
      HOD_APPROVED: { label: 'Approved', color: 'bg-green-100 text-green-800', icon: '✅' },
      CHANGE_REQUEST_REJECTED: { label: 'Rejected', color: 'bg-red-100 text-red-800', icon: '❌' },
      CHANGE_REQUEST_APPROVED: { label: 'Approved', color: 'bg-green-100 text-green-800', icon: '✅' },
      CHANGE_REQUEST_VERIFIED: { label: 'Verified', color: 'bg-blue-100 text-blue-800', icon: '🔍' },
      VERIFICATION_DECLINED: { label: 'Verification Declined', color: 'bg-red-100 text-red-800', icon: '❌' },
      GENERAL_AUDIT_NOTIFICATION: { label: 'Audit Notification', color: 'bg-purple-100 text-purple-800', icon: '📊' },
      FINDINGS_HOD_REVIEW: { label: 'Findings Review', color: 'bg-orange-100 text-orange-800', icon: '🔍' },
      HOD_FINDINGS_REVIEW_REQUIRED: { label: 'Review Required', color: 'bg-red-100 text-red-800', icon: '⚠️' },
      FINDINGS_COMMITTED_FOR_REVIEW: { label: 'Review Pending', color: 'bg-amber-100 text-amber-800', icon: '📋' },
      FINDING_ACCEPTED: { label: 'Finding Accepted', color: 'bg-green-100 text-green-800', icon: '✅' },
      FINDING_REJECTED: { label: 'Finding Rejected', color: 'bg-red-100 text-red-800', icon: '❌' },
    };

    return typeInfo[type as keyof typeof typeInfo] || { 
      label: 'Notification', 
      color: 'bg-gray-100 text-gray-800', 
      icon: '🔔' 
    };
  }

  formatNotificationTime(dateString: string): string {
    const date = new Date(dateString);
    const now = new Date();
    const diffInMs = now.getTime() - date.getTime();
    const diffInMinutes = Math.floor(diffInMs / (1000 * 60));
    const diffInHours = Math.floor(diffInMs / (1000 * 60 * 60));
    const diffInDays = Math.floor(diffInMs / (1000 * 60 * 60 * 24));

    if (diffInMinutes < 1) return 'Just now';
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
    if (diffInHours < 24) return `${diffInHours}h ago`;
    if (diffInDays < 7) return `${diffInDays}d ago`;
    
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }
}

export const notificationService = new NotificationService(); 
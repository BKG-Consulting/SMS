import React from 'react';
import { Notification, notificationService } from '@/api/notificationService';
import { cn } from '@/lib/utils';
import Link from 'next/link';
import { CheckCircle, Clock, Trash2, ExternalLink } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';

interface NotificationCardProps {
  notification: Notification;
  onMarkRead?: (id: string) => void;
  onDelete?: (id: string) => void;
  showActions?: boolean;
  compact?: boolean;
}

interface CardContentProps {
  notification: Notification;
  typeInfo: any;
  timeAgo: string;
  showActions: boolean;
  compact: boolean;
  onMarkRead?: (id: string) => void;
  onDelete?: (id: string) => void;
  dynamicLink: string | null;
  isHOD: boolean;
  isFindingsNotification: (type: string, link?: string) => boolean;
}

const CardContent: React.FC<CardContentProps> = ({
  notification,
  typeInfo,
  timeAgo,
  showActions,
  compact,
  onMarkRead,
  onDelete,
  dynamicLink,
  isHOD,
  isFindingsNotification
}) => {
  const handleMarkRead = () => {
    if (onMarkRead && !notification.isRead) {
      onMarkRead(notification.id);
    }
  };

  const handleDelete = () => {
    if (onDelete) {
      onDelete(notification.id);
    }
  };

  return (
    <div className={cn(
      'flex items-start gap-3 p-4 rounded-lg border transition-all duration-200',
      'hover:shadow-md hover:border-gray-300 dark:hover:border-gray-600',
      !notification.isRead && 'bg-blue-50 border-blue-200 dark:bg-blue-900/20 dark:border-blue-800',
      notification.isRead && 'bg-white border-gray-200 dark:bg-dark-2 dark:border-dark-4',
      compact && 'p-3'
    )}>
      {/* Type Icon */}
      <div className={cn(
        'flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center text-lg',
        typeInfo.color,
        compact && 'w-8 h-8 text-sm'
      )}>
        {typeInfo.icon}
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <h4 className={cn(
                'font-semibold text-gray-900 dark:text-white truncate',
                !notification.isRead && 'font-bold',
                compact && 'text-sm'
              )}>
                {notification.title}
              </h4>
              {!notification.isRead && (
                <div className="w-2 h-2 bg-blue-500 rounded-full flex-shrink-0" />
              )}
            </div>
            
            {notification.message && (
              <p className={cn(
                'text-gray-600 dark:text-gray-400 line-clamp-2',
                compact && 'text-sm'
              )}>
                {notification.message}
              </p>
            )}

            <div className="flex items-center gap-3 mt-2">
              <span className={cn(
                'inline-flex items-center px-2 py-1 rounded-full text-xs font-medium',
                typeInfo.color
              )}>
                {typeInfo.label}
              </span>
              
              <div className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400">
                <Clock className="w-3 h-3" />
                {timeAgo}
              </div>
            </div>
          </div>

          {/* Actions */}
          {showActions && (
            <div className="flex items-center gap-1 flex-shrink-0">
              {!notification.isRead && onMarkRead && (
                <button
                  onClick={handleMarkRead}
                  className="p-1 text-gray-400 hover:text-green-600 transition-colors"
                  title="Mark as read"
                >
                  <CheckCircle className="w-4 h-4" />
                </button>
              )}
              
              {onDelete && (
                <button
                  onClick={handleDelete}
                  className="p-1 text-gray-400 hover:text-red-600 transition-colors"
                  title="Delete notification"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          )}
        </div>

        {/* Link indicator */}
        {dynamicLink && (
          <div className="flex items-center gap-1 mt-2 text-xs text-blue-600 dark:text-blue-400">
            <ExternalLink className="w-3 h-3" />
            <span>
              {isHOD && isFindingsNotification(notification.type, notification.link)
                ? 'Click to review findings' 
                : 'Click to view details'
              }
            </span>
          </div>
        )}
      </div>
    </div>
  );
};

export const NotificationCard: React.FC<NotificationCardProps> = ({
  notification,
  onMarkRead,
  onDelete,
  showActions = true,
  compact = false,
}) => {
  const typeInfo = notificationService.getNotificationTypeInfo(notification.type);
  const timeAgo = notificationService.formatNotificationTime(notification.createdAt);
  const { user } = useAuthStore();

  // Check if user is HOD using the defaultRole (much more reliable)
  const isHOD = user?.defaultRole?.name === 'HOD';
  
  console.log('🔍 NotificationCard Debug - Role Detection:', {
    userId: user?.id,
    userEmail: user?.email,
    defaultRole: user?.defaultRole,
    isHOD,
    notificationType: notification.type,
    notificationLink: notification.link,
    notificationTitle: notification.title,
    notificationMetadata: notification.metadata
  });

  // Helper function to extract audit ID from URL
  const extractAuditId = (url: string): string | null => {
    const regex = /\/audits\/[^/]+\/([^/]+)/;
    const match = regex.exec(url);
    return match ? match[1] : null;
  };

  // Helper function to create HOD review URL
  const createHODReviewUrl = (auditId: string, department?: string): string => {
    const params = new URLSearchParams();
    params.set('auditId', auditId);
    if (department) {
      params.set('department', department);
    }
    return `/hod/findings-review?${params.toString()}`;
  };

  // Check if notification is findings-related
  const isFindingsNotification = (type: string, link?: string): boolean => {
    return type === 'FINDINGS_HOD_REVIEW' || 
           type === 'HOD_FINDINGS_REVIEW_REQUIRED' ||
           type === 'FINDINGS_COMMITTED_FOR_REVIEW' ||
           (link?.includes('/findings-manager') ?? false);
  };

  // Generate dynamic link based on notification type and user role
  const getNotificationLink = (): string | null => {
    console.log('🔗 NotificationCard Debug - Link Generation:', {
      hasBackendLink: !!notification.link,
      backendLink: notification.link,
      isHOD,
      notificationType: notification.type
    });

    // If backend provided a link, check if we need to override it for HODs
    if (notification.link) {
      const isFindingsRelated = isFindingsNotification(notification.type, notification.link);
      console.log('🔍 Link Override Check:', {
        isHOD,
        isFindingsRelated,
        shouldOverride: isHOD && isFindingsRelated
      });

      // Check if this is a findings-related notification and user is HOD
      if (isHOD && isFindingsRelated) {
        const auditId = extractAuditId(notification.link);
        console.log('🎯 HOD Link Override:', {
          originalLink: notification.link,
          extractedAuditId: auditId
        });
        
        if (auditId) {
          // Extract department from URL parameters
          const urlParams = new URL(notification.link, window.location.origin).searchParams;
          const department = urlParams.get('department');
          const newLink = createHODReviewUrl(auditId, department || undefined);
          console.log('✅ HOD Link Generated:', {
            originalLink: notification.link,
            newLink,
            department
          });
          return newLink;
        }
      }
      
      console.log('📋 Using Original Link:', notification.link);
      return notification.link;
    }

    // Handle findings review notifications for HODs (when no backend link)
    if (isHOD && isFindingsNotification(notification.type)) {
      const { auditId, department } = notification.metadata || {};
      console.log('🔄 HOD Metadata Link Generation:', {
        auditId,
        department,
        metadata: notification.metadata
      });
      if (auditId) {
        const metadataLink = createHODReviewUrl(auditId, department);
        console.log('✅ HOD Metadata Link Generated:', metadataLink);
        return metadataLink;
      }
    }

    console.log('❌ No Link Generated - Returning null');
    return null;
  };

  const dynamicLink = getNotificationLink();
  
  console.log('🔚 Final Link Result:', {
    dynamicLink,
    willWrapInLink: !!dynamicLink
  });

  const cardContentProps: CardContentProps = {
    notification,
    typeInfo,
    timeAgo,
    showActions,
    compact,
    onMarkRead,
    onDelete,
    dynamicLink,
    isHOD,
    isFindingsNotification
  };

  // If notification has a link, wrap in Link component
  if (dynamicLink) {
    return (
      <Link 
        href={dynamicLink}
        className="block outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 rounded-lg"
        onClick={() => {
          console.log('🖱️ Notification Clicked:', {
            notificationId: notification.id,
            navigatingTo: dynamicLink,
            userRole: user?.defaultRole?.name,
            notificationType: notification.type
          });
          if (onMarkRead && !notification.isRead) {
            onMarkRead(notification.id);
          }
        }}
      >
        <CardContent {...cardContentProps} />
      </Link>
    );
  }

  return <CardContent {...cardContentProps} />;
}; 
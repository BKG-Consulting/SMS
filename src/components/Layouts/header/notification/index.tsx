"use client";
import { useEffect, useState, useRef } from "react";
import { useAuthStore } from '@/store/authStore';
import {
  Dropdown,
  DropdownContent,
  DropdownTrigger,
} from "@/components/ui/dropdown";
import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { BellIcon } from "./icons";
import { useSocket } from "@/context/SocketContext";
import { debounce } from "lodash";
import { toast } from "react-toastify";
import { notificationService, type Notification } from '@/api/notificationService';

export function Notification() {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const accessToken = useAuthStore((s) => s.accessToken);
  const user = useAuthStore((s) => s.user);
  const socket = useSocket();
  const hasFetched = useRef(false);
  const isMobile = useIsMobile();

  // Compute unread notifications for indication
  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const hasUnread = unreadCount > 0;

  // Debounce dropdown open/close
  const debouncedHandleOpenChange = useRef(
    debounce((open: boolean) => {
      setIsOpen(open);
      if (open) {
        // Mark notifications as read when opening dropdown (optional)
        setNotifications((prev) =>
          prev.map((n) => ({ ...n, isRead: true }))
        );
      }
    }, 300)
  ).current;

  const handleOpenChange = (open: boolean) => {
    debouncedHandleOpenChange(open);
  };

  // Setup WebSocket connection
  useEffect(() => {
    if (!socket || !user?.tenantId || !user?.id) return;

    const onNotificationCreated = (notification: Notification) => {
      console.log("🔔 [NOTIFICATION] Received notification:", {
        type: notification.type,
        title: notification.title,
        message: notification.message,
        userId: notification.userId,
        targetUserId: notification.targetUserId,
        currentUserId: user.id
      });
      
      // Show toast for document-related notifications
      if (notification.type === 'DOCUMENT_UPDATED' || 
          notification.type === 'DOCUMENT_UPDATED_VIA_CHANGE_REQUEST') {
        toast.success(
          <div>
            <div className="font-medium">{notification.title}</div>
            <div className="text-sm">{notification.message}</div>
          </div>,
          {
            position: "top-right",
            autoClose: 5000,
            hideProgressBar: false,
            closeOnClick: true,
            pauseOnHover: true,
            draggable: true,
          }
        );
      }
      
      // Show toast for document approval/rejection notifications
      if (notification.type === 'DOCUMENT_APPROVAL' || 
          notification.type === 'DOCUMENT_REJECTION' ||
          notification.type === 'DOCUMENT_PUBLISHED') {
        toast.info(
          <div>
            <div className="font-medium">{notification.title}</div>
            <div className="text-sm">{notification.message}</div>
          </div>,
          {
            position: "top-right",
            autoClose: 6000,
            hideProgressBar: false,
            closeOnClick: true,
            pauseOnHover: true,
            draggable: true,
          }
        );
      }
      
      // Show toast for team appointment response notifications
      if (notification.type === 'TEAM_APPOINTMENT_RESPONSE') {
        toast.info(
          <div>
            <div className="font-medium">{notification.title}</div>
            <div className="text-sm">{notification.message}</div>
          </div>,
          {
            position: "top-right",
            autoClose: 6000,
            hideProgressBar: false,
            closeOnClick: true,
            pauseOnHover: true,
            draggable: true,
          }
        );
      }
      
      // Show toast for change request notifications
      if (notification.type === 'CHANGE_REQUEST_HOD' || 
          notification.type === 'CHANGE_REQUEST' ||
          notification.type === 'HOD_APPROVAL_PENDING' ||
          notification.type === 'HOD_APPROVED' ||
          notification.type === 'CHANGE_REQUEST_REJECTED' ||
          notification.type === 'CHANGE_REQUEST_APPROVED' ||
          notification.type === 'CHANGE_REQUEST_VERIFIED' ||
          notification.type === 'VERIFICATION_DECLINED') {
        toast.info(
          <div>
            <div className="font-medium">{notification.title}</div>
            <div className="text-sm">{notification.message}</div>
          </div>,
          {
            position: "top-right",
            autoClose: 6000,
            hideProgressBar: false,
            closeOnClick: true,
            pauseOnHover: true,
            draggable: true,
          }
        );
      }
      
      // Show toast for findings review notifications
      if (notification.type === 'FINDINGS_HOD_REVIEW' || 
          notification.type === 'HOD_FINDINGS_REVIEW_REQUIRED' ||
          notification.type === 'FINDINGS_COMMITTED_FOR_REVIEW') {
        toast.warning(
          <div>
            <div className="font-medium">{notification.title}</div>
            <div className="text-sm">{notification.message}</div>
          </div>,
          {
            position: "top-right",
            autoClose: 8000,
            hideProgressBar: false,
            closeOnClick: true,
            pauseOnHover: true,
            draggable: true,
          }
        );
      }
      
      // Show toast for audit program approval notifications
      if (notification.type === 'AUDIT_PROGRAM_APPROVAL') {
        toast.info(
          <div>
            <div className="font-medium">{notification.title}</div>
            <div className="text-sm">{notification.message}</div>
          </div>,
          {
            position: "top-right",
            autoClose: 7000,
            hideProgressBar: false,
            closeOnClick: true,
            pauseOnHover: true,
            draggable: true,
          }
        );
      }
      
      // Show toast for audit program approved/rejected notifications
      if (notification.type === 'AUDIT_PROGRAM_APPROVED' || 
          notification.type === 'AUDIT_PROGRAM_REJECTED') {
        toast.success(
          <div>
            <div className="font-medium">{notification.title}</div>
            <div className="text-sm">{notification.message}</div>
          </div>,
          {
            position: "top-right",
            autoClose: 6000,
            hideProgressBar: false,
            closeOnClick: true,
            pauseOnHover: true,
            draggable: true,
          }
        );
      }
      
      // Only add notification if it's for this user or tenant-wide
      if (!notification.userId || notification.userId === user.id) {
        setNotifications((prev) => {
          // Ensure notification has a unique ID
          const notificationWithId = {
            ...notification,
            id: notification.id || `notification-${Date.now()}-${Math.random()}`
          };
          
          if (prev.some((n) => n.id === notificationWithId.id)) return prev;
          return [notificationWithId, ...prev];
        });
      }
    };

    const onDocumentUpdated = (data: any) => {
      console.log("Received document update event:", data);
      
      // Show toast notification for immediate feedback
      toast.success(
        <div>
          <div className="font-medium">Document Updated</div>
          <div className="text-sm">
            {data.documentTitle} has been updated to version {data.newVersion}
          </div>
        </div>,
        {
          position: "top-right",
          autoClose: 5000,
          hideProgressBar: false,
          closeOnClick: true,
          pauseOnHover: true,
          draggable: true,
        }
      );
      
      // Create a notification object from the document update event
      const notification: Notification = {
        id: `doc-update-${Date.now()}-${Math.random()}`,
        title: 'Document Updated',
        message: `Document '${data.documentTitle}' has been updated to version ${data.newVersion} with approved changes (Clause ${data.clauseNumber}).`,
        link: `/documents/${data.documentId}`,
        createdAt: data.updatedAt,
        updatedAt: data.updatedAt,
        isRead: false,
        targetUserId: user.id,
        userId: user.id,
        type: 'DOCUMENT_UPDATED',
      };
      
      setNotifications((prev) => {
        if (prev.some((n) => n.id === notification.id)) return prev;
        return [notification, ...prev];
      });
    };

    const onConnect = () => {
      console.log("🔌 [SOCKET] WebSocket connected for user:", user.id);
    };

    const onConnectError = (error: any) => {
      console.error("❌ [SOCKET] WebSocket connection error:", error.message);
    };

    const onDisconnect = (reason: any) => {
      console.log("🔌 [SOCKET] WebSocket disconnected:", reason);
    };

    const onReconnect = (attempt: any) => {
      console.log("🔌 [SOCKET] WebSocket reconnected after attempt:", attempt);
    };

    socket.on("connect", onConnect);
    socket.on("notificationCreated", onNotificationCreated);
    socket.on("documentUpdated", onDocumentUpdated);
    socket.on("connect_error", onConnectError);
    socket.on("disconnect", onDisconnect);
    socket.on("reconnect", onReconnect);

    return () => {
      socket.off("connect", onConnect);
      socket.off("notificationCreated", onNotificationCreated);
      socket.off("documentUpdated", onDocumentUpdated);
      socket.off("connect_error", onConnectError);
      socket.off("disconnect", onDisconnect);
      socket.off("reconnect", onReconnect);
    };
  }, [socket, user?.tenantId, user?.id]);

  // Fetch initial notifications on mount
  useEffect(() => {
    if (!accessToken || hasFetched.current || !user?.id) return;

    setLoading(true);
    setError(null);
    
    notificationService.getNotifications(accessToken, { limit: 10 })
      .then((data) => {
        setNotifications(data.notifications);
        hasFetched.current = true;
      })
      .catch((error) => {
        setError('Could not load notifications. Please try again later.');
        setNotifications([]);
      })
      .finally(() => setLoading(false));
  }, [accessToken, user?.id]);

  // Mark notifications as read on server when dropdown is opened (optional)
  useEffect(() => {
    if (isOpen && accessToken && notifications.some((n) => !n.isRead)) {
      const unreadIds = notifications.filter((n) => !n.isRead).map((n) => n.id);
      notificationService.markNotificationsRead(accessToken, unreadIds)
        .then(() => {
          setNotifications((prev) =>
            prev.map((n) => ({ ...n, isRead: true }))
          );
        })
        .catch((error) => console.error("Failed to mark notifications as read:", error));
    }
  }, [isOpen, accessToken, notifications]);

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/30"
          onClick={() => setIsOpen(false)}
          aria-hidden="true"
        />
      )}
      <Dropdown isOpen={isOpen} setIsOpen={setIsOpen}>
        <DropdownTrigger
          className="grid size-12 place-items-center rounded-full border bg-gray-200 text-dark outline-none hover:text-primary focus-visible:border-primary focus-visible:text-primary dark:border-dark-4 dark:bg-dark-3 dark:text-white dark:focus-visible:border-primary"
          aria-label="View Notifications"
        >
          <span className="relative">
            <BellIcon />
            {hasUnread && (
              <span
                className={cn(
                  "absolute right-0 top-0 z-1 size-2 rounded-full bg-red-600 ring-2 ring-gray-2 dark:ring-dark-3"
                )}
              >
                <span className="absolute inset-0 -z-1 animate-ping rounded-full bg-red-600 opacity-75" />
              </span>
            )}
          </span>
        </DropdownTrigger>

        <DropdownContent
          className={cn(
            'z-50 max-w-md w-full min-w-[340px] rounded-xl shadow-2xl bg-white dark:bg-dark-2 p-4',
            'absolute right-0 mt-2 max-h-[calc(100vh-120px)] overflow-y-auto'
          )}
          align="end"
        >
          <div className="mb-3 flex items-center justify-between">
            <span className="text-lg font-semibold">Notifications</span>
            <span className="rounded bg-primary px-2 py-0.5 text-xs text-white">{unreadCount} new</span>
          </div>
          <ul className="max-h-96 overflow-y-auto divide-y divide-gray-200 dark:divide-dark-4">
            {loading ? (
              <li className="py-8 text-center text-gray-500">Loading...</li>
            ) : error ? (
              <li className="py-8 text-center text-red-500 flex flex-col items-center">
                <svg className="h-8 w-8 mb-2 text-red-400" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.5" /><path d="M12 8v4m0 4h.01" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
                <span className="text-sm font-medium">{error}</span>
              </li>
            ) : notifications.length === 0 ? (
              <li className="py-8 text-center text-gray-500">No notifications</li>
            ) : (
              notifications.map((item, index) => (
                <li
                  key={item.id || `notification-${index}-${Date.now()}`}
                  className={cn(
                    'flex items-start gap-3 py-3 px-2 rounded-lg transition hover:bg-gray-100 dark:hover:bg-dark-3',
                    !item.isRead && 'bg-blue-50 dark:bg-dark-4'
                  )}
                >
                  <Link
                    href={item.type === 'GENERAL_AUDIT_NOTIFICATION' ? '/messages' : (item.link || '#')}
                    onClick={() => setIsOpen(false)}
                    className="flex-1 min-w-0 outline-none"
                  >
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center justify-between">
                        <span className="font-medium text-dark dark:text-white truncate">{item.title}</span>
                        <span className="text-xs text-gray-400">{item.createdAt && (new Date(item.createdAt)).toLocaleString()}</span>
                      </div>
                      {item.message && (
                        <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-2">
                          {item.message}
                        </p>
                      )}
                      {item.type === 'DOCUMENT_UPDATED' && (
                        <div className="flex items-center gap-2 mt-1">
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
                            Document Update
                          </span>
                          <span className="text-xs text-blue-600 dark:text-blue-400">
                            Click to view updated document
                          </span>
                        </div>
                      )}
                      {item.type === 'DOCUMENT_REJECTION' && (
                        <div className="flex items-center gap-2 mt-1">
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200">
                            Document Rejected
                          </span>
                          <span className="text-xs text-red-600 dark:text-red-400">
                            Click to view document and resubmit
                          </span>
                        </div>
                      )}
                      {item.type === 'DOCUMENT_APPROVAL' && (
                        <div className="flex items-center gap-2 mt-1">
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
                            Document Approved
                          </span>
                          <span className="text-xs text-green-600 dark:text-green-400">
                            Click to view published document
                          </span>
                        </div>
                      )}
                    </div>
                  </Link>
                  <span className={cn(
                    'w-2 h-2 rounded-full mt-1',
                    item.isRead ? 'bg-gray-300' : 'bg-blue-500'
                  )} />
                </li>
              ))
            )}
          </ul>
          <Link
            href="/notifications"
            onClick={() => setIsOpen(false)}
            className="block mt-4 rounded-lg border border-primary p-2 text-center text-sm font-medium text-primary hover:bg-blue-50 dark:hover:bg-dark-3"
          >
            See all notifications
          </Link>
        </DropdownContent>
      </Dropdown>
    </>
  );
}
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
import { io, Socket } from "socket.io-client";
import { debounce } from "lodash";
import { toast } from "react-toastify";

interface Notification {
  id: string;
  title: string;
  message: string;
  link?: string;
  createdAt?: string;
  isRead: boolean;
  userId?: string;
  type: string;
}

export function Notification() {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const accessToken = useAuthStore((s) => s.accessToken);
  const user = useAuthStore((s) => s.user);
  const socketRef = useRef<Socket | null>(null);
  const hasFetched = useRef(false);
  const isMobile = useIsMobile();
  const notificationServiceUrl = 'https://auth-mfby.onrender.com';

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
    if (!user?.tenantId || !accessToken || !user?.id) return;

    // Disconnect previous socket if it exists
    if (socketRef.current) {
      socketRef.current.disconnect();
    }

    console.log("Socket connecting with token:", accessToken);

    if (!notificationServiceUrl) {
      console.error("NEXT_PUBLIC_NOTIFICATION_SERVICE_URL is not defined");
      return;
    }

    const socket = io(notificationServiceUrl, {
      transports: ["websocket"],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
      auth: { token: accessToken },
    });
    socketRef.current = socket;

    socket.on("connect", () => {
      console.log("WebSocket connected for user:", user.id);
      // The backend will automatically join user and tenant rooms based on JWT token
    });

    socket.on("notificationCreated", (notification: Notification) => {
      console.log("Received notification:", notification);
      
      // Show toast for document-related notifications
      if (notification.type === 'DOCUMENT_UPDATED') {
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
    });

    // Listen for document update events
    socket.on("documentUpdated", (data: any) => {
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
        isRead: false,
        userId: user.id,
        type: 'DOCUMENT_UPDATED',
      };
      
      setNotifications((prev) => {
        if (prev.some((n) => n.id === notification.id)) return prev;
        return [notification, ...prev];
      });
    });

    socket.on("connect_error", (error) => {
      console.error("WebSocket connection error:", error.message);
    });

    socket.on("disconnect", (reason) => {
      console.log("WebSocket disconnected:", reason);
    });

    socket.on("reconnect", (attempt) => {
      console.log("WebSocket reconnected after attempt:", attempt);
      // Backend will automatically rejoin rooms based on JWT token
    });

    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
  }, [user?.tenantId, user?.id, accessToken]);

  // Fetch initial notifications on mount
  useEffect(() => {
    if (!accessToken || hasFetched.current || !user?.id) return;

    setLoading(true);
    setError(null);
    fetch(`${notificationServiceUrl}/api/notifications`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    })
      .then((res) => {
        if (!res.ok) throw new Error('Failed to fetch notifications');
        return res.json();
      })
      .then((data) => {
        // Filter notifications for this user
        const userNotifications = (data.notifications || data).filter(
          (n: Notification) => !n.userId || n.userId === user.id
        );
        
        // Ensure all notifications have unique IDs
        const notificationsWithIds = userNotifications.map((n: Notification, index: number) => ({
          ...n,
          id: n.id || `notification-${Date.now()}-${index}-${Math.random()}`
        }));
        
        setNotifications(notificationsWithIds);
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
      fetch(`${notificationServiceUrl}/api/notifications/read`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ notificationIds: unreadIds }),
      })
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
            'absolute right-0 mt-2'
          )}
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
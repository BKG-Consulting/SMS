"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/context/auth-context";
import { Message as MessageIcon } from "@/components/Layouts/sidebar/icons";
import { formatMessageTime } from "@/lib/format-message-time";

interface Notification {
  id: string;
  title: string;
  message: string;
  link?: string;
  createdAt?: string;
  isRead: boolean;
}

export default function MessagesPage() {
  const { user, token } = useAuth();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!user?.id || !token) return;
    setLoading(true);
    fetch(`${process.env.NEXT_PUBLIC_NOTIFICATION_SERVICE_URL}/api/notifications?userId=${user.id}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then((data) => {
        setNotifications(data.notifications || data || []);
      })
      .catch(() => setNotifications([]))
      .finally(() => setLoading(false));
  }, [user?.id, token]);

  return (
    <div className="max-w-2xl mx-auto py-8 px-4">
      <div className="flex items-center gap-3 mb-6">
        <MessageIcon className="h-7 w-7 text-primary" />
        <h1 className="text-2xl font-bold">Messages</h1>
      </div>
      {loading ? (
        <div className="text-center text-gray-500 py-12">Loading...</div>
      ) : notifications.length === 0 ? (
        <div className="text-center text-gray-500 py-12">No messages yet.</div>
      ) : (
        <ul className="space-y-4">
          {notifications.map((n) => (
            <li
              key={n.id}
              className={`rounded-lg border p-4 shadow-sm flex flex-col gap-1 transition bg-white dark:bg-dark-2 ${n.isRead ? "opacity-70" : "bg-blue-50 border-blue-200"}`}
            >
              <div className="flex items-center gap-2">
                <span className={`inline-block w-2 h-2 rounded-full ${n.isRead ? "bg-gray-300" : "bg-blue-500"}`}></span>
                <span className="font-semibold text-lg text-gray-900 dark:text-white">{n.title}</span>
                <span className="ml-auto text-xs text-gray-500">{n.createdAt ? formatMessageTime(n.createdAt) : ""}</span>
              </div>
              <div className="text-gray-700 dark:text-gray-200 text-sm mt-1">{n.message}</div>
              {n.link && (
                <a
                  href={n.link}
                  className="text-primary text-xs mt-2 underline hover:text-blue-700"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  View Details
                </a>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
} 
import React from "react";
import { Message } from "./types";
import GeneralAuditNotificationView from "./GeneralAuditNotificationView";

interface MessageListProps {
  messages: Message[];
  currentUserId: string;
  formatTime: (ts: string) => string;
  messagesEndRef: React.RefObject<HTMLDivElement | null>;
  onMessageClick?: (conversation: any) => void;
}

const MessageList: React.FC<MessageListProps> = ({ messages, currentUserId, formatTime, messagesEndRef, onMessageClick }) => (
  <div className="space-y-4">
    {messages.length === 0 ? (
      <div className="text-gray-500 text-center py-8">No messages yet.</div>
    ) : (
      messages.map((msg, idx) => (
        <div
          key={msg.id}
          className={msg.senderId === currentUserId ? "flex justify-end" : "flex justify-start"}
          onClick={() => onMessageClick && onMessageClick(msg)}
          style={{ cursor: onMessageClick ? 'pointer' : undefined }}
        >
          <div className="max-w-full sm:max-w-xl md:max-w-2xl">
            <div className="bg-gray-100 dark:bg-gray-700 rounded-lg p-4">
              {msg.type === 'GENERAL_AUDIT_NOTIFICATION' ? (
                <GeneralAuditNotificationView metadata={msg.metadata} />
              ) : (
                <div>
                  <div className="font-medium text-sm text-gray-900 dark:text-white mb-2">
                    {msg.subject}
                  </div>
                  <div className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-line break-words">
                    {msg.body}
                  </div>
                </div>
              )}
              <div className="text-xs text-gray-500 mt-2">
                {formatTime(msg.timestamp)}
              </div>
            </div>
          </div>
        </div>
      ))
    )}
    <div ref={messagesEndRef} />
  </div>
);

export default MessageList; 
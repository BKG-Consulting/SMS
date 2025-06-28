import React from "react";
import ChatHeader from "./ChatHeader";
import MessageList from "./MessageList";
import MessageInput from "./MessageInput";
import { Conversation, Message } from "./types";
import Link from "next/link";
import { Conversation as ConversationType } from "@/types/conversation";

interface ChatWindowProps {
  selectedConversation: ConversationType | null;
  formatTime: (ts: string) => string;
  messagesEndRef: React.RefObject<HTMLDivElement | null>;
  messageInputValue: string;
  onMessageInputChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => void;
  onSendMessage: () => void;
  loading?: boolean;
  currentUserId: string;
  messages: Message[];
  onBack?: () => void;
}

const ChatWindow: React.FC<ChatWindowProps> = ({
  selectedConversation,
  formatTime,
  messagesEndRef,
  messageInputValue,
  onMessageInputChange,
  onSendMessage,
  loading,
  currentUserId,
  messages,
  onBack
}) => {
  if (!selectedConversation) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center">
          <span className="h-16 w-16 text-gray-300 mx-auto mb-4">💬</span>
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
            Select a conversation
          </h3>
          <p className="text-gray-500">
            Choose a conversation from the sidebar to start messaging
          </p>
        </div>
      </div>
    );
  }

  const isSystemMessage =
    selectedConversation.subject?.startsWith("Team Appointment:") ||
    selectedConversation.type === "GENERAL_AUDIT_NOTIFICATION" ||
    selectedConversation.metadata?.role === "TEAM_LEADER" ||
    selectedConversation.metadata?.role === "TEAM_MEMBER";

  return (
    <div className="relative flex flex-col h-full">
      {/* View Audit Button if link exists */}
      {selectedConversation.metadata?.link && (
        <div className="mb-4">
          <Link href={selectedConversation.metadata.link}>
            <a className="inline-block px-4 py-2 bg-primary text-white rounded hover:bg-primary/90 transition">
              View Audit
            </a>
          </Link>
        </div>
      )}
      {onBack && (
        <button onClick={onBack} className="mb-2 px-3 py-1 bg-gray-200 rounded">Back to Inbox</button>
      )}
      <ChatHeader conversation={selectedConversation} />
      <div className="flex-1 flex flex-col">
        <div className="flex-1 p-4 overflow-y-auto">
          <MessageList
            messages={messages}
            currentUserId={currentUserId}
            formatTime={formatTime}
            messagesEndRef={messagesEndRef}
          />
        </div>
        <div className="p-4 border-t border-gray-200 dark:border-gray-700">
          {!isSystemMessage && (
            <MessageInput
              value={messageInputValue}
              onChange={onMessageInputChange}
              onSend={onSendMessage}
              loading={loading}
            />
          )}
        </div>
      </div>
    </div>
  );
};

export default ChatWindow; 
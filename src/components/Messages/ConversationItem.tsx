import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Bell } from "lucide-react";
import { cn } from "@/lib/utils";
import React from "react";
import { Conversation } from "./types";

interface ConversationItemProps {
  conversation: Conversation;
  selected: boolean;
  onClick: () => void;
  formatTime: (ts: string) => string;
}

const ConversationItem: React.FC<ConversationItemProps> = ({ conversation, selected, onClick, formatTime }) => (
  <div
    className={cn(
      "flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-colors",
      selected
        ? "bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800"
        : "hover:bg-gray-50 dark:hover:bg-gray-700"
    )}
    onClick={onClick}
  >
    <div className="relative">
      <Avatar className="h-10 w-10">
        <AvatarImage src={conversation.participants[0]?.avatar} />
        <AvatarFallback className="bg-blue-100 text-blue-600">
          {conversation.lastMessage.type === 'GENERAL_AUDIT_NOTIFICATION' ? (
            <Bell className="h-5 w-5" />
          ) : (
            <>
              {conversation.participants[0]?.firstName?.charAt(0)}{conversation.participants[0]?.lastName?.charAt(0)}
            </>
          )}
        </AvatarFallback>
      </Avatar>
      {conversation.participants[0]?.isOnline && (
        <div className="absolute -bottom-1 -right-1 h-3 w-3 bg-green-500 rounded-full border-2 border-white dark:border-gray-800" />
      )}
    </div>
    <div className="flex-1 min-w-0">
      <div className="flex items-center justify-between">
        <p className="font-medium text-sm text-gray-900 dark:text-white truncate">
          {conversation.lastMessage.type === 'GENERAL_AUDIT_NOTIFICATION' 
            ? 'General Audit Notification'
            : conversation.isGroup 
              ? conversation.groupName || `${conversation.participants.length} people`
              : `${conversation.participants[0]?.firstName} ${conversation.participants[0]?.lastName}`
          }
        </p>
        <span className="text-xs text-gray-500">
          {formatTime(conversation.lastMessage.timestamp)}
        </span>
      </div>
      <div className="flex items-center justify-between mt-1">
        <p className="text-sm text-gray-600 dark:text-gray-400 truncate">
          {conversation.lastMessage.type === 'GENERAL_AUDIT_NOTIFICATION'
            ? 'Audit notification from Management Representative'
            : conversation.lastMessage.subject || conversation.lastMessage.preview
          }
        </p>
        {conversation.unreadCount > 0 && (
          <Badge variant="destructive" className="ml-2 text-xs">
            {conversation.unreadCount}
          </Badge>
        )}
      </div>
    </div>
  </div>
);

export default ConversationItem; 
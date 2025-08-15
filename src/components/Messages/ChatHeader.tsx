import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { MoreVertical, Bell } from "lucide-react";
import React from "react";
import { Conversation } from "./types";

interface ChatHeaderProps {
  conversation: Conversation;
}

const ChatHeader: React.FC<ChatHeaderProps> = ({ conversation }) => (
  <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
    <div className="flex items-center gap-3">
      <Avatar className="h-10 w-10">
        <AvatarImage src={conversation.participants[0]?.avatar} />
        <AvatarFallback className="bg-blue-100 text-blue-600">
          {conversation.lastMessage?.type === 'GENERAL_AUDIT_NOTIFICATION' ? (
            <Bell className="h-5 w-5" />
          ) : (
            <>
              {conversation.participants[0]?.firstName?.charAt(0)}{conversation.participants[0]?.lastName?.charAt(0)}
            </>
          )}
        </AvatarFallback>
      </Avatar>
      <div>
        <h3 className="font-semibold text-gray-900 dark:text-white">
          {conversation.lastMessage?.type === 'GENERAL_AUDIT_NOTIFICATION' 
            ? 'General Audit Notification'
            : conversation.isGroup 
              ? conversation.groupName || `${conversation.participants.length} people`
              : `${conversation.participants[0]?.firstName} ${conversation.participants[0]?.lastName}`
          }
        </h3>
        <p className="text-sm text-gray-500">
          {conversation.participants[0]?.email}
        </p>
      </div>
    </div>
    <div className="flex items-center gap-2">
      <Button variant="ghost" size="sm">
        <MoreVertical className="h-4 w-4" />
      </Button>
    </div>
  </div>
);

export default ChatHeader; 
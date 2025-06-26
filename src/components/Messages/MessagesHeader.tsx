import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MessageSquare, Plus, RefreshCw } from "lucide-react";
import React from "react";

interface MessagesHeaderProps {
  unreadCount: number;
  onRefresh: () => void;
  onCompose: () => void;
}

const MessagesHeader: React.FC<MessagesHeaderProps> = ({ unreadCount, onRefresh, onCompose }) => (
  <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
    <div className="flex items-center gap-4">
      <div className="flex items-center gap-3">
        <MessageSquare className="h-6 w-6 text-blue-600" />
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Messages</h1>
      </div>
      <Badge variant="secondary" className="ml-2">
        {unreadCount} unread
      </Badge>
    </div>
    <div className="flex items-center gap-3">
      <Button
        variant="outline"
        size="sm"
        onClick={onRefresh}
      >
        <RefreshCw className="h-4 w-4 mr-2" />
        Refresh
      </Button>
      <Button
        onClick={onCompose}
        className="bg-blue-600 hover:bg-blue-700"
      >
        <Plus className="h-4 w-4 mr-2" />
        New Message
      </Button>
    </div>
  </div>
);

export default MessagesHeader; 
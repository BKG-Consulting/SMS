import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { MessageSquare, Bell, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import React from "react";
import ConversationItem from "./ConversationItem";
import { Conversation } from "./types";

interface ConversationsSidebarProps {
  conversations: Conversation[];
  selectedConversation: Conversation | null;
  setSelectedConversation: (c: Conversation) => void;
  search: string;
  setSearch: (s: string) => void;
  formatTime: (ts: string) => string;
}

const ConversationsSidebar: React.FC<ConversationsSidebarProps> = ({ conversations, selectedConversation, setSelectedConversation, search, setSearch, formatTime }) => (
  <div className="w-80 border-r border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 flex flex-col">
    {/* Search */}
    <div className="p-4 border-b border-gray-200 dark:border-gray-700">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
        <Input
          placeholder="Search conversations..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-10"
        />
      </div>
    </div>
    {/* Conversations List */}
    <ScrollArea className="flex-1">
      <div className="p-2">
        {conversations.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <MessageSquare className="h-12 w-12 mx-auto mb-4 text-gray-300" />
            <p>No conversations found</p>
          </div>
        ) : (
          conversations.map((conversation) => (
            <ConversationItem
              key={conversation.id}
              conversation={conversation}
              selected={selectedConversation?.id === conversation.id}
              onClick={() => setSelectedConversation(conversation)}
              formatTime={formatTime}
            />
          ))
        )}
      </div>
    </ScrollArea>
  </div>
);

export default ConversationsSidebar; 
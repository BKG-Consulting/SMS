import React from "react";
import { Message } from "./types";
import GeneralAuditNotificationView from "./GeneralAuditNotificationView";
import PlanningMeetingNotificationView from "./PlanningMeetingNotificationView";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";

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
      messages.map((msg, idx) => {
        const isTeamAppointment =
          msg.subject?.startsWith("Team Appointment:") ||
          msg.metadata?.role === "TEAM_LEADER" ||
          msg.metadata?.role === "TEAM_MEMBER";
        
        const isPlanningMeeting = msg.metadata?.type === 'PLANNING_MEETING_NOTIFICATION';
        
        return (
          <div
            key={msg.id}
            className={`flex items-center px-4 py-3 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800 ${currentUserId === msg.senderId ? "justify-end" : "justify-start"}`}
            onClick={() => {
              if (msg.metadata?.link) {
                // Use Next.js router to navigate
                window.location.href = msg.metadata.link;
              } else {
                onMessageClick && onMessageClick(msg);
              }
            }}
            style={{ cursor: onMessageClick ? 'pointer' : undefined }}
          >
            <div className="max-w-full sm:max-w-xl md:max-w-2xl">
              <div className="bg-gray-100 dark:bg-gray-700 rounded-lg p-4">
                {msg.metadata?.type === 'GENERAL_AUDIT_NOTIFICATION' ? (
                  <GeneralAuditNotificationView metadata={msg.metadata} />
                ) : isPlanningMeeting ? (
                  <PlanningMeetingNotificationView metadata={msg.metadata} />
                ) : (
                  <div>
                    <div className="flex items-center gap-2">
                      <span className={`font-medium ${msg.unread ? "text-primary" : "text-gray-900 dark:text-white"}`}>
                        {msg.metadata?.link ? (
                          <Link href={msg.metadata.link} className="underline hover:text-blue-600">
                            {msg.subject}
                          </Link>
                        ) : (
                          msg.subject
                        )}
                      </span>
                      {isTeamAppointment && (
                        <Badge variant="outline" className="ml-2 text-xs">Team Appointment</Badge>
                      )}
                      {isPlanningMeeting && (
                        <Badge variant="outline" className="ml-2 text-xs bg-green-100 text-green-800 border-green-300">Planning Meeting</Badge>
                      )}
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
            {msg.unread && <span className="ml-2 w-2 h-2 rounded-full bg-primary" />}
          </div>
        );
      })
    )}
    <div ref={messagesEndRef} />
  </div>
);

export default MessageList; 
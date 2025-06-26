"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { 
  X, 
  Send, 
  Paperclip, 
  User, 
  Trash2
} from "lucide-react";
import { cn } from "@/lib/utils";

interface ComposeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSend: (message: ComposeMessage) => void;
  replyTo?: {
    messageId: string;
    subject: string;
    from: string;
  };
}

export interface ComposeMessage {
  to: string[];
  subject: string;
  body: string;
  attachments: File[];
}

export function ComposeModal({ isOpen, onClose, onSend, replyTo }: ComposeModalProps) {
  const [message, setMessage] = useState<ComposeMessage>({
    to: [],
    subject: replyTo ? `Re: ${replyTo.subject}` : "",
    body: replyTo ? `\n\n--- Original Message ---\nFrom: ${replyTo.from}\nSubject: ${replyTo.subject}\n` : "",
    attachments: [],
  });

  const [newRecipient, setNewRecipient] = useState("");

  const addRecipient = (email: string) => {
    if (email.trim() && !message.to.includes(email.trim())) {
      setMessage(prev => ({
        ...prev,
        to: [...prev.to, email.trim()]
      }));
      setNewRecipient("");
    }
  };

  const removeRecipient = (email: string) => {
    setMessage(prev => ({
      ...prev,
      to: prev.to.filter(e => e !== email)
    }));
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    setMessage(prev => ({
      ...prev,
      attachments: [...prev.attachments, ...files]
    }));
  };

  const removeAttachment = (index: number) => {
    setMessage(prev => ({
      ...prev,
      attachments: prev.attachments.filter((_, i) => i !== index)
    }));
  };

  const handleSend = () => {
    if (message.to.length === 0 || !message.subject.trim() || !message.body.trim()) {
      return;
    }
    onSend(message);
    onClose();
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      addRecipient(newRecipient);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white dark:bg-gray-900 rounded-lg shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
            {replyTo ? "Reply" : "New Message"}
          </h2>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X className="h-5 w-5" />
          </Button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Recipients */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              To
            </label>
            <div className="flex flex-wrap gap-2 p-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-800">
              {message.to.map((email, index) => (
                <Badge key={index} variant="secondary" className="flex items-center gap-1">
                  <User className="h-3 w-3" />
                  {email}
                  <button
                    onClick={() => removeRecipient(email)}
                    className="ml-1 hover:text-red-500"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              ))}
              <input
                type="email"
                value={newRecipient}
                onChange={(e) => setNewRecipient(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Add recipient..."
                className="flex-1 min-w-0 bg-transparent border-none outline-none text-sm"
              />
            </div>
          </div>

          {/* Subject */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Subject
            </label>
            <Input
              value={message.subject}
              onChange={(e) => setMessage(prev => ({ ...prev, subject: e.target.value }))}
              placeholder="Enter subject..."
              className="w-full"
            />
          </div>

          {/* Attachments */}
          {message.attachments.length > 0 && (
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Attachments
              </label>
              <div className="space-y-2">
                {message.attachments.map((file, index) => (
                  <div key={index} className="flex items-center gap-2 p-2 bg-gray-50 dark:bg-gray-800 rounded">
                    <Paperclip className="h-4 w-4 text-gray-400" />
                    <span className="text-sm text-gray-600 dark:text-gray-400 flex-1">
                      {file.name}
                    </span>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => removeAttachment(index)}
                      className="text-red-500 hover:text-red-700"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Message Body */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Message
            </label>
            <Textarea
              value={message.body}
              onChange={(e) => setMessage(prev => ({ ...prev, body: e.target.value }))}
              placeholder="Type your message..."
              rows={8}
              className="w-full resize-none"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between p-4 border-t border-gray-200 dark:border-gray-700">
          <div className="flex items-center gap-2">
            <input
              type="file"
              multiple
              onChange={handleFileUpload}
              className="hidden"
              id="file-upload"
            />
            <label htmlFor="file-upload">
              <Button variant="outline" size="sm" className="cursor-pointer">
                <Paperclip className="h-4 w-4 mr-2" />
                Attach
              </Button>
            </label>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button
              onClick={handleSend}
              disabled={message.to.length === 0 || !message.subject.trim() || !message.body.trim()}
              className="flex items-center gap-2"
            >
              <Send className="h-4 w-4" />
              Send
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
} 
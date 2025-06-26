import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Send as SendIcon } from "lucide-react";
import React from "react";

interface MessageInputProps {
  value: string;
  onChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => void;
  onSend: () => void;
  loading?: boolean;
}

const MessageInput: React.FC<MessageInputProps> = ({ value, onChange, onSend, loading }) => (
  <div className="flex items-end gap-2">
    <div className="flex-1">
      <Textarea
        placeholder="Type a message..."
        className="min-h-[60px] resize-none"
        rows={2}
        value={value}
        onChange={onChange}
        disabled={loading}
      />
    </div>
    <Button size="sm" className="bg-blue-600 hover:bg-blue-700" onClick={onSend} disabled={loading || !value.trim()}>
      <SendIcon className="h-4 w-4" />
    </Button>
  </div>
);

export default MessageInput; 
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Paperclip, Send, X } from "lucide-react";
import React from "react";

interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  avatar?: string;
}

interface ComposeData {
  to: User[];
  subject: string;
  body: string;
  attachments: File[];
}

interface ComposeModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  composeData: ComposeData;
  setComposeData: (data: ComposeData) => void;
  filteredUsers: User[];
  userSearchQuery: string;
  setUserSearchQuery: (q: string) => void;
  showUserSearch: boolean;
  setShowUserSearch: (b: boolean) => void;
  handleComposeSubmit: () => void;
  handleFileUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  removeAttachment: (index: number) => void;
  loading?: boolean;
}

const ComposeModal: React.FC<ComposeModalProps> = ({
  open,
  onOpenChange,
  composeData,
  setComposeData,
  filteredUsers,
  userSearchQuery,
  setUserSearchQuery,
  showUserSearch,
  setShowUserSearch,
  handleComposeSubmit,
  handleFileUpload,
  removeAttachment,
  loading = false,
}) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className="max-w-2xl">
      <DialogHeader>
        <DialogTitle>New Message</DialogTitle>
      </DialogHeader>
      <div className="space-y-4">
        <div>
          <label className="text-sm font-medium">To:</label>
          <div className="relative">
            <Input
              placeholder="Search users..."
              value={userSearchQuery}
              onChange={(e) => setUserSearchQuery(e.target.value)}
              onFocus={() => setShowUserSearch(true)}
            />
            {showUserSearch && (
              <div className="absolute top-full left-0 right-0 bg-white border rounded-md shadow-lg max-h-48 overflow-y-auto z-10">
                {filteredUsers.map((user) => (
                  <div
                    key={user.id}
                    className="p-2 hover:bg-gray-100 cursor-pointer"
                    onClick={() => {
                      setComposeData({
                        ...composeData,
                        to: [...composeData.to, user],
                      });
                      setUserSearchQuery("");
                      setShowUserSearch(false);
                    }}
                  >
                    <div className="flex items-center gap-2">
                      <Avatar className="h-6 w-6">
                        <AvatarImage src={user.avatar} />
                        <AvatarFallback>
                          {user.firstName?.charAt(0)}{user.lastName?.charAt(0)}
                        </AvatarFallback>
                      </Avatar>
                      <span className="text-sm">
                        {user.firstName} {user.lastName} ({user.email})
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          {composeData.to.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-2">
              {composeData.to.map((user, index) => (
                <Badge key={user.id} variant="secondary" className="flex items-center gap-1">
                  {user.firstName} {user.lastName}
                  <button
                    onClick={() => setComposeData({
                      ...composeData,
                      to: composeData.to.filter((_, i) => i !== index),
                    })}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              ))}
            </div>
          )}
        </div>
        <div>
          <label className="text-sm font-medium">Subject:</label>
          <Input
            value={composeData.subject}
            onChange={(e) => setComposeData({ ...composeData, subject: e.target.value })}
            placeholder="Enter subject..."
          />
        </div>
        <div>
          <label className="text-sm font-medium">Message:</label>
          <Textarea
            value={composeData.body}
            onChange={(e) => setComposeData({ ...composeData, body: e.target.value })}
            placeholder="Type your message..."
            rows={6}
          />
        </div>
        <div>
          <label className="text-sm font-medium">Attachments:</label>
          <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center">
            <input
              type="file"
              multiple
              onChange={handleFileUpload}
              className="hidden"
              id="file-upload"
            />
            <label htmlFor="file-upload" className="cursor-pointer">
              <Paperclip className="h-8 w-8 text-gray-400 mx-auto mb-2" />
              <p className="text-sm text-gray-600">Click to upload files</p>
            </label>
          </div>
          {composeData.attachments.length > 0 && (
            <div className="mt-2 space-y-2">
              {composeData.attachments.map((file, index) => (
                <div key={index} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                  <span className="text-sm">{file.name}</span>
                  <button
                    onClick={() => removeAttachment(index)}
                    className="text-red-500 hover:text-red-700"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      <DialogFooter>
        <button type="button" className="btn btn-outline" onClick={() => onOpenChange(false)}>
          Cancel
        </button>
        <button type="button" className="btn btn-primary flex items-center" onClick={handleComposeSubmit} disabled={loading}>
          <Send className="h-4 w-4 mr-2" />
          {loading ? "Sending..." : "Send Message"}
        </button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
);

export default ComposeModal; 
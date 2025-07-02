import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import React from "react";

interface DeclineProgramDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  declineComment: string;
  setDeclineComment: (val: string) => void;
  isDeclining: boolean;
  onDecline: () => void;
}

export const DeclineProgramDialog: React.FC<DeclineProgramDialogProps> = ({
  open,
  onOpenChange,
  declineComment,
  setDeclineComment,
  isDeclining,
  onDecline,
}) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className="max-w-md">
      <DialogHeader>
        <DialogTitle>Decline Audit Program</DialogTitle>
        <DialogDescription>
          Please provide a reason for declining this program.
        </DialogDescription>
      </DialogHeader>
      <Textarea
        value={declineComment}
        onChange={e => setDeclineComment(e.target.value)}
        placeholder="Enter rejection reason"
        className="min-h-[80px]"
        disabled={isDeclining}
      />
      <DialogFooter>
        <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isDeclining}>
          Cancel
        </Button>
        <Button
          variant="destructive"
          onClick={onDecline}
          disabled={isDeclining || !declineComment.trim()}
        >
          {isDeclining ? "Declining..." : "Decline"}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
); 
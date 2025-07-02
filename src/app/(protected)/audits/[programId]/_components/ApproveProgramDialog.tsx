import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { CheckCircle } from "lucide-react";
import React from "react";

interface ApproveProgramDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  approvalComment: string;
  setApprovalComment: (val: string) => void;
  isApproving: boolean;
  onApprove: () => void;
}

export const ApproveProgramDialog: React.FC<ApproveProgramDialogProps> = ({
  open,
  onOpenChange,
  approvalComment,
  setApprovalComment,
  isApproving,
  onApprove,
}) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className="max-w-md">
      <DialogHeader>
        <DialogTitle>Approve Audit Program</DialogTitle>
        <DialogDescription>
          Please provide an approval comment (optional).
        </DialogDescription>
      </DialogHeader>
      <Textarea
        value={approvalComment}
        onChange={e => setApprovalComment(e.target.value)}
        placeholder="Enter approval comment (optional)"
        className="min-h-[80px]"
        disabled={isApproving}
      />
      <DialogFooter>
        <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isApproving}>
          Cancel
        </Button>
        <Button onClick={onApprove} disabled={isApproving}>
          {isApproving ? (
            <>
              <CheckCircle className="mr-2 h-4 w-4 animate-spin" />
              Approving...
            </>
          ) : (
            <>
              <CheckCircle className="mr-2 h-4 w-4" />
              Approve
            </>
          )}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
); 
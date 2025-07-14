import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { CheckCircle, AlertTriangle } from "lucide-react";

interface ApprovalBannerProps {
  onApprove: () => void;
  onDecline: () => void;
}

export const ApprovalBanner: React.FC<ApprovalBannerProps> = ({
  onApprove,
  onDecline,
}) => (
  <Card className="border-[#EF8201]/20 bg-gradient-to-r from-[#EF8201]/5 to-[#00A79D]/5 backdrop-blur-sm rounded-xl mb-6">
    <CardContent className="pt-6 flex gap-4 items-center">
      <div className="w-12 h-12 bg-[#EF8201]/20 rounded-full flex items-center justify-center">
        <CheckCircle className="h-6 w-6 text-[#EF8201]" />
      </div>
      <div className="flex-1">
        <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
          Program Review Required
        </h3>
        <p className="text-slate-600 dark:text-slate-400">
          This audit program is under review and requires your approval or rejection.
        </p>
      </div>
      <div className="flex items-center gap-3">
        <Button 
          onClick={onApprove}
          className="flex items-center gap-2 bg-[#00A79D] hover:bg-[#00A79D]/90 text-white"
        >
          <CheckCircle className="h-4 w-4" />
          Approve Program
        </Button>
        <Button 
          variant="outline"
          onClick={onDecline}
          className="flex items-center gap-2 border-[#EF8201] text-[#EF8201] hover:bg-[#EF8201]/10"
        >
          <AlertTriangle className="h-4 w-4" />
          Decline Program
        </Button>
      </div>
    </CardContent>
  </Card>
); 
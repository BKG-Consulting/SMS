import { Button } from "@/components/ui/button";
import { AlertTriangle } from "lucide-react";

interface PendingAppointmentBannerProps {
  onRespondNow: () => void;
}

export const PendingAppointmentBanner: React.FC<PendingAppointmentBannerProps> = ({
  onRespondNow,
}) => (
  <div className="flex items-center gap-3 bg-gradient-to-r from-[#00A79D]/10 to-[#EF8201]/10 border border-[#00A79D]/20 rounded-xl px-4 py-3 mb-6">
    <div className="w-10 h-10 bg-[#00A79D]/20 rounded-full flex items-center justify-center">
      <AlertTriangle className="h-5 w-5 text-[#00A79D]" />
    </div>
    <div className="flex-1">
      <span className="text-[#00A79D] font-medium">
        You have a pending team invitation. Please respond in the <b>Team</b> tab.
      </span>
    </div>
    <Button
      size="sm"
      onClick={onRespondNow}
      className="bg-[#00A79D] hover:bg-[#00A79D]/90 text-white"
    >
      Respond Now
    </Button>
  </div>
); 
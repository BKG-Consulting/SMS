import { Card, CardContent } from "@/components/ui/card";
import { Loader2 } from "lucide-react";

interface LoadingStateProps {
  message?: string;
}

export const LoadingState: React.FC<LoadingStateProps> = ({ 
  message = "Loading Audit Details..." 
}) => (
  <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
    <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
      <Card className="border border-slate-200/60 shadow-sm bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm rounded-xl">
        <CardContent className="flex items-center justify-center py-16">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 border-2 border-slate-300 border-t-[#00A79D] dark:border-slate-600 dark:border-t-[#00A79D] rounded-full animate-spin" />
            <span className="text-slate-600 dark:text-slate-400 font-medium">{message}</span>
          </div>
        </CardContent>
      </Card>
    </div>
  </div>
); 
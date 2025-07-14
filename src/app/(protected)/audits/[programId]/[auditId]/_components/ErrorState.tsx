import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AlertTriangle, ArrowLeft, RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";

interface ErrorStateProps {
  title: string;
  message: string;
  onRetry?: () => void;
  showBackButton?: boolean;
  backUrl?: string;
}

export const ErrorState: React.FC<ErrorStateProps> = ({ 
  title, 
  message, 
  onRetry, 
  showBackButton = true,
  backUrl = "/audits"
}) => {
  const router = useRouter();

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
      <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        <Card className="border border-red-200/60 shadow-sm bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm rounded-xl">
          <CardContent className="flex flex-col items-center justify-center py-16">
            <div className="flex flex-col items-center text-center space-y-4">
              <div className="w-16 h-16 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center">
                <AlertTriangle className="h-8 w-8 text-red-600 dark:text-red-400" />
              </div>
              <div className="space-y-2">
                <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">{title}</h2>
                <p className="text-slate-600 dark:text-slate-400 max-w-md">{message}</p>
              </div>
              <div className="flex items-center gap-3 pt-4">
                {onRetry && (
                  <Button
                    onClick={onRetry}
                    className="flex items-center gap-2 bg-[#00A79D] hover:bg-[#00A79D]/90 text-white"
                  >
                    <RefreshCw className="h-4 w-4" />
                    Try Again
                  </Button>
                )}
                {showBackButton && (
                  <Button
                    variant="outline"
                    onClick={() => router.push(backUrl)}
                    className="flex items-center gap-2 border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    Back to Audits
                  </Button>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}; 
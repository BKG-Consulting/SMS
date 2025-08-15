// src/components/ProgramActions.tsx
"use client";

import { Eye, Send, Archive } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/context/auth-context";
import { handleView, submitForApproval, archiveProgram } from "@/utils/programActions";
import { useRouter } from "next/navigation";

interface ProgramActionsProps {
  programId: string;
  status: string;
  onArchive: (id: string) => void;
  setConfirmArchive: (id: string | null) => void;
}

export function ProgramActions({ programId, status, onArchive, setConfirmArchive }: ProgramActionsProps) {
  const { token } = useAuth();
  const router = useRouter();

  const handleSubmit = () => {
    if (!token) {
      console.error("Authentication token not available");
      return;
    }
    return submitForApproval(programId, token).then(() => onArchive(programId));
  };
  
  const handleArchiveConfirm = () => {
    if (!token) {
      console.error("Authentication token not available");
      return;
    }
    return archiveProgram(programId, token).then(() => onArchive(programId));
  };

  return (
    <TooltipProvider>
      <div className="flex items-center gap-3">
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => handleView(programId, router)}
              className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
            >
              <Eye className="h-5 w-5" />
            </Button>
          </TooltipTrigger>
          <TooltipContent className="bg-gray-800 text-white dark:bg-gray-200 dark:text-gray-900">
            View Program
          </TooltipContent>
        </Tooltip>
        {status === "DRAFT" && (
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                onClick={handleSubmit}
                className="text-yellow-600 hover:text-yellow-800 dark:text-yellow-400 dark:hover:text-yellow-300"
              >
                <Send className="h-5 w-5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent className="bg-gray-800 text-white dark:bg-gray-200 dark:text-gray-900">
              Submit for Approval
            </TooltipContent>
          </Tooltip>
        )}
        {status !== "REJECTED" && (
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setConfirmArchive(programId)}
                className="text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200"
              >
                <Archive className="h-5 w-5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent className="bg-gray-800 text-white dark:bg-gray-200 dark:text-gray-900">
              Archive Program
            </TooltipContent>
          </Tooltip>
        )}
      </div>
    </TooltipProvider>
  );
}
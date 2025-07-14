import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  ArrowLeft, 
  Edit, 
  Trash2, 
  Play,
  Loader2
} from "lucide-react";
import { useRouter } from "next/navigation";
import { Audit, AuditProgram, RolePermissions } from "@/types/common";

interface AuditHeaderProps {
  audit: Audit;
  program: AuditProgram;
  userPermissions: RolePermissions;
  isDeleting: boolean;
  onDelete: () => void;
  onEdit: () => void;
  onStartExecution: () => void;
}

export const AuditHeader: React.FC<AuditHeaderProps> = ({
  audit,
  program,
  userPermissions,
  isDeleting,
  onDelete,
  onEdit,
  onStartExecution,
}) => {
  const router = useRouter();

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'DRAFT':
        return 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200';
      case 'OPEN':
        return 'bg-[#00A79D] text-white';
      case 'IN_PROGRESS':
        return 'bg-[#EF8201] text-white';
      case 'COMPLETED':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
      case 'CANCELLED':
        return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
      default:
        return 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200';
    }
  };

  const getProgramStatusColor = (status: string) => {
    switch (status) {
      case 'DRAFT':
        return 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200';
      case 'UNDER_REVIEW':
        return 'bg-[#EF8201] text-white';
      case 'APPROVED':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
      case 'REJECTED':
        return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
      default:
        return 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200';
    }
  };

  return (
    <div className="flex items-center justify-between bg-white dark:bg-slate-900 border-b border-slate-200/60 dark:border-slate-700/60 px-6 py-4 rounded-t-xl">
      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => router.push(`/audits/${program.id}`)}
          className="flex items-center gap-2 text-slate-600 hover:text-slate-800 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-200 dark:hover:bg-slate-800"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Program
        </Button>
        <div className="border-l border-slate-300 dark:border-slate-600 h-8" />
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            Audit #{String(audit.auditNo || '')} - {audit.type.replace(/_/g, ' ')}
          </h1>
          <div className="flex items-center gap-3 mt-2">
            <Badge className={getStatusColor(audit.status)}>
              {audit.status}
            </Badge>
            <span className="text-sm text-slate-500 dark:text-slate-400">
              Program: {program.title}
            </span>
            <Badge className={getProgramStatusColor(program.status)}>
              {program.status}
            </Badge>
          </div>
        </div>
      </div>
      
      <div className="flex items-center gap-2">
       
        
        {userPermissions.canEditAudit && (
          <Button
            onClick={onEdit}
            variant="outline"
            className="flex items-center gap-2 border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <Edit className="h-4 w-4" />
            Edit Audit
          </Button>
        )}
        
        {/* Delete Button */}
        {userPermissions.canEditAudit && (
          <Button
            variant="destructive"
            onClick={onDelete}
            disabled={isDeleting}
            className="flex items-center gap-2"
          >
            {isDeleting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Trash2 className="h-4 w-4" />
            )}
            {isDeleting ? "Deleting..." : "Delete Audit"}
          </Button>
        )}
      </div>
    </div>
  );
}; 
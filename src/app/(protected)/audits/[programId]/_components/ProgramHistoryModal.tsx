import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription, DialogClose } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useAuthStore } from "@/store/authStore";

interface ProgramHistoryModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  programId: string;
}

const ProgramHistoryModal = ({ open, onOpenChange, programId }: ProgramHistoryModalProps) => {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const accessToken = useAuthStore(state => state.accessToken);

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    setError(null);
    fetch(`https://dualdauth.onrender.com/api/audit-programs/${programId}/history`, {
      credentials: 'include',
      headers: {
        'Accept': 'application/json',
        ...(accessToken ? { 'Authorization': `Bearer ${accessToken}` } : {}),
      },
    })
      .then(res => res.json())
      .then(data => {
        setLogs(data.logs || []);
        setLoading(false);
      })
      .catch(err => {
        setError('Failed to load history');
        setLoading(false);
      });
  }, [open, programId, accessToken]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Program & Audit History</DialogTitle>
          <DialogDescription>All significant actions for this program and its audits.</DialogDescription>
        </DialogHeader>
        {loading ? (
          <div className="py-8 text-center text-gray-500">Loading...</div>
        ) : error ? (
          <div className="py-8 text-center text-red-500">{error}</div>
        ) : logs.length === 0 ? (
          <div className="py-8 text-center text-gray-500">No history found.</div>
        ) : (
          <div className="max-h-[60vh] overflow-y-auto px-2">
            <ul className="timeline timeline-vertical space-y-6">
              {logs.map((log, idx) => (
                <li key={log.id || idx} className="relative pl-8">
                  <span className="absolute left-0 top-2 w-3 h-3 rounded-full bg-blue-500"></span>
                  <div className="flex flex-col gap-1">
                    <div className="text-sm text-gray-700 font-medium">
                      {log.action.replace(/_/g, ' ')}
                      {log.entityType === 'AUDIT' && <span className="ml-2 text-xs text-gray-400">(Audit)</span>}
                      {log.entityType === 'AUDIT_PROGRAM' && <span className="ml-2 text-xs text-gray-400">(Program)</span>}
                    </div>
                    <div className="text-xs text-gray-500">
                      By {log.user?.firstName} {log.user?.lastName} ({log.user?.email})
                      <span className="mx-2">•</span>
                      {new Date(log.createdAt).toLocaleString()}
                    </div>
                    {log.details && <div className="text-xs text-gray-600">{log.details}</div>}
                    {log.metadata && typeof log.metadata === 'object' && (
                      <pre className="bg-gray-50 rounded p-2 text-xs mt-1 overflow-x-auto">{JSON.stringify(log.metadata, null, 2)}</pre>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
        <DialogClose asChild>
          <Button variant="outline" className="mt-4 w-full">Close</Button>
        </DialogClose>
      </DialogContent>
    </Dialog>
  );
};

export default ProgramHistoryModal; 
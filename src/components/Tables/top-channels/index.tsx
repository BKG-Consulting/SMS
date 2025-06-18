"use client";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import Image from "next/image";
import { useAuth } from "@/context/auth-context";
import { useEffect, useState } from "react";
import { getInstitutions, suspendInstitution, deleteInstitution } from "@/api/tenantService";
import { useTenantsStore } from "@/store/tenantsStore";
import { useRouter } from "next/navigation";
import { Eye, Pause, Trash2 } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Dialog, DialogContent, DialogHeader, DialogFooter, DialogTitle } from "@/components/ui/dialog";

export function TopChannels({ className }: { className?: string }) {
  const { token } = useAuth();
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const updateTenantInStore = useTenantsStore((state) => state.updateTenantInStore);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmAction, setConfirmAction] = useState<null | "suspend" | "delete">(null);
  const [selectedInstitution, setSelectedInstitution] = useState<any>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (token) {
      getInstitutions(token)
        .then((res) => {
          setData(res.tenants ?? []);
          useTenantsStore.getState().setTenants(res.tenants ?? []);
        })
        .catch(() => setData([]))
        .finally(() => setLoading(false));
    }
  }, [token]);

  const openConfirm = (action: "suspend" | "delete", institution: any) => {
    setSelectedInstitution(institution);
    setConfirmAction(action);
    setConfirmOpen(true);
  };

  const removeTenantFromStore = (id: string) => {
    useTenantsStore.setState((state) => ({
      tenants: state.tenants.filter((t) => t.id !== id),
    }));
    setData((prev) => prev.filter((t) => t.id !== id));
  };

  const handleConfirm = async () => {
    if (!selectedInstitution || !confirmAction) return;
    setPending(true);
    try {
      if (confirmAction === "suspend") {
        const res = await suspendInstitution(selectedInstitution.id, token);
        updateTenantInStore(res.tenant);
      } else if (confirmAction === "delete") {
        await deleteInstitution(selectedInstitution.id, token);
        removeTenantFromStore(selectedInstitution.id);
      }
      setConfirmOpen(false);
    } catch (err: any) {
      // Optionally show error toast
    } finally {
      setPending(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-6 text-lg font-medium text-gray-600 dark:text-gray-300">
        Loading institutions...
      </div>
    );
  }

  return (
    <div
      className={cn(
        "rounded-xl bg-white p-6 shadow-lg dark:bg-gray-800 dark:shadow-2xl",
        className
      )}
    >
      <h2 className="mb-6 text-2xl font-semibold text-gray-900 dark:text-white">
        Institutions
      </h2>
      <div className="overflow-x-auto">
        <Table className="min-w-full">
          <TableHeader>
            <TableRow className="border-b border-gray-200 dark:border-gray-700">
              <TableHead className="px-4 py-3 text-left text-sm font-semibold text-gray-700 uppercase tracking-wider dark:text-gray-200">
                Profile
              </TableHead>
              <TableHead className="px-4 py-3 text-center text-sm font-semibold text-gray-700 uppercase tracking-wider dark:text-gray-200">
                Domain
              </TableHead>
              <TableHead className="px-4 py-3 text-center text-sm font-semibold text-gray-700 uppercase tracking-wider dark:text-gray-200">
                Email
              </TableHead>
              <TableHead className="px-4 py-3 text-center text-sm font-semibold text-gray-700 uppercase tracking-wider dark:text-gray-200">
                Phone
              </TableHead>
              <TableHead className="px-4 py-3 text-center text-sm font-semibold text-gray-700 uppercase tracking-wider dark:text-gray-200">
                Status
              </TableHead>
              <TableHead className="px-4 py-3 text-center text-sm font-semibold text-gray-700 uppercase tracking-wider dark:text-gray-200">
                Actions
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.map((institution: any) => (
              <TableRow
                key={institution.id}
                className="border-b border-gray-100 hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-700 transition-colors"
              >
                <TableCell className="px-4 py-4">
                  <div className="flex items-center gap-3">
                    <Image
                      src={institution.logoUrl || "/default-logo.png"}
                      className="h-10 w-10 rounded-full object-cover border border-gray-200 dark:border-gray-600"
                      width={40}
                      height={40}
                      alt={`${institution.name} Logo`}
                      role="presentation"
                    />
                    <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                      {institution.name}
                    </span>
                  </div>
                </TableCell>
                <TableCell className="px-4 py-4 text-center text-sm text-gray-700 dark:text-gray-300">
                  {institution.domain}
                </TableCell>
                <TableCell className="px-4 py-4 text-center text-sm text-gray-700 dark:text-gray-300">
                  {institution.email}
                </TableCell>
                <TableCell className="px-4 py-4 text-center text-sm text-gray-700 dark:text-gray-300">
                  {institution.phone}
                </TableCell>
                <TableCell className="px-4 py-4 text-center">
                  <span
                    className={cn(
                      "inline-flex items-center rounded-full px-3 py-1 text-xs font-medium",
                      institution.status === "Active"
                        ? "bg-green-100 text-green-800 dark:bg-green-800 dark:text-green-100"
                        : "bg-red-100 text-red-800 dark:bg-red-800 dark:text-red-100"
                    )}
                  >
                    {institution.status}
                  </span>
                </TableCell>
                <TableCell className="px-4 py-4 text-center">
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button
                        className="inline-flex items-center justify-center p-2 text-blue-600 hover:bg-blue-50 rounded-full transition-colors mr-2"
                        onClick={() => router.push(`/tables/${institution.id}`)}
                        aria-label={`View details for ${institution.name}`}
                      >
                        <Eye size={20} />
                      </button>
                    </TooltipTrigger>
                    <TooltipContent>View</TooltipContent>
                  </Tooltip>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button
                        className="inline-flex items-center justify-center p-2 text-yellow-600 hover:bg-yellow-50 rounded-full transition-colors mr-2"
                        onClick={() => openConfirm("suspend", institution)}
                        disabled={institution.status === "INACTIVE"}
                        aria-label={`Suspend ${institution.name}`}
                      >
                        <Pause size={20} />
                      </button>
                    </TooltipTrigger>
                    <TooltipContent>Suspend</TooltipContent>
                  </Tooltip>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button
                        className="inline-flex items-center justify-center p-2 text-red-600 hover:bg-red-50 rounded-full transition-colors"
                        onClick={() => openConfirm("delete", institution)}
                        aria-label={`Delete ${institution.name}`}
                      >
                        <Trash2 size={20} />
                      </button>
                    </TooltipTrigger>
                    <TooltipContent>Delete</TooltipContent>
                  </Tooltip>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      {data.length === 0 && (
        <div className="mt-4 text-center text-sm text-gray-500 dark:text-gray-400">
          No institutions found.
        </div>
      )}
      {/* Confirmation Modal */}
      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {confirmAction === "suspend"
                ? `Suspend Institution`
                : confirmAction === "delete"
                ? `Delete Institution`
                : "Confirm Action"}
            </DialogTitle>
          </DialogHeader>
          <div className="py-2">
            {confirmAction === "suspend" && (
              <span>
                Are you sure you want to <b>suspend</b> <b>{selectedInstitution?.name}</b>?<br />
                This will block all users from logging in.
              </span>
            )}
            {confirmAction === "delete" && (
              <span>
                Are you sure you want to <b>delete</b> <b>{selectedInstitution?.name}</b>?<br />
                This action cannot be undone.
              </span>
            )}
          </div>
          <DialogFooter>
            <button
              className="px-4 py-2 rounded bg-gray-200 dark:bg-gray-700"
              onClick={() => setConfirmOpen(false)}
              disabled={pending}
            >
              Cancel
            </button>
            <button
              className={
                confirmAction === "delete"
                  ? "px-4 py-2 rounded bg-red-600 text-white hover:bg-red-700"
                  : "px-4 py-2 rounded bg-yellow-500 text-white hover:bg-yellow-600"
              }
              onClick={handleConfirm}
              disabled={pending}
            >
              {pending
                ? "Processing..."
                : confirmAction === "delete"
                ? "Delete"
                : "Suspend"}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

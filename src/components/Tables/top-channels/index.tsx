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
import { useTenantsStore } from "@/store/tenantsStore";
import { useRouter } from "next/navigation";
import { Eye, Pause, Trash2, Users, Building, Calendar, Globe, Search, ChevronLeft, ChevronRight } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Dialog, DialogContent, DialogHeader, DialogFooter, DialogTitle } from "@/components/ui/dialog";
import * as tenantService from "@/api/tenantService";

export function TopChannels({ className }: { className?: string }) {
  const { token } = useAuth();
  const router = useRouter();
  const {
    tenants,
    loading,
    error,
    fetchTenants,
    suspendTenant,
    deleteTenant,
    pagination,
    setPagination,
    search,
    setSearch,
    updateTenantInStore,
  } = useTenantsStore();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmAction, setConfirmAction] = useState<null | "suspend" | "delete">(null);
  const [selectedInstitution, setSelectedInstitution] = useState<any>(null);
  const [pending, setPending] = useState(false);
  const [searchInput, setSearchInput] = useState(search);

  useEffect(() => {
    if (token) {
      // Use the correct /api/tenants endpoint with pagination and search
      fetchTenants(token, pagination.page, search);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, pagination.page, search]);

  const openConfirm = (action: "suspend" | "delete", institution: any) => {
    setSelectedInstitution(institution);
    setConfirmAction(action);
    setConfirmOpen(true);
  };

  const handleConfirm = async () => {
    if (!selectedInstitution || !confirmAction || !token) return;
    setPending(true);
    try {
      if (confirmAction === "suspend") {
        await suspendTenant(selectedInstitution.id, token);
      } else if (confirmAction === "delete") {
        await deleteTenant(selectedInstitution.id, token);
      }
      setConfirmOpen(false);
    } catch (err: any) {
      // Optionally show error toast
      // error is handled by store
    } finally {
      setPending(false);
    }
  };

  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      const now = new Date();
      const diffInDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
      if (diffInDays === 0) return "Today";
      if (diffInDays === 1) return "Yesterday";
      if (diffInDays < 7) return `${diffInDays} days ago`;
      if (diffInDays < 30) return `${Math.floor(diffInDays / 7)} weeks ago`;
      if (diffInDays < 365) return `${Math.floor(diffInDays / 30)} months ago`;
      return `${Math.floor(diffInDays / 365)} years ago`;
    } catch {
      return "Unknown";
    }
  };

  // Pagination controls
  const handlePrevPage = () => {
    if (pagination.page > 1) setPagination({ page: pagination.page - 1 });
  };
  const handleNextPage = () => {
    if (pagination.page < pagination.totalPages) setPagination({ page: pagination.page + 1 });
  };

  // Search controls
  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearch(searchInput);
    setPagination({ page: 1 });
  };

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
      {/* Error Banner */}
      {error && (
        <div className="mb-4 rounded bg-red-100 text-red-800 px-4 py-2 text-sm dark:bg-red-900 dark:text-red-100">
          {error}
        </div>
      )}
      {/* Search Bar */}
      <form onSubmit={handleSearch} className="mb-4 flex items-center gap-2">
        <div className="relative w-full max-w-xs">
          <input
            type="text"
            className="w-full rounded border border-gray-300 px-3 py-2 pr-10 text-sm focus:border-blue-500 focus:outline-none dark:bg-gray-900 dark:text-white"
            placeholder="Search institutions..."
            value={searchInput}
            onChange={e => setSearchInput(e.target.value)}
            aria-label="Search institutions"
          />
          <button type="submit" className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-blue-600">
            <Search size={18} />
          </button>
        </div>
      </form>
      {/* Table */}
      <div className="overflow-x-auto">
        <Table className="min-w-full">
          <TableHeader>
            <TableRow className="border-b border-gray-200 dark:border-gray-700">
              <TableHead className="px-4 py-3 text-left text-sm font-semibold text-gray-700 uppercase tracking-wider dark:text-gray-200">
                Institution
              </TableHead>
              <TableHead className="px-4 py-3 text-center text-sm font-semibold text-gray-700 uppercase tracking-wider dark:text-gray-200">
                <div className="flex items-center justify-center gap-1">
                  <Users size={16} />
                  Users
                </div>
              </TableHead>
              <TableHead className="px-4 py-3 text-center text-sm font-semibold text-gray-700 uppercase tracking-wider dark:text-gray-200">
                <div className="flex items-center justify-center gap-1">
                  <Building size={16} />
                  Departments
                </div>
              </TableHead>
              <TableHead className="px-4 py-3 text-center text-sm font-semibold text-gray-700 uppercase tracking-wider dark:text-gray-200">
                <div className="flex items-center justify-center gap-1">
                  <Globe size={16} />
                  Campuses
                </div>
              </TableHead>
              <TableHead className="px-4 py-3 text-center text-sm font-semibold text-gray-700 uppercase tracking-wider dark:text-gray-200">
                <div className="flex items-center justify-center gap-1">
                  <Calendar size={16} />
                  Created
                </div>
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
            {loading ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-8 text-gray-500 dark:text-gray-400">
                  Loading institutions...
                </TableCell>
              </TableRow>
            ) : tenants.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-8 text-gray-500 dark:text-gray-400">
                  No institutions found.
                </TableCell>
              </TableRow>
            ) : (
              tenants.map((institution: any) => (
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
                    <div className="flex flex-col">
                      <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                        {institution.name}
                      </span>
                      <span className="text-xs text-gray-500 dark:text-gray-400">
                        {institution.domain}
                      </span>
                      <span className="text-xs text-gray-400 dark:text-gray-500">
                        {institution.type}
                      </span>
                    </div>
                  </div>
                </TableCell>
                <TableCell className="px-4 py-4 text-center">
                  <div className="flex flex-col items-center">
                    <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                      {institution._count?.users || 0}
                    </span>
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      users
                    </span>
                  </div>
                </TableCell>
                <TableCell className="px-4 py-4 text-center">
                  <div className="flex flex-col items-center">
                    <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                      {institution._count?.departments || 0}
                    </span>
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      depts
                    </span>
                  </div>
                </TableCell>
                <TableCell className="px-4 py-4 text-center">
                  <div className="flex flex-col items-center">
                    <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                      {institution._count?.campuses || 0}
                    </span>
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      campuses
                    </span>
                  </div>
                </TableCell>
                <TableCell className="px-4 py-4 text-center">
                  <div className="flex flex-col items-center">
                    <span className="text-xs text-gray-700 dark:text-gray-300">
                      {formatDate(institution.createdAt)}
                    </span>
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      {new Date(institution.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </TableCell>
                <TableCell className="px-4 py-4 text-center">
                  <span
                    className={cn(
                      "inline-flex items-center rounded-full px-3 py-1 text-xs font-medium",
                      institution.status === "ACTIVE"
                        ? "bg-green-100 text-green-800 dark:bg-green-800 dark:text-green-100"
                        : institution.status === "PENDING"
                        ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-800 dark:text-yellow-100"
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
                    <TooltipContent>View Details</TooltipContent>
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
              ))
            )}
          </TableBody>
        </Table>
      </div>
      {/* Pagination Controls */}
      <div className="flex items-center justify-between mt-4">
        <button
          className="flex items-center gap-1 px-3 py-1 rounded bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 disabled:opacity-50"
          onClick={handlePrevPage}
          disabled={pagination.page === 1}
        >
          <ChevronLeft size={18} /> Prev
        </button>
        <span className="text-sm text-gray-600 dark:text-gray-300">
          Page {pagination.page} of {pagination.totalPages}
        </span>
        <button
          className="flex items-center gap-1 px-3 py-1 rounded bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 disabled:opacity-50"
          onClick={handleNextPage}
          disabled={pagination.page === pagination.totalPages}
        >
          Next <ChevronRight size={18} />
        </button>
        </div>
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

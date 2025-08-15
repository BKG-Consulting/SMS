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
import { 
  Eye, 
  Pause, 
  Trash2, 
  Users, 
  Building, 
  Calendar, 
  Globe, 
  Search, 
  ChevronLeft, 
  ChevronRight,
  Plus,
  RefreshCw
} from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogFooter, DialogTitle } from "@/components/ui/dialog";

export function ModernInstitutionsTable({ className }: Readonly<{ className?: string }>) {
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
  } = useTenantsStore();
  
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmAction, setConfirmAction] = useState<null | "suspend" | "delete">(null);
  const [selectedInstitution, setSelectedInstitution] = useState<any>(null);
  const [pending, setPending] = useState(false);
  const [searchInput, setSearchInput] = useState(search);
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    if (token) {
      fetchTenants(token, pagination.page, search);
    }
  }, [token, pagination.page, search]);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearch(searchInput);
    setPagination({ page: 1 });
  };

  const handleNextPage = () => {
    if (pagination.page < pagination.totalPages) {
      setPagination({ page: pagination.page + 1 });
    }
  };

  const handlePrevPage = () => {
    if (pagination.page > 1) {
      setPagination({ page: pagination.page - 1 });
    }
  };

  const openConfirm = (action: "suspend" | "delete", institution: any) => {
    setConfirmAction(action);
    setSelectedInstitution(institution);
    setConfirmOpen(true);
  };

  const confirmActionHandler = async () => {
    if (!token || !selectedInstitution || !confirmAction) return;
    
    setPending(true);
    try {
      if (confirmAction === "suspend") {
        await suspendTenant(token, selectedInstitution.id);
      } else if (confirmAction === "delete") {
        await deleteTenant(token, selectedInstitution.id);
      }
      setConfirmOpen(false);
    } catch (error) {
      console.error('Action failed:', error);
    } finally {
      setPending(false);
    }
  };

  const getStatusColor = (status: string) => {
    if (status === "ACTIVE") {
      return "bg-green-100 text-green-800 border border-green-200 dark:bg-green-900/20 dark:text-green-400 dark:border-green-800";
    }
    if (status === "PENDING") {
      return "bg-yellow-100 text-yellow-800 border border-yellow-200 dark:bg-yellow-900/20 dark:text-yellow-400 dark:border-yellow-800";
    }
    return "bg-red-100 text-red-800 border border-red-200 dark:bg-red-900/20 dark:text-red-400 dark:border-red-800";
  };

  const getActionButtonText = () => {
    if (pending) return "Processing...";
    if (confirmAction === "delete") return "Delete";
    return "Suspend";
  };

  const renderTableContent = () => {
    if (loading) {
      return (
        <TableRow>
          <TableCell colSpan={7} className="text-center py-8 text-gray-500 dark:text-gray-400">
            Loading institutions...
          </TableCell>
        </TableRow>
      );
    }
    
    if (tenants.length === 0) {
      return (
        <TableRow>
          <TableCell colSpan={7} className="text-center py-8 text-gray-500 dark:text-gray-400">
            No institutions found
          </TableCell>
        </TableRow>
      );
    }

    return tenants.map((institution: any) => (
      <TableRow
        key={institution.id}
        className="border-b border-gray-100 hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-800/50 transition-colors"
      >
        <TableCell className="px-6 py-4">
          <div className="flex items-center gap-3">
            <Image
              src={institution.logoUrl || "/default-logo.png"}
              className="h-10 w-10 rounded-lg object-cover border border-gray-200 dark:border-gray-600 shadow-sm"
              width={40}
              height={40}
              alt={`${institution.name} Logo`}
            />
            <div className="flex flex-col">
              <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">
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
        <TableCell className="px-6 py-4 text-center">
          <div className="flex flex-col items-center">
            <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">
              {institution._count?.users || 0}
            </span>
            <span className="text-xs text-gray-500 dark:text-gray-400">
              users
            </span>
          </div>
        </TableCell>
        <TableCell className="px-6 py-4 text-center">
          <div className="flex flex-col items-center">
            <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">
              {institution._count?.departments || 0}
            </span>
            <span className="text-xs text-gray-500 dark:text-gray-400">
              depts
            </span>
          </div>
        </TableCell>
        <TableCell className="px-6 py-4 text-center">
          <div className="flex flex-col items-center">
            <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">
              {institution._count?.campuses || 0}
            </span>
            <span className="text-xs text-gray-500 dark:text-gray-400">
              campuses
            </span>
          </div>
        </TableCell>
        <TableCell className="px-6 py-4 text-center">
          <div className="flex flex-col items-center">
            <span className="text-xs text-gray-700 dark:text-gray-300">
              {formatDate(institution.createdAt)}
            </span>
          </div>
        </TableCell>
        <TableCell className="px-6 py-4 text-center">
          <span className={cn("inline-flex items-center rounded-full px-3 py-1 text-xs font-medium", getStatusColor(institution.status))}>
            {institution.status}
          </span>
        </TableCell>
        <TableCell className="px-6 py-4 text-center">
          <div className="flex items-center justify-center gap-2">
            {/* View Details Button */}
            <button
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors dark:text-blue-400 dark:bg-blue-900/20 dark:border-blue-800 dark:hover:bg-blue-900/30"
              onClick={() => router.push(`/tables/${institution.id}`)}
              aria-label={`View details for ${institution.name}`}
            >
              <Eye size={14} />
              View Details
            </button>
            
            {/* Suspend Button */}
            <button
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-amber-700 bg-amber-50 border border-amber-200 rounded-lg hover:bg-amber-100 focus:outline-none focus:ring-2 focus:ring-amber-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed dark:text-amber-400 dark:bg-amber-900/20 dark:border-amber-800 dark:hover:bg-amber-900/30"
              onClick={() => openConfirm("suspend", institution)}
              disabled={institution.status === "INACTIVE"}
              aria-label={`Suspend ${institution.name}`}
            >
              <Pause size={14} />
              {institution.status === "INACTIVE" ? "Suspended" : "Suspend"}
            </button>
            
            {/* Delete Button */}
            <button
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 focus:outline-none focus:ring-2 focus:ring-red-500 transition-colors dark:text-red-400 dark:bg-red-900/20 dark:border-red-800 dark:hover:bg-red-900/30"
              onClick={() => openConfirm("delete", institution)}
              aria-label={`Delete ${institution.name}`}
            >
              <Trash2 size={14} />
              Delete
            </button>
          </div>
        </TableCell>
      </TableRow>
    ));
  };

  return (
    <div className={cn("rounded-xl bg-white shadow-sm border border-gray-200 dark:bg-gray-900 dark:border-gray-800", className)}>
      {/* Modern Header Section */}
      <div className="border-b border-gray-200 dark:border-gray-800 p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
              Institutions Management
            </h2>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
              Manage and monitor all educational institutions in your network
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                setIsRefreshing(true);
                if (token) {
                  fetchTenants(token, pagination.page, search).finally(() => setIsRefreshing(false));
                }
              }}
              disabled={loading || isRefreshing}
              className="inline-flex items-center gap-2 px-3 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-800 dark:text-gray-300 dark:border-gray-600 dark:hover:bg-gray-700 disabled:opacity-50"
            >
              <RefreshCw size={16} className={isRefreshing ? "animate-spin" : ""} />
              Refresh
            </button>
            <button
              onClick={() => router.push('/tables/add-institution')}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <Plus size={16} />
              Add Institution
            </button>
          </div>
        </div>
        
        {/* Enhanced Search Section */}
        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <form onSubmit={handleSearch} className="flex items-center gap-2">
            <div className="relative">
              <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                className="w-full sm:w-80 pl-10 pr-4 py-2.5 text-sm border border-gray-300 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none dark:bg-gray-800 dark:border-gray-600 dark:text-white"
                placeholder="Search institutions by name, location, or ID..."
                value={searchInput}
                onChange={e => setSearchInput(e.target.value)}
                aria-label="Search institutions"
              />
            </div>
            {search && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput("");
                  setSearch("");
                }}
                className="px-3 py-2 text-sm text-gray-600 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200"
              >
                Clear
              </button>
            )}
          </form>
        </div>
      </div>

      {/* Error Banner */}
      {error && (
        <div className="mx-6 mt-4 rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-800 dark:bg-red-900/20 dark:border-red-800 dark:text-red-200">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 bg-red-500 rounded-full"></div>
            {error}
          </div>
        </div>
      )}
      
      {/* Table Section */}
      <div className="px-6 pb-6">
        <div className="overflow-x-auto">
          <Table className="min-w-full">
            <TableHeader>
              <TableRow className="border-b border-gray-200 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-800/50">
                <TableHead className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider dark:text-gray-300">
                  Institution
                </TableHead>
                <TableHead className="px-6 py-4 text-center text-xs font-semibold text-gray-600 uppercase tracking-wider dark:text-gray-300">
                  <div className="flex items-center justify-center gap-1">
                    <Users size={14} />
                    Users
                  </div>
                </TableHead>
                <TableHead className="px-6 py-4 text-center text-xs font-semibold text-gray-600 uppercase tracking-wider dark:text-gray-300">
                  <div className="flex items-center justify-center gap-1">
                    <Building size={14} />
                    Departments
                  </div>
                </TableHead>
                <TableHead className="px-6 py-4 text-center text-xs font-semibold text-gray-600 uppercase tracking-wider dark:text-gray-300">
                  <div className="flex items-center justify-center gap-1">
                    <Globe size={14} />
                    Campuses
                  </div>
                </TableHead>
                <TableHead className="px-6 py-4 text-center text-xs font-semibold text-gray-600 uppercase tracking-wider dark:text-gray-300">
                  <div className="flex items-center justify-center gap-1">
                    <Calendar size={14} />
                    Created
                  </div>
                </TableHead>
                <TableHead className="px-6 py-4 text-center text-xs font-semibold text-gray-600 uppercase tracking-wider dark:text-gray-300">
                  Status
                </TableHead>
                <TableHead className="px-6 py-4 text-center text-xs font-semibold text-gray-600 uppercase tracking-wider dark:text-gray-300">
                  Actions
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {renderTableContent()}
            </TableBody>
          </Table>
        </div>
      </div>
      
      {/* Modern Pagination Controls */}
      <div className="border-t border-gray-200 dark:border-gray-800 px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="text-sm text-gray-700 dark:text-gray-300">
            Showing {pagination.page === 1 ? 1 : (pagination.page - 1) * 10 + 1} to {Math.min(pagination.page * 10, pagination.total)} of {pagination.total} institutions
          </div>
          
          <div className="flex items-center gap-2">
            <button
              className="inline-flex items-center gap-1 px-3 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed dark:bg-gray-800 dark:text-gray-300 dark:border-gray-600 dark:hover:bg-gray-700"
              onClick={handlePrevPage}
              disabled={pagination.page === 1}
            >
              <ChevronLeft size={16} />
              Previous
            </button>
            
            <div className="text-sm text-gray-700 dark:text-gray-300 px-3">
              Page {pagination.page} of {pagination.totalPages}
            </div>
            
            <button
              className="inline-flex items-center gap-1 px-3 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed dark:bg-gray-800 dark:text-gray-300 dark:border-gray-600 dark:hover:bg-gray-700"
              onClick={handleNextPage}
              disabled={pagination.page === pagination.totalPages}
            >
              Next
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* Confirmation Modal */}
      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {confirmAction === "suspend" ? "Suspend Institution" : "Delete Institution"}
            </DialogTitle>
          </DialogHeader>
          <div className="py-4">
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
              className="px-4 py-2 mr-2 text-sm font-medium text-gray-700 bg-gray-100 rounded hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-200 dark:hover:bg-gray-600"
              onClick={() => setConfirmOpen(false)}
              disabled={pending}
            >
              Cancel
            </button>
            <button
              className={cn(
                "px-4 py-2 text-sm font-medium text-white rounded",
                confirmAction === "delete"
                  ? "bg-red-600 hover:bg-red-700"
                  : "bg-yellow-600 hover:bg-yellow-700",
                pending && "opacity-50 cursor-not-allowed"
              )}
              onClick={confirmActionHandler}
              disabled={pending}
            >
              {getActionButtonText()}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

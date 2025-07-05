"use client";
import { useAuth } from "@/context/auth-context";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Send, CheckCircle, Archive, Edit, MoreHorizontal, FileText, ExternalLink } from "lucide-react";
import { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider } from "@/components/ui/tooltip";
import { Dialog, DialogContent, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "react-toastify";
import { useDocumentsStore, Document as DocumentType } from "@/store/documentsStore";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { pdfjs } from "react-pdf";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useDocumentUpload } from "@/hooks/useDocumentUpload";

pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

export function MrDocumentTable({ uploadOpen, setUploadOpen }: { uploadOpen: boolean, setUploadOpen: (open: boolean) => void }) {
  const { token, user } = useAuth();
  const router = useRouter();
  const { documents, setDocuments, addDocument, updateDocument } = useDocumentsStore();
  const [loading, setLoading] = useState(true);
  const [confirmArchive, setConfirmArchive] = useState<string | null>(null);
  const [form, setForm] = useState({ title: "", description: "", file: null as File | null });
  const [confirmSubmitId, setConfirmSubmitId] = useState<string | null>(null);
  const [confirmResubmitId, setConfirmResubmitId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [showArchived, setShowArchived] = useState(false);
  
  // Check if user is MR (Management Representative)
  const isMR = user?.roles?.some((role: any) => {
    if (typeof role === 'string') {
      return role.toUpperCase() === 'MR';
    }
    if (typeof role === 'object' && role.name) {
      return role.name.toUpperCase() === 'MR';
    }
    return false;
  }) || false;

  // Debug logging
  console.log('Is MR:', isMR);
  console.log('Documents count:', documents.length);

  // Use the custom hook for upload logic
  const { handleUpload, uploading, formError, setFormError } = useDocumentUpload(token);

  const fetchDocuments = async () => {
    try {
      const res = await fetch("https://auth-mfby.onrender.com/api/documents", {
        headers: { Authorization: `Bearer ${token}` },
      });
      
      if (!res.ok) {
        throw new Error("Failed to fetch documents");
      }
      
      const data = await res.json();
      setDocuments(Array.isArray(data.documents) ? data.documents : []);
    } catch (err: any) {
      console.error('Error fetching documents:', err);
      toast.error(err.message || "Failed to load documents");
      setDocuments([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchDocuments();
    }
  }, [token]);

  // Poll for document updates every 30 seconds to catch status changes
  useEffect(() => {
    if (!token) return;
    
    const interval = setInterval(() => {
      fetchDocuments();
    }, 30000); // 30 seconds

    return () => clearInterval(interval);
  }, [token]);

  const handleArchive = async (id: string) => {
    try {
      const res = await fetch(`https://auth-mfby.onrender.com/api/documents/${id}/archive`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to archive document');
      }
      const data = await res.json();
      updateDocument(id, { status: 'OBSOLETE' });
      toast.success('Document archived successfully!');
    } catch (err: any) {
      toast.error(err.message || 'Failed to archive document');
    } finally {
      setConfirmArchive(null);
    }
  };

  const handleSubmitForApproval = async (id: string) => {
    setConfirmSubmitId(null);
    try {
      const res = await fetch(`https://auth-mfby.onrender.com/api/documents/${id}/submit-for-approval`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to submit for approval');
      }
      const data = await res.json();
      updateDocument(id, { status: 'UNDER_REVIEW' });
      toast.success('Document submitted for approval! System Admins have been notified.');
    } catch (err: any) {
      toast.error(err.message || 'Failed to submit for approval');
    }
  };

  const handleResubmitDocument = async (id: string) => {
    setConfirmResubmitId(null);
    try {
      const res = await fetch(`https://auth-mfby.onrender.com/api/documents/${id}/resubmit`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to resubmit document');
      }
      const data = await res.json();
      updateDocument(id, { status: 'DRAFT' });
      toast.success('Document resubmitted successfully! You can now make changes and submit for approval again.');
    } catch (err: any) {
      toast.error(err.message || 'Failed to resubmit document');
    }
  };

  const handleDeleteDocument = async (id: string) => {
    setConfirmDeleteId(null);
    try {
      const res = await fetch(`https://auth-mfby.onrender.com/api/documents/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to delete document');
      }
      // Remove from store
      setDocuments(documents.filter(doc => doc.id !== id));
      toast.success('Document deleted successfully!');
    } catch (err: any) {
      toast.error(err.message || 'Failed to delete document');
    }
  };

  const handleEdit = (id: string) => {
    // TODO: Implement edit functionality
    toast.info('Edit functionality coming soon');
  };

  // Replace handleUpload with onSubmit
  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const success = await handleUpload(form);
    if (success) {
      setUploadOpen(false);
      setForm({ title: "", description: "", file: null });
    }
  };

  if (loading) {
    return <div className="py-8 text-center text-gray-500 dark:text-gray-400">Loading documents...</div>;
  }

  // Filter documents based on showArchived state
  const filteredDocuments = showArchived 
    ? documents 
    : documents.filter(doc => doc.status !== 'OBSOLETE');

  return (
    <TooltipProvider>
      <div className="w-full space-y-4">
        {/* Header with Upload Button and Filter Toggle */}
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-2">
            {isMR && (
              <>
                <Button
                  variant={showArchived ? "default" : "outline"}
                  size="sm"
                  onClick={() => setShowArchived(!showArchived)}
                  className="flex items-center gap-2"
                >
                  <Archive className="h-4 w-4" />
                  {showArchived ? "Hide Archived" : "Show Archived"}
                </Button>
                {!showArchived && documents.some(doc => doc.status === 'OBSOLETE') && (
                  <span className="text-sm text-gray-500">
                    ({documents.filter(doc => doc.status === 'OBSOLETE').length} archived)
                  </span>
                )}
              </>
            )}
            {!isMR && (
              <div className="text-sm text-gray-600 dark:text-gray-400">
                Showing published documents only
              </div>
            )}
          </div>
          {isMR && (
            <Button
              onClick={() => setUploadOpen(true)}
              className="bg-primary hover:bg-primary/90 text-white"
            >
              Upload Document
            </Button>
          )}
        </div>

        {/* Conditional Rendering for Documents */}
        {!filteredDocuments.length ? (
          <div className="py-8 text-center text-gray-500 dark:text-gray-400">
            {!isMR ? (
              "No published documents available. Documents will appear here once they are published by the Management Representative."
            ) : showArchived ? (
              "No documents found (including archived)."
            ) : (
              "No active documents found."
            )}
          </div>
        ) : (
          <div className="rounded-lg border bg-white dark:bg-gray-900 shadow-sm overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-gray-50 dark:bg-gray-800">
                  <TableHead className="px-6 py-3 text-left text-sm font-medium text-gray-900 dark:text-gray-100">
                    Title
                    {isMR && showArchived && (
                      <span className="ml-2 text-xs text-gray-500">(including archived)</span>
                    )}
                    {!isMR && (
                      <span className="ml-2 text-xs text-gray-500">(published only)</span>
                    )}
                  </TableHead>
                  <TableHead className="px-6 py-3 text-left text-sm font-medium text-gray-900 dark:text-gray-100">Type</TableHead>
                  <TableHead className="px-6 py-3 text-left text-sm font-medium text-gray-900 dark:text-gray-100">Status</TableHead>
                  <TableHead className="px-6 py-3 text-left text-sm font-medium text-gray-900 dark:text-gray-100">Owner</TableHead>
                  <TableHead className="px-6 py-3 text-left text-sm font-medium text-gray-900 dark:text-gray-100">Uploaded</TableHead>
                  <TableHead className="px-6 py-3 text-left text-sm font-medium text-gray-900 dark:text-gray-100">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredDocuments.map((doc, index) => (
                  <TableRow
                    key={doc.id}
                    className={`${
                      doc.status === "OBSOLETE"
                        ? "bg-gray-100 dark:bg-gray-800 opacity-60"
                        : index % 2 === 0 
                        ? "bg-white dark:bg-gray-900" 
                        : "bg-gray-50 dark:bg-gray-800"
                    } hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors`}
                  >
                    <TableCell className="px-6 py-4 text-sm text-gray-900 dark:text-gray-100">{doc.title}</TableCell>
                    <TableCell className="px-6 py-4 text-sm text-gray-900 dark:text-gray-100">{doc.type}</TableCell>
                    <TableCell className="px-6 py-4 text-sm">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          doc.status === "APPROVED"
                            ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                            : doc.status === "PUBLISHED"
                            ? "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200"
                            : doc.status === "DRAFT"
                            ? "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200"
                            : doc.status === "UNDER_REVIEW"
                            ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200"
                            : doc.status === "REJECTED"
                            ? "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
                            : doc.status === "OBSOLETE"
                            ? "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200"
                            : "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200"
                        }`}
                      >
                        {doc.status}
                      </span>
                    </TableCell>
                    <TableCell className="px-6 py-4 text-sm text-gray-900 dark:text-gray-100">
                      {doc.owner?.firstName} {doc.owner?.lastName}
                    </TableCell>
                    <TableCell className="px-6 py-4 text-sm text-gray-900 dark:text-gray-100">
                      {new Date(doc.createdAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell className="px-6 py-4 flex items-center gap-2">
                      {/* Primary Actions - Always Visible */}
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => router.push(`/documents/${doc.id}`)}
                            className="text-indigo-600 hover:text-indigo-800 dark:text-indigo-400 dark:hover:text-indigo-300"
                            aria-label="View Details"
                          >
                            <ExternalLink className="h-4 w-4" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent className="bg-gray-800 text-white dark:bg-gray-200 dark:text-gray-900">
                          View Details
                        </TooltipContent>
                      </Tooltip>

                      {/* Status-based Actions - Only for MR users */}
                      {isMR && doc.status === "DRAFT" && (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => setConfirmSubmitId(doc.id)}
                              className="text-yellow-600 hover:text-yellow-800 dark:text-yellow-400 dark:hover:text-yellow-300"
                            >
                              <Send className="h-4 w-4" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent className="bg-gray-800 text-white dark:bg-gray-200 dark:text-gray-900">
                            Submit for Approval
                          </TooltipContent>
                        </Tooltip>
                      )}

                      {/* Dropdown Menu for Additional Actions - Only for MR users */}
                      {isMR && (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-48">
                            {/* For rejected documents - show specific actions */}
                            {doc.status === "REJECTED" ? (
                              <>
                                <DropdownMenuItem onClick={() => setConfirmResubmitId(doc.id)}>
                                  <Send className="mr-2 h-4 w-4" />
                                  Resubmit for Approval
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => setConfirmArchive(doc.id)}>
                                  <Archive className="mr-2 h-4 w-4" />
                                  Archive Document
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem 
                                  onClick={() => setConfirmDeleteId(doc.id)}
                                  className="text-red-600 focus:text-red-600"
                                >
                                  <Archive className="mr-2 h-4 w-4" />
                                  Delete Document
                                </DropdownMenuItem>
                              </>
                            ) : doc.status === "OBSOLETE" ? (
                              <>
                                <DropdownMenuItem onClick={() => handleEdit(doc.id)}>
                                  <Edit className="mr-2 h-4 w-4" />
                                  View Details
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem 
                                  onClick={() => setConfirmDeleteId(doc.id)}
                                  className="text-red-600 focus:text-red-600"
                                >
                                  <Archive className="mr-2 h-4 w-4" />
                                  Delete Permanently
                                </DropdownMenuItem>
                              </>
                            ) : (
                              <>
                                <DropdownMenuItem onClick={() => handleEdit(doc.id)}>
                                  <Edit className="mr-2 h-4 w-4" />
                                  Edit Document
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                {doc.status !== "OBSOLETE" && (
                                  <DropdownMenuItem 
                                    onClick={() => setConfirmArchive(doc.id)}
                                    className="text-red-600 focus:text-red-600"
                                  >
                                    <Archive className="mr-2 h-4 w-4" />
                                    Archive Document
                                  </DropdownMenuItem>
                                )}
                              </>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}

        {/* Upload Modal - Only for MR users */}
        {isMR && (
          <Dialog open={uploadOpen} onOpenChange={setUploadOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogTitle>Upload New Document</DialogTitle>
            <form onSubmit={onSubmit} className="space-y-4">
              <div>
                <Label htmlFor="doc-title">Title <span className="text-red-500">*</span></Label>
                <Input
                  id="doc-title"
                  value={form.title}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                  required
                  placeholder="Enter document title"
                />
              </div>
              <div>
                <Label htmlFor="doc-desc">Description</Label>
                <Textarea
                  id="doc-desc"
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  placeholder="Optional description"
                  rows={3}
                />
              </div>
              <div>
                <Label htmlFor="doc-file">PDF File <span className="text-red-500">*</span></Label>
                <Input
                  id="doc-file"
                  type="file"
                  accept="application/pdf"
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    setForm((f) => ({ ...f, file: e.target.files?.[0] || null }))
                  }
                  required
                />
              </div>
              {formError && <div className="text-red-500 text-sm">{formError}</div>}
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setUploadOpen(false)}
                  disabled={uploading}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={uploading}>
                  {uploading ? "Uploading..." : "Upload"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
        )}

        {/* Archive Confirmation Modal - Only for MR users */}
        {isMR && (
          <Dialog open={!!confirmArchive} onOpenChange={() => setConfirmArchive(null)}>
          <DialogContent>
            <DialogTitle>Archive Document</DialogTitle>
            <DialogDescription>
              Are you sure you want to archive this document? This action cannot be undone.
            </DialogDescription>
            <DialogFooter>
              <Button variant="outline" onClick={() => setConfirmArchive(null)}>
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={() => handleArchive(confirmArchive!)}
              >
                Confirm
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
        )}

        {/* Submit Confirmation Modal - Only for MR users */}
        {isMR && (
        <Dialog open={!!confirmSubmitId} onOpenChange={() => setConfirmSubmitId(null)}>
          <DialogContent>
            <DialogTitle>Submit Document for Approval</DialogTitle>
            <DialogDescription>
              Are you sure you want to submit this document for approval? You will not be able to edit it until it is reviewed by the Principal.
            </DialogDescription>
            <DialogFooter>
              <Button variant="outline" onClick={() => setConfirmSubmitId(null)}>
                Cancel
              </Button>
              <Button
                variant="default"
                onClick={() => confirmSubmitId && handleSubmitForApproval(confirmSubmitId)}
              >
                Submit for Approval
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
        )}

        {/* Resubmit Confirmation Modal - Only for MR users */}
        {isMR && (
        <Dialog open={!!confirmResubmitId} onOpenChange={() => setConfirmResubmitId(null)}>
          <DialogContent>
            <DialogTitle>Resubmit Document for Approval</DialogTitle>
            <DialogDescription>
              This will move the document back to DRAFT status. You can then make changes and submit for approval again. Are you sure you want to proceed?
            </DialogDescription>
            <DialogFooter>
              <Button variant="outline" onClick={() => setConfirmResubmitId(null)}>
                Cancel
              </Button>
              <Button
                variant="default"
                onClick={() => confirmResubmitId && handleResubmitDocument(confirmResubmitId)}
              >
                Resubmit
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
        )}

        {/* Delete Confirmation Modal - Only for MR users */}
        {isMR && (
        <Dialog open={!!confirmDeleteId} onOpenChange={() => setConfirmDeleteId(null)}>
          <DialogContent>
            <DialogTitle>Delete Document</DialogTitle>
            <DialogDescription>
              Are you sure you want to permanently delete this document? This action cannot be undone and will remove all versions and change requests associated with this document.
            </DialogDescription>
            <DialogFooter>
              <Button variant="outline" onClick={() => setConfirmDeleteId(null)}>
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={() => confirmDeleteId && handleDeleteDocument(confirmDeleteId)}
              >
                Delete Permanently
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
        )}
      </div>
    </TooltipProvider>
  );
}
"use client";
import { useAuth } from "@/context/auth-context";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Send, CheckCircle, Archive, Edit, MoreHorizontal, FileText, ExternalLink, RefreshCw, AlertCircle } from "lucide-react";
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
import { hasRole } from "@/utils/roleUtils";
import { permissionAwareDocumentService } from "@/api/documentService";
import { usePermissionAction } from "@/hooks/usePermissionAction";

pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

export function MrDocumentTable({ uploadOpen, setUploadOpen }: { uploadOpen: boolean, setUploadOpen: (open: boolean) => void }) {
  const { token, user } = useAuth();
  const router = useRouter();
  const { documents, setDocuments, addDocument, updateDocument, loading, error, fetchDocuments } = useDocumentsStore();
  const { executeWithPermission } = usePermissionAction();
  const [confirmArchive, setConfirmArchive] = useState<string | null>(null);
  const [form, setForm] = useState({ title: "", description: "", file: undefined as File | undefined });
  const [confirmSubmitId, setConfirmSubmitId] = useState<string | null>(null);
  const [confirmResubmitId, setConfirmResubmitId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [showArchived, setShowArchived] = useState(false);
  const [showRecentlyUpdated, setShowRecentlyUpdated] = useState(false);
  
  // Check if user is MR (Management Representative)
  const isMR = user ? hasRole(user, 'MR') : false;

  // Debug logging
  console.log('Is MR:', isMR);
  console.log('Documents count:', documents.length);

  // Use the custom hook for upload logic
  const { handleUpload, uploading, formError, setFormError } = useDocumentUpload(token);

  useEffect(() => {
    if (token) {
      fetchDocuments(token);
    }
  }, [token, fetchDocuments]);

  // Permission-aware publish handler
  const handlePublish = async (id: string) => {
    if (!token) {
      toast.error('Authentication token not available');
      return;
    }
    
    const result = await executeWithPermission(
      'document:publish',
      async () => {
        const response = await permissionAwareDocumentService.publishDocument(id, token);
        updateDocument(id, { status: 'PUBLISHED' });
        fetchDocuments(token, true);
        return response;
      },
      {
        successMessage: 'Document published successfully!',
        permissionDeniedMessage: 'You don\'t have permission to publish documents.'
      }
    );
  };

  // Permission-aware archive handler
  const handleArchive = async (id: string) => {
    if (!token) {
      toast.error('Authentication token not available');
      return;
    }
    
    const result = await executeWithPermission(
      'document:archive',
      async () => {
        const response = await permissionAwareDocumentService.archiveDocument(id, token);
        updateDocument(id, { status: 'OBSOLETE' });
        fetchDocuments(token, true);
        return response;
      },
      {
        successMessage: 'Document archived successfully!',
        permissionDeniedMessage: 'You don\'t have permission to archive documents.'
      }
    );
    setConfirmArchive(null);
  };

  const handleDeleteDocument = async (id: string) => {
    if (!token) {
      toast.error('Authentication token not available');
      return;
    }
    
    setConfirmDeleteId(null);
    const result = await executeWithPermission(
      'document:delete',
      async () => {
        const response = await permissionAwareDocumentService.deleteDocument(id, token);
        setDocuments(documents.filter(doc => doc.id !== id));
        fetchDocuments(token, true);
        return response;
      },
      {
        successMessage: 'Document deleted successfully!',
        permissionDeniedMessage: 'You don\'t have permission to delete documents.'
      }
    );
  };

  const handleEdit = (id: string) => {
    // TODO: Implement edit functionality
    toast.info('Edit functionality coming soon');
  };

  // Update upload to use api/document.ts
  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) {
      setFormError('Authentication token not available');
      return;
    }
    if (!form.file) {
      setFormError('Please select a PDF file to upload');
      return;
    }
    try {
      const formData = new FormData();
      formData.append("title", form.title);
      if (form.description) formData.append("description", form.description);
      formData.append("file", form.file!);
      
      const result = await permissionAwareDocumentService.createDocument(formData, token);
      if (result.success && result.data) {
        setUploadOpen(false);
        setForm({ title: "", description: "", file: undefined });
        addDocument(result.data);
        fetchDocuments(token, true);
      }
    } catch (err: any) {
      setFormError(err.message || 'Upload failed');
    }
  };

  if (loading) {
    return <div className="py-8 text-center text-gray-500 dark:text-gray-400">Loading documents...</div>;
  }
  if (error) {
    return <div className="py-8 text-center text-red-500 dark:text-red-400">{error}</div>;
  }

  // Filter documents based on showArchived and showRecentlyUpdated state
  let filteredDocuments = documents;
  
  if (showRecentlyUpdated) {
    filteredDocuments = filteredDocuments.filter(doc => doc.isRecentlyUpdated);
  } else if (showArchived) {
    filteredDocuments = filteredDocuments;
  } else {
    filteredDocuments = filteredDocuments.filter(doc => doc.status !== 'OBSOLETE');
  }

  return (
    <TooltipProvider>
      <div className="w-full space-y-4">
        {/* Header with Upload Button and Filter Toggle */}
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-2">
            {isMR && (
              <>
                <Button
                  variant={showRecentlyUpdated ? "default" : "outline"}
                  size="sm"
                  onClick={() => {
                    setShowRecentlyUpdated(!showRecentlyUpdated);
                    if (showRecentlyUpdated) setShowArchived(false);
                  }}
                  className="flex items-center gap-2"
                >
                  <RefreshCw className="h-4 w-4" />
                  {showRecentlyUpdated ? "Show All" : "Recently Updated"}
                </Button>
                {!showRecentlyUpdated && documents.some(doc => doc.isRecentlyUpdated) && (
                  <span className="text-sm text-gray-500">
                    ({documents.filter(doc => doc.isRecentlyUpdated).length} updated)
                  </span>
                )}
                <Button
                  variant={showArchived ? "default" : "outline"}
                  size="sm"
                  onClick={() => {
                    setShowArchived(!showArchived);
                    if (showArchived) setShowRecentlyUpdated(false);
                  }}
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
            ) : showRecentlyUpdated ? (
              "No recently updated documents found."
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
                        : doc.isRecentlyUpdated
                        ? "bg-green-50 dark:bg-green-900/20 border-l-4 border-l-green-500"
                        : index % 2 === 0 
                        ? "bg-white dark:bg-gray-900" 
                        : "bg-gray-50 dark:bg-gray-800"
                    } hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors relative`}
                  >
                    <TableCell className="px-6 py-4 text-sm text-gray-900 dark:text-gray-100">
                      <div className="flex items-center gap-2">
                        {doc.title}
                        {doc.isRecentlyUpdated && (
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <div className="flex items-center gap-1 text-green-600 dark:text-green-400">
                                <RefreshCw className="h-3 w-3 animate-pulse" />
                                <span className="text-xs font-medium">Updated</span>
                              </div>
                            </TooltipTrigger>
                            <TooltipContent className="bg-gray-800 text-white dark:bg-gray-200 dark:text-gray-900">
                              <div className="text-xs">
                                <div className="font-medium">Recently Updated</div>
                                <div>This document was updated via change request</div>
                                {doc.lastUpdatedViaChangeRequest && (
                                  <div className="text-gray-300 dark:text-gray-600 mt-1">
                                    {new Date(doc.lastUpdatedViaChangeRequest).toLocaleDateString()}
                                  </div>
                                )}
                              </div>
                            </TooltipContent>
                          </Tooltip>
                        )}
                      </div>
                    </TableCell>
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
                            size="sm"
                            onClick={() => router.push(`/documents/${doc.id}`)}
                            className="text-indigo-600 hover:text-indigo-800 dark:text-indigo-400 dark:hover:text-indigo-300 px-3"
                            aria-label="View Details"
                          >
                            View Details
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent className="bg-gray-800 text-white dark:bg-gray-200 dark:text-gray-900">
                          View full document details
                        </TooltipContent>
                      </Tooltip>

                      {/* Dropdown Menu for All Actions (Modern UI) */}
                      {isMR && (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="outline" size="sm" className="h-8 w-auto px-3">
                              More Actions
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-56">
                            {/* Publish only for DRAFT */}
                            {doc.status === "DRAFT" && (
                              <DropdownMenuItem onClick={() => handlePublish(doc.id)}>
                                Publish Document
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuItem onClick={() => handleEdit(doc.id)}>
                              Edit Document
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            {doc.status !== "OBSOLETE" && (
                              <DropdownMenuItem 
                                onClick={() => setConfirmArchive(doc.id)}
                                className="text-yellow-700 focus:text-yellow-700"
                              >
                                Archive Document
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuItem 
                              onClick={() => setConfirmDeleteId(doc.id)}
                              className="text-red-700 focus:text-red-700"
                            >
                              Delete Permanently
                            </DropdownMenuItem>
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
                    setForm((f) => ({ ...f, file: e.target.files?.[0] || undefined }))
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

        {/* Remove submit for approval, resubmit, and related modals */}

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
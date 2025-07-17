import { roleCheck, hasDefaultRole } from "@/utils/roleUtils";
import { useAuth } from "@/context/auth-context";
import { useDocumentsStore } from '@/store/documentsStore';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Upload, Archive, Edit, ExternalLink, Send, MoreHorizontal } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';

export function MrDocumentTable({ uploadOpen, setUploadOpen }: { uploadOpen: boolean, setUploadOpen: (open: boolean) => void }) {
  const { token, user } = useAuth();
  const router = useRouter();
  const { documents, setDocuments, updateDocument, loading, error, fetchDocuments } = useDocumentsStore();
  const [confirmArchive, setConfirmArchive] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Debug logs for user and MR check
  console.log('DEBUG user object in MrDocumentTable:', user);
  console.log('DEBUG user.data:', user?.data);
  console.log('DEBUG user.data.defaultRole:', user?.data?.defaultRole);
  console.log('DEBUG user.data.defaultRole.name:', user?.data?.defaultRole?.name);
  console.log('DEBUG roleName passed:', 'MR');
  const isMR = user?.data ? hasDefaultRole(user.data, 'MR') : false;
  console.log('DEBUG hasDefaultRole(user.data, "MR") result:', isMR);

  // Archive handler (example, adjust as needed)
  const handleArchive = async (id: string) => {
    try {
      // Replace with your actual API call
      // await archiveDocument(token, id);
      updateDocument(id, { status: 'OBSOLETE' });
      toast.success('Document archived successfully!');
      if (token) fetchDocuments(token, true);
    } catch (err: any) {
      toast.error(err.message || 'Failed to archive document');
    } finally {
      setConfirmArchive(null);
    }
  };

  // Delete handler (example, adjust as needed)
  const handleDelete = async (id: string) => {
    try {
      // Replace with your actual API call
      // await deleteDocument(token, id);
      setDocuments(documents.filter(doc => doc.id !== id));
      toast.success('Document deleted successfully!');
      if (token) fetchDocuments(token, true);
    } catch (err: any) {
      toast.error(err.message || 'Failed to delete document');
    } finally {
      setConfirmDeleteId(null);
    }
  };

  if (loading) {
    return <div className="py-8 text-center text-gray-500 dark:text-gray-400">Loading documents...</div>;
  }
  if (error) {
    return <div className="py-8 text-center text-red-500 dark:text-red-400">{error}</div>;
  }

  // Filter documents as needed (e.g., showArchived state)
  const filteredDocuments = documents;

  return (
    <div className="w-full space-y-4">
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-2">
          {isMR && (
            <Button onClick={() => setUploadOpen(true)} className="bg-primary hover:bg-primary/90 text-white">
              <Upload className="mr-2 h-4 w-4" />
              Upload Document
            </Button>
          )}
        </div>
      </div>
      {!filteredDocuments.length ? (
        <div className="py-8 text-center text-gray-500 dark:text-gray-400">
          No documents found.
        </div>
      ) : (
        <div className="rounded-lg border bg-white dark:bg-gray-900 shadow-sm overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-gray-50 dark:bg-gray-800">
                <TableHead className="px-6 py-3 text-left text-sm font-medium text-gray-900 dark:text-gray-100">Title</TableHead>
                <TableHead className="px-6 py-3 text-left text-sm font-medium text-gray-900 dark:text-gray-100">Type</TableHead>
                <TableHead className="px-6 py-3 text-left text-sm font-medium text-gray-900 dark:text-gray-100">Status</TableHead>
                <TableHead className="px-6 py-3 text-left text-sm font-medium text-gray-900 dark:text-gray-100">Owner</TableHead>
                <TableHead className="px-6 py-3 text-left text-sm font-medium text-gray-900 dark:text-gray-100">Uploaded</TableHead>
                <TableHead className="px-6 py-3 text-left text-sm font-medium text-gray-900 dark:text-gray-100">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredDocuments.map((doc, index) => (
                <TableRow key={doc.id}>
                  <TableCell className="px-6 py-4 text-sm text-gray-900 dark:text-gray-100">{doc.title}</TableCell>
                  <TableCell className="px-6 py-4 text-sm text-gray-900 dark:text-gray-100">{doc.type}</TableCell>
                  <TableCell className="px-6 py-4 text-sm text-gray-900 dark:text-gray-100">{doc.status}</TableCell>
                  <TableCell className="px-6 py-4 text-sm text-gray-900 dark:text-gray-100">{doc.owner?.firstName} {doc.owner?.lastName}</TableCell>
                  <TableCell className="px-6 py-4 text-sm text-gray-900 dark:text-gray-100">{new Date(doc.createdAt).toLocaleDateString()}</TableCell>
                  <TableCell className="px-6 py-4 flex items-center gap-2">
                    <Button variant="ghost" size="icon" onClick={() => router.push(`/documents/${doc.id}`)}>
                      <ExternalLink className="h-4 w-4" />
                    </Button>
                    {isMR && (
                      <>
                        <Button variant="ghost" size="icon" onClick={() => setConfirmArchive(doc.id)}>
                          <Archive className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => setConfirmDeleteId(doc.id)}>
                          <Edit className="h-4 w-4" />
                        </Button>
                      </>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
      {/* Archive Confirmation Dialog */}
      {isMR && (
        <Dialog open={!!confirmArchive} onOpenChange={() => setConfirmArchive(null)}>
          <DialogContent>
            <DialogTitle>Archive Document</DialogTitle>
            <div>Are you sure you want to archive this document?</div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setConfirmArchive(null)}>
                Cancel
              </Button>
              <Button variant="destructive" onClick={() => confirmArchive && handleArchive(confirmArchive)}>
                Confirm
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
      {/* Delete Confirmation Dialog */}
      {isMR && (
        <Dialog open={!!confirmDeleteId} onOpenChange={() => setConfirmDeleteId(null)}>
          <DialogContent>
            <DialogTitle>Delete Document</DialogTitle>
            <div>Are you sure you want to delete this document?</div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setConfirmDeleteId(null)}>
                Cancel
              </Button>
              <Button variant="destructive" onClick={() => confirmDeleteId && handleDelete(confirmDeleteId)}>
                Delete
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
} 
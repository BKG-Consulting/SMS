"use client";

import { useAuth } from "@/context/auth-context";
import { useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { ArrowLeft, FileText, User, Building, AlertTriangle, Loader2, Send } from "lucide-react";
import { useDocumentsStore, Document } from "@/store/documentsStore";

interface ChangeRequestForm {
  clauseNumber: string;
  currentClause: string;
  proposedChange: string;
  justification: string;
}

export default function ChangeRequestPage() {
  const { token, user } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const documentId = searchParams.get('documentId');
  
  // Use Zustand store for documents
  const { getDocument, documents } = useDocumentsStore();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState<ChangeRequestForm>({
    clauseNumber: '',
    currentClause: '',
    proposedChange: '',
    justification: ''
  });
  const [error, setError] = useState<string | null>(null);

  // Get document from store
  const document = documentId ? getDocument(documentId) : null;

  // Debug logging
  console.log('ChangeRequestPage Debug:', {
    documentId,
    totalDocuments: documents.length,
    documentFound: !!document,
    documentTitle: document?.title,
    allDocumentIds: documents.map(d => d.id)
  });

  useEffect(() => {
    if (!documentId) {
      toast.error('No document selected for change request');
      router.push('/documents');
      return;
    }

    // Wait a bit for documents to be loaded if store is empty
    if (documents.length === 0) {
      console.log('No documents in store, waiting...');
      const timer = setTimeout(() => {
        const storeState = useDocumentsStore.getState();
        console.log('After timeout - Store state:', {
          documentsCount: storeState.documents.length,
          documentIds: storeState.documents.map(d => d.id)
        });
        
        if (storeState.documents.length === 0) {
          toast.error('No documents loaded. Please go back and try again.');
          router.push('/documents');
        }
      }, 2000); // Wait 2 seconds
      
      return () => clearTimeout(timer);
    }

    // Check if document exists in store
    if (!document) {
      const storeState = useDocumentsStore.getState();
      console.log('Document not found in store:', { 
        documentId, 
        availableDocuments: storeState.documents.map(d => ({ id: d.id, title: d.title })),
        totalDocuments: storeState.documents.length,
        storeState: storeState
      });
      toast.error('Document not found in store. Please try again.');
      router.push('/documents');
      return;
    }

    console.log('Document found in store:', { 
      documentId, 
      documentTitle: document.title,
      documentOwner: document.owner,
      documentStatus: document.status
    });
    
    setLoading(false);
  }, [document, documentId, router, documents.length]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    // Show loading toast
    const loadingToastId = toast.loading('Submitting change request...');

    try {
      console.log('Submitting change request:', {
        documentId,
        form,
        token: token ? 'Present' : 'Missing'
      });

      const res = await fetch(`https://dualdauth.onrender.com/api/documents/${documentId}/change-request`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(form),
      });

      console.log('Change request response status:', res.status);

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        console.error('Change request error:', errorData);
        
        // Dismiss loading toast
        toast.dismiss(loadingToastId);
        
        let errorMessage = 'Failed to submit change request';
        
        if (errorData.message) {
          errorMessage = errorData.message;
        } else if (res.status === 401) {
          errorMessage = 'Authentication failed. Please log in again.';
        } else if (res.status === 403) {
          errorMessage = 'You do not have permission to submit change requests for this document.';
        } else if (res.status === 404) {
          errorMessage = 'Document not found. Please check the document ID.';
        } else if (res.status === 422) {
          errorMessage = 'Invalid request data. Please check your input.';
        } else if (res.status >= 500) {
          errorMessage = 'Server error. Please try again later.';
        }
        
        setError(errorMessage);
        toast.error(errorMessage);
        return;
      }

      const result = await res.json();
      console.log('Change request success:', result);
      
      // Dismiss loading toast
      toast.dismiss(loadingToastId);
      
      // Show success toast with details
      toast.success(
        `Change Request Submitted Successfully! Your request for clause ${form.clauseNumber} has been submitted and will be reviewed by HOD.`,
        {
          duration: 6000,
        }
      );

      // Navigate to document page with change requests tab
      setTimeout(() => {
        router.push(`/documents/${documentId}?tab=changeRequests&cr=${result.changeRequest?.id || 'new'}`);
      }, 1000);

    } catch (error: any) {
      console.error('Change request submission error:', error);
      
      // Dismiss loading toast
      toast.dismiss(loadingToastId);
      
      let errorMessage = 'Failed to submit change request';
      
      if (error.message) {
        if (error.message.includes('fetch')) {
          errorMessage = 'Network error. Please check your connection and try again.';
        } else if (error.message.includes('timeout')) {
          errorMessage = 'Request timed out. Please try again.';
        } else {
          errorMessage = error.message;
        }
      }
      
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-center h-64">
          <p className="text-gray-500">Loading...</p>
        </div>
      </div>
    );
  }

  if (!document) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-center h-64">
          <p className="text-red-500">Document not found. Please try again.</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-center h-64">
          <p className="text-red-500">User not authenticated. Please log in again.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      {/* Header */}
      <div className="mb-6">
        <Button
          variant="ghost"
          onClick={() => router.push('/documents')}
          className="mb-4"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Documents
        </Button>
        
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
          Submit Change Request
        </h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">
          Request changes to document clauses and sections
        </p>
      </div>

      {/* Compact Document Info */}
      <div className="mb-6 p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <FileText className="h-5 w-5 text-blue-600" />
            <div>
              <h3 className="font-semibold text-gray-900 dark:text-white">{document.title}</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                {document.type} • {document.owner?.firstName} {document.owner?.lastName}
              </p>
            </div>
              </div>
          <Badge variant={document.status === "PUBLISHED" ? "default" : "secondary"}>
                  {document.status}
          </Badge>
              </div>
            </div>

            {/* Department Warning */}
      {(!user.userDepartmentRoles || user.userDepartmentRoles.length === 0) && (
        <div className="mb-6 p-4 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-yellow-600 mt-0.5" />
            <div>
              <h4 className="font-medium text-yellow-800 dark:text-yellow-200">Department Assignment Required</h4>
              <p className="text-sm text-yellow-700 dark:text-yellow-300 mt-1">
                You are not assigned to any department. System administrators will review your change request.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Change Request Form */}
      <Card>
        <CardHeader>
          <CardTitle>Change Request Details</CardTitle>
          <CardDescription>
            Specify the clause and changes you want to request
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <Label htmlFor="clauseNumber" className="text-sm font-medium">
                Clause Number <span className="text-red-500">*</span>
              </Label>
              <Input
                id="clauseNumber"
                placeholder="e.g., 1.3, 2.1, 3.4.2"
                value={form.clauseNumber}
                onChange={(e) => setForm(prev => ({ ...prev, clauseNumber: e.target.value }))}
                required
              />
              <p className="text-xs text-gray-500 mt-1">
                Enter the specific clause number you want to change
              </p>
              </div>
            </div>

            <div>
              <Label htmlFor="currentClause" className="text-sm font-medium">
                Current Clause Text <span className="text-red-500">*</span>
              </Label>
              <Textarea
                id="currentClause"
                placeholder="Copy the current text of the clause as it appears in the document..."
                value={form.currentClause}
                onChange={(e) => setForm(prev => ({ ...prev, currentClause: e.target.value }))}
                rows={3}
                required
              />
            </div>

            <div>
              <Label htmlFor="proposedChange" className="text-sm font-medium">
                Proposed Change <span className="text-red-500">*</span>
              </Label>
              <Textarea
                id="proposedChange"
                placeholder="Enter the new text you propose for this clause..."
                value={form.proposedChange}
                onChange={(e) => setForm(prev => ({ ...prev, proposedChange: e.target.value }))}
                rows={3}
                required
              />
            </div>

            <div>
              <Label htmlFor="justification" className="text-sm font-medium">
                Justification for Change <span className="text-red-500">*</span>
              </Label>
              <Textarea
                id="justification"
                placeholder="Explain why this change is necessary and what benefits it will provide..."
                value={form.justification}
                onChange={(e) => setForm(prev => ({ ...prev, justification: e.target.value }))}
                rows={3}
                required
              />
            </div>

            {/* Error Display */}
            {error && (
              <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="h-5 w-5 text-red-600 mt-0.5 flex-shrink-0" />
                  <div>
                    <h4 className="font-medium text-red-800 dark:text-red-200">Submission Error</h4>
                    <p className="text-sm text-red-700 dark:text-red-300 mt-1">
                      {error}
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div className="flex gap-4 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => router.push('/documents')}
                disabled={submitting}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={submitting}
                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white"
              >
                {submitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Submitting...
                  </>
                ) : (
                  <>
                    <Send className="mr-2 h-4 w-4" />
                    Submit Change Request
                  </>
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
} 
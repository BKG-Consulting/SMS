"use client";

import { useAuth } from "@/context/auth-context";
import { useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "react-toastify";
import { ArrowLeft, FileText, User, Building, Users } from "lucide-react";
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
    
    if (!form.clauseNumber.trim() || !form.currentClause.trim() || 
        !form.proposedChange.trim() || !form.justification.trim()) {
      toast.error('Please fill in all required fields');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`http://localhost:4000/api/documents/${documentId}/change-request`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}` 
        },
        body: JSON.stringify(form),
      });

      if (!res.ok) {
        const error = await res.json().catch(() => ({}));
        throw new Error(error.message || 'Failed to submit change request');
      }

      toast.success('Change request submitted successfully! Your HOD will be notified for approval.');
      router.push('/documents');
    } catch (err: any) {
      toast.error(err.message || 'Failed to submit change request');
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
    <div className="container mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <Button
          variant="ghost"
          onClick={() => router.push('/documents')}
          className="mb-4"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Documents
        </Button>
        
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
          Submit Change Request
        </h1>
        <p className="text-gray-600 dark:text-gray-400 mt-2">
          Request changes to document clauses and sections
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-2">
        {/* Document Information */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Document Information
            </CardTitle>
            <CardDescription>
              Details of the document you're requesting changes for
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                Document Title
              </Label>
              <p className="text-lg font-semibold text-gray-900 dark:text-white mt-1">
                {document.title}
              </p>
            </div>

            {document.description && (
              <div>
                <Label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  Description
                </Label>
                <p className="text-gray-600 dark:text-gray-400 mt-1">
                  {document.description}
                </p>
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  Document Type
                </Label>
                <p className="text-gray-600 dark:text-gray-400 mt-1">
                  {document.type}
                </p>
              </div>
              <div>
                <Label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  Status
                </Label>
                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium mt-1 ${
                  document.status === "APPROVED"
                    ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                    : document.status === "DRAFT"
                    ? "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200"
                    : document.status === "UNDER_REVIEW"
                    ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200"
                    : "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200"
                }`}>
                  {document.status}
                </span>
              </div>
            </div>

            {document.owner && (
              <div>
                <Label className="text-sm font-medium text-gray-700 dark:text-gray-300 flex items-center gap-1">
                  <User className="h-4 w-4" />
                  Document Owner
                </Label>
                <p className="text-gray-600 dark:text-gray-400 mt-1">
                  {document.owner.firstName} {document.owner.lastName}
                </p>
                <p className="text-sm text-gray-500 dark:text-gray-500">
                  {document.owner.email}
                </p>
              </div>
            )}

            {document.currentVersion && (
              <div>
                <Label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  Current Version
                </Label>
                <p className="text-gray-600 dark:text-gray-400 mt-1">
                  Version {document.currentVersion.version}
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Requesting Officer Information */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Requesting Officer
            </CardTitle>
            <CardDescription>
              Your information and department details
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label className="text-sm font-medium text-gray-700 dark:text-gray-300 flex items-center gap-1">
                <User className="h-4 w-4" />
                Requesting Officer
              </Label>
              <p className="text-gray-600 dark:text-gray-400 mt-1">
                {user.firstName} {user.lastName}
              </p>
              <p className="text-sm text-gray-500 dark:text-gray-500">
                {user.email}
              </p>
            </div>

            {user.department ? (
              <div>
                <Label className="text-sm font-medium text-gray-700 dark:text-gray-300 flex items-center gap-1">
                  <Building className="h-4 w-4" />
                  Department
                </Label>
                <p className="text-gray-600 dark:text-gray-400 mt-1">
                  {user.department.name}
                  {user.department.code && (
                    <span className="text-sm text-gray-500 ml-2">
                      ({user.department.code})
                    </span>
                  )}
                </p>
                
                {user.department.hod ? (
                  <div className="mt-2 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                    <Label className="text-sm font-medium text-blue-700 dark:text-blue-300">
                      Head of Department
                    </Label>
                    <p className="text-blue-600 dark:text-blue-400 mt-1">
                      {user.department.hod.firstName} {user.department.hod.lastName}
                    </p>
                    <p className="text-sm text-blue-500 dark:text-blue-500">
                      {user.department.hod.email}
                    </p>
                    <p className="text-xs text-blue-600 dark:text-blue-400 mt-1">
                      Your HOD will be notified for approval of this change request.
                    </p>
                  </div>
                ) : (
                  <div className="mt-2 p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg">
                    <p className="text-yellow-700 dark:text-yellow-300 text-sm">
                      ⚠️ Your department does not have an assigned HOD. System administrators will review your change request.
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <div className="p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg">
                <p className="text-yellow-700 dark:text-yellow-300 text-sm">
                  ⚠️ You are not assigned to any department. System administrators will review your change request.
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Change Request Form */}
      <Card className="mt-8">
        <CardHeader>
          <CardTitle>Change Request Details</CardTitle>
          <CardDescription>
            Specify the clause and changes you want to request
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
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

            <div>
              <Label htmlFor="currentClause" className="text-sm font-medium">
                Current Clause Text <span className="text-red-500">*</span>
              </Label>
              <Textarea
                id="currentClause"
                placeholder="Copy the current text of the clause as it appears in the document..."
                value={form.currentClause}
                onChange={(e) => setForm(prev => ({ ...prev, currentClause: e.target.value }))}
                rows={4}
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
                rows={4}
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
                rows={4}
                required
              />
            </div>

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
                className="flex-1"
              >
                {submitting ? 'Submitting...' : 'Submit Change Request'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
} 
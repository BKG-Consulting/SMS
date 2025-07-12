'use client';

import React, { useState, useEffect } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';
import { generateAuditReport, type AuditReportDocument } from '@/api/auditReportService';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from 'sonner';
import { 
  Loader2, 
  FileText, 
  ArrowLeft,
  CheckCircle,
  Eye
} from 'lucide-react';
import Link from 'next/link';

export default function AuditReportPage() {
  const { accessToken } = useAuthStore();
  const searchParams = useSearchParams();
  const router = useRouter();
  const auditId = searchParams.get('auditId');
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [generatedDocument, setGeneratedDocument] = useState<AuditReportDocument | null>(null);
  const [hasAttemptedGeneration, setHasAttemptedGeneration] = useState(false);

  useEffect(() => {
    if (auditId && accessToken && !hasAttemptedGeneration) {
      setHasAttemptedGeneration(true);
      generateReport();
    }
  }, [auditId, accessToken, hasAttemptedGeneration]);

  const generateReport = async () => {
    if (!auditId || !accessToken) return;
    
    setLoading(true);
    setError(null);
    
    try {
      const response = await generateAuditReport(auditId, accessToken);
      if (response.document) {
        setGeneratedDocument(response.document);
        if (response.message && response.message.toLowerCase().includes('already exists')) {
          toast.info('A report for this audit already exists. Redirecting you to the report...');
        } else {
          toast.success('Audit report generated successfully');
        }
      } else {
        throw new Error(response.message || 'Failed to generate audit report');
      }
    } catch (err: any) {
      setError(err.message);
      toast.error(err.message || 'Failed to generate audit report');
    } finally {
      setLoading(false);
    }
  };

  const handleViewReport = () => {
    if (generatedDocument) {
      router.push(`/documents/${generatedDocument.id}`);
    }
  };

  const handleRetry = () => {
    setError(null);
    setGeneratedDocument(null);
    setHasAttemptedGeneration(false);
    generateReport();
  };

  if (!auditId) {
    return (
      <div className="p-6">
        <Card>
          <CardContent className="p-6">
            <div className="text-center text-gray-500">
              <FileText className="mx-auto h-12 w-12 mb-4" />
              <h3 className="text-lg font-semibold mb-2">No Audit Selected</h3>
              <p>Please select an audit to generate a report.</p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="p-6">
        <Card>
          <CardContent className="p-6">
            <div className="text-center">
              <Loader2 className="mx-auto h-8 w-8 animate-spin mb-4" />
              <p>Generating audit report...</p>
              <p className="text-sm text-gray-500 mt-2">This may take a few moments</p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <Card>
          <CardContent className="p-6">
            <div className="text-center text-red-500">
              <FileText className="mx-auto h-12 w-12 mb-4" />
              <h3 className="text-lg font-semibold mb-2">Error</h3>
              <p>{error}</p>
              <Button onClick={handleRetry} className="mt-4">
                Try Again
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (generatedDocument) {
    return (
      <div className="p-6">
        <div className="max-w-2xl mx-auto">
          {/* Header */}
          <div className="mb-6">
            <Link href="/auditors">
              <Button variant="ghost" size="sm" className="mb-4">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Dashboard
              </Button>
            </Link>
            <h1 className="text-2xl font-bold text-gray-900">Audit Report Generated</h1>
            <p className="text-gray-600">Your audit report has been created and saved as a document.</p>
          </div>

          {/* Success Card */}
          <Card className="border-green-200 bg-gradient-to-r from-green-50 to-emerald-50">
            <CardHeader>
              <CardTitle className="text-green-800 flex items-center gap-2">
                <CheckCircle className="h-5 w-5" />
                Report Generated Successfully
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="bg-white p-4 rounded-lg border border-green-200">
                <h3 className="font-semibold text-gray-900 mb-2">{generatedDocument.title}</h3>
                {generatedDocument.description && (
                  <p className="text-gray-600 text-sm mb-3">{generatedDocument.description}</p>
                )}
                <div className="flex items-center justify-between text-sm text-gray-500">
                  <span>Document ID: {generatedDocument.id}</span>
                  <span>Status: {generatedDocument.status}</span>
                </div>
              </div>

              <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                <h4 className="font-semibold text-blue-800 mb-2">What's Next?</h4>
                <ul className="text-sm text-blue-700 space-y-1">
                  <li>• View the report using the secure document viewer</li>
                  <li>• Print the report directly from the viewer</li>
                  <li>• Download the PDF for offline access</li>
                  <li>• Share the document link with authorized users</li>
                </ul>
              </div>

              <div className="flex gap-3">
                <Button onClick={handleViewReport} className="flex-1">
                  <Eye className="h-4 w-4 mr-2" />
                  View Report
                </Button>
                <Button variant="outline" onClick={() => router.push('/documents')}>
                  <FileText className="h-4 w-4 mr-2" />
                  Go to Documents
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  // If we have auditId and accessToken but no document yet, show a loading state
  if (auditId && accessToken && !generatedDocument && !loading && !error) {
    return (
      <div className="p-6">
        <Card>
          <CardContent className="p-6">
            <div className="text-center">
              <Loader2 className="mx-auto h-8 w-8 animate-spin mb-4" />
              <p>Preparing to generate audit report...</p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return null;
} 
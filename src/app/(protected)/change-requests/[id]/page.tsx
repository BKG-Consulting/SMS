"use client";
import { getChangeRequest } from '@/api/changeRequest';
import { useAuth } from '@/context/auth-context';
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { toast } from 'react-toastify';
import { ArrowLeft } from 'lucide-react';
import type { ChangeRequest } from '@/api/changeRequest';

export default function ChangeRequestDetailsPage() {
  const { token } = useAuth();
  const router = useRouter();
  const params = useParams();
  const id = typeof params.id === 'string' ? params.id : Array.isArray(params.id) ? params.id[0] : '';

  const [loading, setLoading] = useState(true);
  const [changeRequest, setChangeRequest] = useState<ChangeRequest | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id || !token) return;
    setLoading(true);
    getChangeRequest(id, token)
      .then(setChangeRequest)
      .catch((err) => {
        setError(err.message || 'Failed to load change request');
        toast.error(err.message || 'Failed to load change request');
      })
      .finally(() => setLoading(false));
  }, [id, token]);

  if (loading) {
    return <div className="p-8 text-center text-gray-500">Loading change request...</div>;
  }
  if (error) {
    return <div className="p-8 text-center text-red-500">{error}</div>;
  }
  if (!changeRequest) {
    return <div className="p-8 text-center text-red-500">Change request not found.</div>;
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <Button variant="ghost" onClick={() => router.push('/change-requests')} className="mb-4">
        <ArrowLeft className="mr-2 h-4 w-4" />
        Back to Change Requests
      </Button>
      <Card>
        <CardHeader>
          <CardTitle>Change Request Details</CardTitle>
          <CardDescription>
            Status: <span className="font-semibold">{changeRequest.status}</span>
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <strong>Document:</strong> {changeRequest.document?.title || 'N/A'}
          </div>
          <div>
            <strong>Clause Number:</strong> {changeRequest.clauseNumber}
          </div>
          <div>
            <strong>Current Clause:</strong> {changeRequest.currentClause}
          </div>
          <div>
            <strong>Proposed Change:</strong> {changeRequest.proposedChange}
          </div>
          <div>
            <strong>Justification:</strong> {changeRequest.justification}
          </div>
          <div>
            <strong>Requested By:</strong> {changeRequest.requestedBy?.firstName} {changeRequest.requestedBy?.lastName}
          </div>
          <div>
            <strong>Created At:</strong> {new Date(changeRequest.createdAt).toLocaleString()}
          </div>
        </CardContent>
      </Card>
    </div>
  );
} 
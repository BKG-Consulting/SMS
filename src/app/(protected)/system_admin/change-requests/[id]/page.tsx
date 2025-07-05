"use client";
import { useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';

export default function SystemAdminChangeRequestPage() {
  const router = useRouter();
  const params = useParams();
  const id = typeof params.id === 'string' ? params.id : Array.isArray(params.id) ? params.id[0] : '';

  useEffect(() => {
    if (id) {
      // Redirect to the main change-requests page
      router.replace(`/change-requests/${id}`);
    } else {
      // If no ID, redirect to change-requests list
      router.replace('/change-requests');
    }
  }, [id, router]);

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="text-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 dark:border-white mx-auto mb-4"></div>
        <p className="text-gray-600 dark:text-gray-400">Redirecting to change request...</p>
      </div>
    </div>
  );
} 
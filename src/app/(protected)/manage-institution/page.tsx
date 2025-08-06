'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function ManageInstitutionPage() {
  const router = useRouter();

  useEffect(() => {
    // Redirect to the new modular institution management system
    router.replace('/manage-institutions');
  }, [router]);

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-gray-100 p-6 md:p-8">
      <div className="max-w-7xl mx-auto">
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Redirecting to Institution Management...</p>
        </div>
      </div>
    </div>
  );
}
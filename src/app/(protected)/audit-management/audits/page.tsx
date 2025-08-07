'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function AuditsIndexPage() {
  const router = useRouter();

  useEffect(() => {
    // Redirect to audit programs page since individual audits are accessed through their program context
    router.push('/audit-management/audit-programs');
  }, [router]);

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex items-center justify-center py-12">
        <div className="flex items-center gap-3">
          <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
          <span className="text-gray-600">Redirecting to audit programs...</span>
        </div>
      </div>
    </div>
  );
} 
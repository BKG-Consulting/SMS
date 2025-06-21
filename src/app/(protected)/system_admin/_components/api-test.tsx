'use client';

import { useEffect, useState } from 'react';
import { dashboardService } from '@/api/dashboardService';

export function ApiTest() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const testApi = async () => {
      try {
        console.log('Testing API call...');
        const response = await dashboardService.getSystemAdminDashboard();
        console.log('API Test Response:', response);
        setData(response);
        setLoading(false);
      } catch (err) {
        console.error('API Test Error:', err);
        setError(err instanceof Error ? err.message : 'Unknown error');
        setLoading(false);
      }
    };

    testApi();
  }, []);

  if (loading) {
    return <div className="p-4 bg-blue-100">Loading API test...</div>;
  }

  if (error) {
    return <div className="p-4 bg-red-100 text-red-700">Error: {error}</div>;
  }

  return (
    <div className="p-4 bg-green-100">
      <h3 className="font-bold">API Test Success!</h3>
      <pre className="text-xs mt-2 overflow-auto">
        {JSON.stringify(data, null, 2)}
      </pre>
    </div>
  );
} 
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "https://auth-mfby.onrender.com/api";
import { useEffect, useState, useCallback } from "react";

export function useDocumentDetails(documentId: string | null, token: string | null) {
  const [document, setDocument] = useState<any>(null);
  const [versions, setVersions] = useState<any[]>([]);
  const [changeRequests, setChangeRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    if (!documentId || !token) return;
    setLoading(true);
    setError(null);
    try {
      const [docRes, verRes, crRes] = await Promise.all([
        fetch(`${API_BASE_URL}/api/documents/${documentId}`, {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store",
        }).then(r => r.ok ? r.json() : Promise.reject(r)),
        fetch(`${API_BASE_URL}/api/documents/${documentId}/versions`, {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store",
        }).then(r => r.ok ? r.json() : Promise.reject(r)),
        fetch(`${API_BASE_URL}/api/documents/${documentId}/change-requests`, {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store",
        }).then(r => r.ok ? r.json() : Promise.reject(r)),
      ]);
      
      setDocument(docRes.document);
      setVersions(verRes.versions);
      setChangeRequests(crRes.changeRequests);
      setLoading(false);
    } catch (err) {
      setError("Failed to fetch document details");
      setLoading(false);
    }
  }, [documentId, token]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return { document, versions, changeRequests, loading, error, refresh: fetchData };
} 
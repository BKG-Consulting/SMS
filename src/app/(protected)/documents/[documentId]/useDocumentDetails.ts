const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api";
import { useEffect, useState } from "react";

export function useDocumentDetails(documentId: string | null, token: string | null) {
  const [document, setDocument] = useState<any>(null);
  const [versions, setVersions] = useState<any[]>([]);
  const [changeRequests, setChangeRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!documentId || !token) return;
    setLoading(true);
    setError(null);
    Promise.all([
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
    ])
      .then(([docRes, verRes, crRes]) => {
        setDocument(docRes.document);
        setVersions(verRes.versions);
        setChangeRequests(crRes.changeRequests);
        setLoading(false);
      })
      .catch((err) => {
        setError("Failed to fetch document details");
        setLoading(false);
      });
  }, [documentId, token]);

  return { document, versions, changeRequests, loading, error };
} 
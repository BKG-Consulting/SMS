import { Document } from "@/store/documentsStore";

export async function uploadDocument(
  form: { title: string; description?: string; file: File },
  token: string
): Promise<Document> {
  const formData = new FormData();
  formData.append("title", form.title);
  if (form.description) formData.append("description", form.description);
  formData.append("file", form.file);

  const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "https://dualdauth.onrender.com"}/api/documents`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: formData,
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || "Failed to upload document");
  }
  const data = await res.json();
  return data.document as Document;
}

export async function fetchSecurePdfUrl(documentId: string, token: string): Promise<string> {
  const res = await fetch(
    `${process.env.NEXT_PUBLIC_API_URL || "https://dualdauth.onrender.com"}/api/documents/${documentId}/secure-view`,
    { headers: { Authorization: `Bearer ${token}` } }
  );
  if (!res.ok) throw new Error("Failed to fetch secure PDF URL");
  const data = await res.json();
  return data.url;
}

export async function submitDocumentForApproval(documentId: string, token: string): Promise<Document> {
  const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "https://dualdauth.onrender.com"}/api/documents/${documentId}/submit-for-approval`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${token}` },
  });
  if (!res.ok) throw new Error((await res.json()).message || 'Failed to submit document for approval');
  return (await res.json()).document;
}

export async function approveDocument(documentId: string, comment: string, token: string): Promise<Document> {
  const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "https://dualdauth.onrender.com"}/api/documents/${documentId}/approve`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ comment }),
  });
  if (!res.ok) throw new Error((await res.json()).message || 'Failed to approve document');
  return (await res.json()).document;
}

export async function rejectDocument(documentId: string, comment: string, token: string): Promise<Document> {
  const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "https://dualdauth.onrender.com"}/api/documents/${documentId}/reject`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ comment }),
  });
  if (!res.ok) throw new Error((await res.json()).message || 'Failed to reject document');
  return (await res.json()).document;
}

export async function archiveDocument(documentId: string, token: string) {
  const res = await fetch(
    `${process.env.NEXT_PUBLIC_API_URL || "https://dualdauth.onrender.com"}/api/documents/${documentId}/archive`,
    {
      method: "PATCH",
      headers: { Authorization: `Bearer ${token}` },
    }
  );
  if (!res.ok) throw new Error((await res.json()).message || "Failed to archive document");
}

export async function publishDocument(documentId: string, token: string) {
  const res = await fetch(
    `${process.env.NEXT_PUBLIC_API_URL || "https://dualdauth.onrender.com"}/api/documents/${documentId}/publish`,
    {
      method: "PATCH",
      headers: { Authorization: `Bearer ${token}` },
    }
  );
  if (!res.ok) throw new Error((await res.json()).message || "Failed to publish document");
}

export async function deleteDocument(documentId: string, token: string) {
  const res = await fetch(
    `${process.env.NEXT_PUBLIC_API_URL || "https://dualdauth.onrender.com"}/api/documents/${documentId}`,
    {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    }
  );
  if (!res.ok) throw new Error((await res.json()).message || "Failed to delete document");
}

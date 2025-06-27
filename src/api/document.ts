import { Document } from "@/store/documentsStore";

export async function uploadDocument(
  form: { title: string; description?: string; file: File },
  token: string
): Promise<Document> {
  const formData = new FormData();
  formData.append("title", form.title);
  if (form.description) formData.append("description", form.description);
  formData.append("file", form.file);

  const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000"}/api/documents`, {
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
    `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000"}/api/documents/${documentId}/secure-view`,
    { headers: { Authorization: `Bearer ${token}` } }
  );
  if (!res.ok) throw new Error("Failed to fetch secure PDF URL");
  const data = await res.json();
  return data.url;
}

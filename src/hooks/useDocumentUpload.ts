import { useState } from "react";
import { toast } from "react-toastify";
import { uploadDocument } from "@/api/document";
import { useDocumentsStore, Document } from "@/store/documentsStore";

export function useDocumentUpload(token: string | null) {
  const { addDocument } = useDocumentsStore();
  const [uploading, setUploading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const handleUpload = async (form: { title: string; description?: string; file: File | null }) => {
    setFormError(null);
    if (!token) {
      setFormError("Authentication token not available");
      return false;
    }
    if (!form.title.trim()) {
      setFormError("Title is required");
      return false;
    }
    if (!form.file) {
      setFormError("PDF file is required");
      return false;
    }
    setUploading(true);
    try {
      const document = await uploadDocument(form as { title: string; description?: string; file: File }, token);
      toast.success("Document uploaded successfully");
      addDocument(document);
      return true;
    } catch (err: any) {
      toast.error(err.message || "Upload failed");
      setFormError(err.message || "Upload failed");
      return false;
    } finally {
      setUploading(false);
    }
  };

  return { handleUpload, uploading, formError, setFormError };
} 
import { Document } from "@/store/documentsStore";
import { executeWithPermission } from "@/utils/permissionUtils";

// Base document service functions
const documentService = {
  // Get all documents
  getDocuments: async (token: string): Promise<{ documents: Document[] }> => {
    const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "https://dualdauth.onrender.com/api";
    const response = await fetch(`${API_BASE_URL}/documents`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.message || "Failed to fetch documents");
    }
    
    return response.json();
  },

  // Get document by ID
  getDocumentById: async (id: string, token: string): Promise<Document> => {
    const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "https://dualdauth.onrender.com/api";
    const response = await fetch(`${API_BASE_URL}/documents/${id}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.message || "Failed to fetch document");
    }
    
    return response.json();
  },

  // Upload document
  uploadDocument: async (formData: FormData, token: string): Promise<Document> => {
    const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "https://dualdauth.onrender.com/api";
    const response = await fetch(`${API_BASE_URL}/documents`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: formData,
    });
    
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.message || "Failed to upload document");
    }
    
    return response.json();
  },

  // Publish document
  publishDocument: async (id: string, token: string): Promise<Document> => {
    const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "https://dualdauth.onrender.com/api";
    const response = await fetch(`${API_BASE_URL}/documents/${id}/publish`, {
      method: "PATCH",
      headers: { 
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
    });
    
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.message || "Failed to publish document");
    }
    
    return response.json();
  },

  // Archive document
  archiveDocument: async (id: string, token: string): Promise<Document> => {
    const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "https://dualdauth.onrender.com/api";
    const response = await fetch(`${API_BASE_URL}/documents/${id}/archive`, {
      method: "PATCH",
      headers: { 
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
    });
    
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.message || "Failed to archive document");
    }
    
    return response.json();
  },

  // Delete document
  deleteDocument: async (id: string, token: string): Promise<void> => {
    const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "https://dualdauth.onrender.com/api";
    const response = await fetch(`${API_BASE_URL}/documents/${id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });
    
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.message || "Failed to delete document");
    }
  },

  // Submit document for approval
  submitForApproval: async (id: string, token: string): Promise<Document> => {
    const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "https://dualdauth.onrender.com/api";
    const response = await fetch(`${API_BASE_URL}/documents/${id}/submit-for-approval`, {
      method: "PATCH",
      headers: { 
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
    });
    
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.message || "Failed to submit document for approval");
    }
    
    return response.json();
  },

  // Approve document
  approveDocument: async (id: string, token: string): Promise<Document> => {
    const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "https://dualdauth.onrender.com/api";
    const response = await fetch(`${API_BASE_URL}/documents/${id}/approve`, {
      method: "PATCH",
      headers: { 
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
    });
    
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.message || "Failed to approve document");
    }
    
    return response.json();
  },

  // Reject document
  rejectDocument: async (id: string, reason: string, token: string): Promise<Document> => {
    const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "https://dualdauth.onrender.com/api";
    const response = await fetch(`${API_BASE_URL}/documents/${id}/reject`, {
      method: "PATCH",
      headers: { 
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ reason }),
    });
    
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.message || "Failed to reject document");
    }
    
    return response.json();
  }
};

// Permission-aware document service
export const permissionAwareDocumentService = {
  // Create document with permission check
  createDocument: async (formData: FormData, token?: string) => {
    const accessToken = token || useAuthStore.getState().accessToken || undefined;
    return executeWithPermission(
      'document:create',
      () => documentService.uploadDocument(formData, accessToken!),
      accessToken
    );
  },

  // Publish document with permission check
  publishDocument: async (id: string, token?: string) => {
    const accessToken = token || useAuthStore.getState().accessToken || undefined;
    return executeWithPermission(
      'document:publish',
      () => documentService.publishDocument(id, accessToken!),
      accessToken
    );
  },

  // Archive document with permission check
  archiveDocument: async (id: string, token?: string) => {
    const accessToken = token || useAuthStore.getState().accessToken || undefined;
    return executeWithPermission(
      'document:archive',
      () => documentService.archiveDocument(id, accessToken!),
      accessToken
    );
  },

  // Delete document with permission check
  deleteDocument: async (id: string, token?: string) => {
    const accessToken = token || useAuthStore.getState().accessToken || undefined;
    return executeWithPermission(
      'document:delete',
      () => documentService.deleteDocument(id, accessToken!),
      accessToken
    );
  },

  // Submit for approval with permission check
  submitForApproval: async (id: string, token?: string) => {
    const accessToken = token || useAuthStore.getState().accessToken || undefined;
    return executeWithPermission(
      'document:submitForApproval',
      () => documentService.submitForApproval(id, accessToken!),
      accessToken
    );
  },

  // Approve document with permission check
  approveDocument: async (id: string, token?: string) => {
    const accessToken = token || useAuthStore.getState().accessToken || undefined;
    return executeWithPermission(
      'document:approve',
      () => documentService.approveDocument(id, accessToken!),
      accessToken
    );
  },

  // Reject document with permission check
  rejectDocument: async (id: string, reason: string, token?: string) => {
    const accessToken = token || useAuthStore.getState().accessToken || undefined;
    return executeWithPermission(
      'document:reject',
      () => documentService.rejectDocument(id, reason, accessToken!),
      accessToken
    );
  },

  // Read operations (no permission check needed as they're handled by backend middleware)
  getDocuments: documentService.getDocuments,
  getDocumentById: documentService.getDocumentById,
};

// Import useAuthStore for token access
import { useAuthStore } from "@/store/authStore"; 
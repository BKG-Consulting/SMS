import { create } from "zustand";

export type DocumentVersion = {
  id: string;
  documentId: string;
  version: number;
  fileUrl: string;
  createdById: string;
  createdAt: string;
  changeRequestId?: string | null;
  status?: string;
  createdBy?: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
};

export type DocumentOwner = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
};

export type Document = {
  id: string;
  title: string;
  description?: string;
  type: string;
  status: string;
  tenantId: string;
  ownerId: string;
  currentVersionId?: string | null;
  auditId?: string | null;
  lastUpdatedViaChangeRequest?: string | null;
  isRecentlyUpdated?: boolean;
  createdAt: string;
  updatedAt: string;
  currentVersion?: DocumentVersion;
  owner?: DocumentOwner;
};

type DocumentsStore = {
  documents: Document[];
  setDocuments: (docs: Document[]) => void;
  addDocument: (doc: Document) => void;
  updateDocument: (id: string, updatedFields: Partial<Document>) => void;
  getDocument: (id: string) => Document | undefined;
};

export const useDocumentsStore = create<DocumentsStore & {
  loading: boolean;
  error: string | null;
  lastFetched: number | null;
  fetchDocuments: (token: string, forceRefresh?: boolean) => Promise<void>;
}>((set, get) => ({
  documents: [],
  loading: false,
  error: null,
  lastFetched: null,
  setDocuments: (docs) => set({ documents: docs }),
  addDocument: (doc) => set((state) => ({ documents: [doc, ...state.documents] })),
  updateDocument: (id, updatedFields) =>
    set((state) => ({
      documents: state.documents.map((doc) =>
        doc.id === id ? { ...doc, ...updatedFields } : doc
      ),
    })),
  getDocument: (id) => get().documents.find(doc => doc.id === id),
  fetchDocuments: async (token, forceRefresh = false) => {
    const { lastFetched, loading } = get();
    const now = Date.now();
    if (loading) return;
    if (!forceRefresh && lastFetched && now - lastFetched < 5 * 60 * 1000) return;
    set({ loading: true, error: null });
    try {
      const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "https://dualdauth.onrender.com/api";
      const res = await fetch(`${API_BASE_URL}/documents`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || "Failed to fetch documents");
      }
      const data = await res.json();
      set({ documents: Array.isArray(data.documents) ? data.documents : [], lastFetched: now });
    } catch (err: any) {
      set({ error: err.message || "Failed to load documents" });
    } finally {
      set({ loading: false });
    }
  },
}));
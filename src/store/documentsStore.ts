import { create } from "zustand";

export type DocumentVersion = {
  id: string;
  documentId: string;
  version: number;
  fileUrl: string;
  createdById: string;
  createdAt: string;
  changeRequestId?: string | null;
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

export const useDocumentsStore = create<DocumentsStore>((set, get) => ({
  documents: [],
  setDocuments: (docs) => set({ documents: docs }),
  addDocument: (doc) => set((state) => ({ documents: [doc, ...state.documents] })),
  updateDocument: (id, updatedFields) =>
    set((state) => ({
      documents: state.documents.map((doc) =>
        doc.id === id ? { ...doc, ...updatedFields } : doc
      ),
    })),
  getDocument: (id) => get().documents.find(doc => doc.id === id),
}));
import { create } from "zustand";

export type Tenant = {
  id: string;
  name: string;
  domain: string;
  email: string;
  type: string;
  logoUrl?: string | null;
  phone?: string | null;
  accreditationNumber?: string | null;
  establishedYear?: number | string | null;
  timezone?: string | null;
  currency?: string | null;
  status?: string;
  createdBy?: string;
  createdAt?: string;
  updatedAt?: string;
  departments?: any[];
  roles?: any[];
  // New fields from enhanced API
  _count?: {
    users: number;
    departments: number;
    campuses: number;
  };
};

type TenantsStore = {
  tenants: Tenant[];
  currentInstitution: Tenant | null;
  setTenants: (tenants: Tenant[]) => void;
  setCurrentInstitution: (institution: Tenant | null | ((prev: Tenant | null) => Tenant | null)) => void;
  getTenantById: (id: string) => Tenant | undefined;
  updateTenantInStore: (tenant: Tenant) => void;
};

export const useTenantsStore = create<TenantsStore>((set, get) => ({
  tenants: [],
  currentInstitution: null,
  setTenants: (tenants: Tenant[]) => set({ tenants }),
  setCurrentInstitution: (institutionOrUpdater) =>
    set((state) => ({
      currentInstitution:
        typeof institutionOrUpdater === "function"
          ? (institutionOrUpdater as (prev: Tenant | null) => Tenant | null)(state.currentInstitution)
          : institutionOrUpdater,
    })),
  getTenantById: (id: string) => get().tenants.find((t: Tenant) => t.id === id),
  updateTenantInStore: (tenant: Tenant) =>
    set((state) => ({
      tenants: state.tenants.map((t) => (t.id === tenant.id ? tenant : t)),
      currentInstitution:
        state.currentInstitution && state.currentInstitution.id === tenant.id
          ? tenant
          : state.currentInstitution,
    })),
})); 
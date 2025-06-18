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
};

type TenantsStore = {
  tenants: Tenant[];
  setTenants: (tenants: Tenant[]) => void;
  getTenantById: (id: string) => Tenant | undefined;
  updateTenantInStore: (tenant: Tenant) => void;
};

export const useTenantsStore = create<TenantsStore>((set, get) => ({
  tenants: [],
  setTenants: (tenants: Tenant[]) => set({ tenants }),
  getTenantById: (id: string) => get().tenants.find((t: Tenant) => t.id === id),
  updateTenantInStore: (tenant: Tenant) => set((state) => ({
    tenants: state.tenants.map((t) => (t.id === tenant.id ? tenant : t)),
  })),
})); 
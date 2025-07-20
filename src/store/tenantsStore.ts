import { create } from "zustand";
import type { Institution, InstitutionStatus } from "@/types/institution";
import * as tenantService from "@/api/tenantService";

interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

interface TenantsStore {
  tenants: Institution[];
  currentInstitution: Institution | null;
  loading: boolean;
  error: string | null;
  pagination: Pagination;
  search: string;
  setTenants: (tenants: Institution[], pagination?: Partial<Pagination>) => void;
  setCurrentInstitution: (institution: Institution | null | ((prev: Institution | null) => Institution | null)) => void;
  getTenantById: (id: string) => Institution | undefined;
  updateTenantInStore: (tenant: Institution) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  setSearch: (query: string) => void;
  setPagination: (pagination: Partial<Pagination>) => void;
  fetchTenants: (token: string, page?: number, search?: string) => Promise<void>;
  createTenant: (data: any, token: string) => Promise<void>;
  updateTenant: (id: string, data: any, token: string) => Promise<void>;
  deleteTenant: (id: string, token: string) => Promise<void>;
  suspendTenant: (id: string, token: string) => Promise<void>;
  refreshTenants: (token: string) => Promise<void>;
  reset: () => void;
}

const DEFAULT_PAGINATION: Pagination = {
  page: 1,
  limit: 10,
  total: 0,
  totalPages: 1,
};

export const useTenantsStore = create<TenantsStore>((set, get) => ({
  tenants: [],
  currentInstitution: null,
  loading: false,
  error: null,
  pagination: { ...DEFAULT_PAGINATION },
  search: "",
  setTenants: (tenants, pagination) => set((state) => ({
    tenants,
    pagination: { ...state.pagination, ...pagination },
  })),
  setCurrentInstitution: (institutionOrUpdater) =>
    set((state) => ({
      currentInstitution:
        typeof institutionOrUpdater === "function"
          ? (institutionOrUpdater as (prev: Institution | null) => Institution | null)(state.currentInstitution)
          : institutionOrUpdater,
    })),
  getTenantById: (id) => get().tenants.find((t) => t.id === id),
  updateTenantInStore: (tenant) =>
    set((state) => ({
      tenants: state.tenants.map((t) => (t.id === tenant.id ? tenant : t)),
      currentInstitution:
        state.currentInstitution && state.currentInstitution.id === tenant.id
          ? tenant
          : state.currentInstitution,
    })),
  setLoading: (loading) => set({ loading }),
  setError: (error) => set({ error }),
  setSearch: (query) => set({ search: query }),
  setPagination: (pagination) => set((state) => ({ pagination: { ...state.pagination, ...pagination } })),
  fetchTenants: async (token, page = 1, search = "") => {
    set({ loading: true, error: null });
    try {
      // TODO: Update tenantService.getInstitutions to support pagination/search if backend supports
      const res = await tenantService.getInstitutions(token); // Should return { tenants: Institution[] }
      set({ tenants: res.tenants || res.data || [], loading: false, error: null });
      // Optionally set pagination if returned
      if (res.pagination) set((state) => ({ pagination: { ...state.pagination, ...res.pagination } }));
    } catch (err: any) {
      set({ loading: false, error: err.message || "Failed to fetch tenants" });
    }
  },
  createTenant: async (data, token) => {
    set({ loading: true, error: null });
    try {
      const res = await tenantService.createInstitution(data, token);
      // After creation, refresh list
      await get().fetchTenants(token);
      set({ loading: false });
    } catch (err: any) {
      set({ loading: false, error: err.message || "Failed to create tenant" });
    }
  },
  updateTenant: async (id, data, token) => {
    set({ loading: true, error: null });
    try {
      const res = await tenantService.updateInstitution(id, data, token);
      get().updateTenantInStore(res.tenant || res.data);
      set({ loading: false });
    } catch (err: any) {
      set({ loading: false, error: err.message || "Failed to update tenant" });
    }
  },
  deleteTenant: async (id, token) => {
    set({ loading: true, error: null });
    try {
      await tenantService.deleteInstitution(id, token);
      // Remove from store
      set((state) => ({ tenants: state.tenants.filter((t) => t.id !== id), loading: false }));
    } catch (err: any) {
      set({ loading: false, error: err.message || "Failed to delete tenant" });
    }
  },
  suspendTenant: async (id, token) => {
    set({ loading: true, error: null });
    try {
      const res = await tenantService.suspendInstitution(id, token);
      get().updateTenantInStore(res.tenant || res.data);
      set({ loading: false });
    } catch (err: any) {
      set({ loading: false, error: err.message || "Failed to suspend tenant" });
    }
  },
  refreshTenants: async (token) => {
    await get().fetchTenants(token, get().pagination.page, get().search);
  },
  reset: () => set({
    tenants: [],
    currentInstitution: null,
    loading: false,
    error: null,
    pagination: { ...DEFAULT_PAGINATION },
    search: "",
  }),
})); 
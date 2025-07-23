// Enhanced Institution Management Types
export interface BaseEntity {
  id: string;
  createdAt: string;
  updatedAt: string;
  createdBy?: string;
}

export interface Institution extends BaseEntity {
  name: string;
  domain: string;
  email: string;
  type: InstitutionType;
  logoUrl?: string;
  phone?: string;
  accreditationNumber?: string;
  establishedYear?: number;
  timezone?: string;
  currency?: string;
  address?: string;
  city?: string;
  county?: string;
  country?: string;
  status: InstitutionStatus;
  // Computed fields
  _count?: {
    users: number;
    departments: number;
    campuses: number;
  };
  // Add these lines for compatibility with institution management hooks and UI
  departments?: Department[];
  roles?: Role[];
  users?: User[];
}

export type InstitutionType = 'UNIVERSITY' | 'COLLEGE' | 'SCHOOL' | 'INSTITUTE' | 'OTHER';
export type InstitutionStatus = 'ACTIVE' | 'INACTIVE' | 'SUSPENDED' | 'PENDING';

export interface Department extends BaseEntity {
  name: string;
  code: string;
  description?: string;
  hod?: User;
  tenantId: string;
  isActive: boolean;
}

export interface Role extends BaseEntity {
  name: string;
  description?: string;
  permissions: Permission[];
  tenantId: string;
  isSystemRole: boolean;
  isActive: boolean;
  // Advanced role management fields (from backend)
  loginDestination?: string; // Where to redirect after login
  defaultContext?: string;   // Default context to load
  isDefault?: boolean;       // Assign to new users by default?
  isRemovable?: boolean;     // Can this role be removed?
}

export interface Permission {
  id: string;
  name: string;
  resource: string;
  action: string;
  description?: string;
}

export interface User extends BaseEntity {
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  avatar?: string;
  departmentId?: string;
  department?: Department;
  roles: Role[];
  userRoles?: { role: Role }[];
  userDepartmentRoles?: any[]; // Add this line for department-role assignments
  isActive: boolean;
  isVerified: boolean;
  lastLoginAt?: string;
  tenantId: string;
  defaultRole?: { id: string; type: 'userRole' | 'userDepartmentRole' }; // <-- Added for UI toggle
}

// Form Data Types
export interface InstitutionFormData {
  name: string;
  domain: string;
  email: string;
  type: InstitutionType;
  logoUrl?: string;
  phone?: string;
  accreditationNumber?: string;
  establishedYear?: number;
  timezone?: string;
  currency?: string;
  address?: string;
  city?: string;
  county?: string;
  country?: string;
}

export interface DepartmentFormData {
  name: string;
  code: string;
  description?: string;
  hodId?: string;
}

export interface RoleFormData {
  name: string;
  description?: string;
  permissions: string[];
  // Advanced role management fields (optional for form)
  loginDestination?: string;
  defaultContext?: string;
  isDefault?: boolean;
  isRemovable?: boolean;
}

export interface UserFormData {
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  password?: string;
  departmentId: string;
  roleIds: string[];
}

export interface TenantFormData {
  name: string;
  domain: string;
  email: string;
  logoUrl: string;
  phone: string;
  type: string;
  county: string;
  address: string;
  city: string;
  timezone: string;
  currency: string;
  accreditationNumber: string;
  establishedYear: string;
  
  // Enhanced Branding Fields
  primaryColor: string;
  secondaryColor: string;
  tagline: string;
  description: string;
  website: string;
  country: string;
  postalCode: string;
  
  // Social Media
  socialMedia: {
    facebook: string;
    twitter: string;
    linkedin: string;
    instagram: string;
  };
  
  // SEO & Marketing
  metaTitle: string;
  metaDescription: string;
  metaKeywords: string;
  
  // Legal & Compliance
  registrationNumber: string;
  legalName: string;
  contactPerson: string;
  contactPhone: string;
  contactEmail: string;
  
  // Subscription & Billing
  subscriptionPlan: string;
  maxUsers: string;
  maxStorageGB: string;
  
  adminUser: {
    email: string;
    firstName: string;
    lastName: string;
    password: string;
    phone: string;
  };
}

export type TenantFormErrors = Partial<
  Omit<Record<keyof TenantFormData, string>, 'adminUser'>
> & {
  adminUser?: Partial<Record<keyof TenantFormData['adminUser'], string>> & { form?: string };
  form?: string;
};

// API Response Types
export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
  errors?: Record<string, string[]>;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// Table and UI Types
export interface TableColumn<T> {
  key: string;
  label: string;
  sortable?: boolean;
  filterable?: boolean;
  width?: string;
  className?: string;
  render?: (item: T) => React.ReactNode;
  align?: 'left' | 'center' | 'right';
}

export interface TableAction<T> {
  label: string | ((item: T) => string);
  icon?: React.ComponentType<{ className?: string }> | ((item: T) => React.ComponentType<{ className?: string }>);
  onClick: (item: T) => void;
  variant?: 'default' | 'destructive' | 'outline' | 'secondary' | 'ghost' | 'link';
  disabled?: boolean | ((item: T) => boolean);
  hidden?: (item: T) => boolean;
}

export interface FilterOption {
  label: string;
  value: string;
  count?: number;
  options?: { value: string; label: string }[];
}

export interface SortConfig {
  key: string;
  direction: 'asc' | 'desc';
}

export interface FilterConfig {
  key: string;
  value: string | string[];
  operator: 'equals' | 'contains' | 'in' | 'gt' | 'lt' | 'gte' | 'lte';
}

// Modal and Form Types
export interface ModalState<T> {
  isOpen: boolean;
  editingItem: T | null;
  deleteInfo?: {
    id: string;
    type: string;
    name: string;
    action: () => void;
  };
}

// Enhanced State Management Types
export interface InstitutionAnalytics {
  totalUsers: number;
  activeUsers: number;
  totalDepartments: number;
  activeDepartments: number;
  totalRoles: number;
  activeRoles: number;
  userGrowth: number;
  departmentUtilization: number;
}

export interface ComputedInstitutionData {
  activeUsers: User[];
  activeDepartments: Department[];
  activeRoles: Role[];
  systemRoles: Role[];
  customRoles: Role[];
  hodCandidates: User[];
  analytics: InstitutionAnalytics;
}

export interface InstitutionUIState {
  selectedTab: string;
  selectedItems: string[];
  searchQuery: string;
  viewMode: 'grid' | 'table';
  modalState: {
    isOpen: boolean;
    type: 'department' | 'role' | 'user' | null;
    mode: 'create' | 'edit';
    data?: any;
  };
}

export interface OptimisticUpdate<T> {
  id: string;
  data: Partial<T>;
  timestamp: number;
}

export interface OptimisticUpdates {
  users: Map<string, OptimisticUpdate<User>>;
  departments: Map<string, OptimisticUpdate<Department>>;
  roles: Map<string, OptimisticUpdate<Role>>;
}

export interface CacheState {
  lastFetched: number;
  cacheExpiry: number;
  isStale: boolean;
}

// Store Types
export interface InstitutionState {
  institution: Institution | null;
  users: User[];
  departments: Department[];
  roles: Role[];
  loading: boolean;
  error: string | null;
  filters: FilterConfig[];
  sortConfig: SortConfig;
  pagination: {
    page: number;
    limit: number;
    total: number;
  };
  cache: CacheState;
  optimisticUpdates: OptimisticUpdates;
  computedData: ComputedInstitutionData;
  ui: InstitutionUIState;
  rolesHasFetched?: boolean; // <-- Add this line for persistent roles fetch flag
}

export interface InstitutionActions {
  // Data fetching
  fetchInstitutionDetails: (tenantId: string) => Promise<void>;
  refreshData: () => Promise<void>;
  
  // CRUD operations
  createDepartment: (data: DepartmentFormData) => Promise<void>;
  updateDepartment: (id: string, data: Partial<DepartmentFormData>) => Promise<void>;
  deleteDepartment: (id: string) => Promise<void>;
  
  createRole: (data: RoleFormData) => Promise<void>;
  updateRole: (id: string, data: Partial<RoleFormData>) => Promise<void>;
  deleteRole: (id: string) => Promise<void>;
  
  createUser: (data: UserFormData) => Promise<void>;
  updateUser: (id: string, data: Partial<UserFormData>) => Promise<void>;
  deleteUser: (id: string) => Promise<void>;
  
  // UI state management
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  setFilters: (filters: FilterConfig[]) => void;
  setSortConfig: (sortConfig: SortConfig) => void;
  setPagination: (pagination: Partial<InstitutionState['pagination']>) => void;
  
  // Enhanced UI actions
  setSelectedTab: (tab: string) => void;
  setSelectedItems: (items: string[]) => void;
  setSearchQuery: (query: string) => void;
  setViewMode: (mode: 'grid' | 'table') => void;
  setModalState: (modalState: InstitutionUIState['modalState']) => void;
  
  // Cache management
  invalidateCache: () => void;
  clearOptimisticUpdates: () => void;
  
  // Reset
  reset: () => void;
}

export type InstitutionStore = InstitutionState & InstitutionActions;

// Validation Schemas (for Zod)
export const institutionValidationSchema = {
  name: { min: 2, max: 100 },
  domain: { min: 3, max: 50 },
  email: { type: 'email' },
  phone: { pattern: /^[\+]?[1-9][\d]{0,15}$/ },
  establishedYear: { min: 1800, max: new Date().getFullYear() },
} as const;

export const departmentValidationSchema = {
  name: { min: 2, max: 100 },
  code: { min: 2, max: 20, pattern: /^[A-Z0-9]+$/ },
  description: { max: 500 },
} as const;

export const roleValidationSchema = {
  name: { min: 2, max: 50 },
  description: { max: 200 },
} as const;

export const userValidationSchema = {
  email: { type: 'email' },
  firstName: { min: 2, max: 50 },
  lastName: { min: 2, max: 50 },
  phone: { pattern: /^[\+]?[1-9][\d]{0,15}$/ },
  password: { min: 8, max: 128 },
} as const;
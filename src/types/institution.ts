export interface Institution {
  id: string;
  name: string;
  domain: string;
  email: string;
  logoUrl?: string;
  address: string;
  city: string;
  country: string;
  phone: string;
  status: 'Active' | 'Inactive';
  departments: Department[];
  roles: Role[];
}

export interface Department {
  id: string;
  name: string;
  code: string;
  head?: User;
}

export interface Role {
  id: string;
  name: string;
  description?: string;
}

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  roleIds?: string[];
  departmentId?: string;
  password?: string;
}

export interface TenantFormData {
  name: string;
  domain: string;
  email: string;
  type: "UNIVERSITY" | "COLLEGE" | "SCHOOL" | "INSTITUTE" | "OTHER";
  logoUrl?: string;
  phone?: string;
  accreditationNumber?: string;
  establishedYear?: string;
  timezone?: string;
  currency?: string;
  adminUser: {
    email: string;
    firstName: string;
    lastName: string;
    password: string;
  };
}

export type TenantFormErrors = Omit<Partial<TenantFormData>, "type" | "adminUser"> & {
  type?: string;
  adminUser: Partial<TenantFormData["adminUser"]> & { form?: string };
  form?: string;
};
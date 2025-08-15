/**
 * OPTIMIZED TENANT ONBOARDING TYPES
 * Streamlined data structure removing redundancies
 */

export interface StreamlinedTenantFormData {
  // Essential Institution Info (Step 1)
  name: string;
  domain: string;
  email: string;
  phone: string;
  type: 'UNIVERSITY' | 'COLLEGE' | 'SCHOOL' | 'INSTITUTE' | 'OTHER';
  
  // Location (consolidated - only one address)
  address: string;
  city: string;
  county: string;
  country: string;
  postalCode?: string;
  
  // Institution Details
  accreditationNumber?: string;
  establishedYear?: string;
  logoUrl?: string;
  faviconUrl?: string; // Add favicon support
  timezone: string;
  currency: string;
  
  // Branding & Identity (Step 2)
  legalName: string;
  registrationNumber?: string;
  tagline: string;
  description: string;
  website?: string;
  primaryColor: string;
  secondaryColor: string;
  
  // SEO (optional)
  metaTitle?: string;
  metaDescription?: string;
  metaKeywords?: string;
  
  // Single Contact Person (Step 3 - combined with admin)
  contactPerson: string;
  
  // System Admin Details (Step 3)
  adminUser: {
    email: string;
    firstName: string;
    lastName: string;
    password: string;
  };
}

export interface StreamlinedTenantFormErrors {
  // Institution fields
  name?: string;
  domain?: string;
  email?: string;
  phone?: string;
  type?: string;
  address?: string;
  city?: string;
  county?: string;
  country?: string;
  postalCode?: string;
  accreditationNumber?: string;
  establishedYear?: string;
  logoUrl?: string;
  faviconUrl?: string; // Add favicon support
  timezone?: string;
  currency?: string;
  
  // Branding fields
  legalName?: string;
  registrationNumber?: string;
  tagline?: string;
  description?: string;
  website?: string;
  primaryColor?: string;
  secondaryColor?: string;
  contactPerson?: string;
  
  // Admin user errors
  adminUser?: {
    email?: string;
    firstName?: string;
    lastName?: string;
    password?: string;
  };
  
  // Form-level errors
  form?: string;
}

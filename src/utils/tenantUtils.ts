export interface TenantInfo {
  id: string;
  name: string;
  domain: string;
  logoUrl?: string;
  primaryColor?: string;
  secondaryColor?: string;
  tagline?: string;
  description?: string;
  website?: string;
  address?: string;
  city?: string;
  county?: string;
  country?: string;
  postalCode?: string;
  socialMedia?: Record<string, string>;
  metaTitle?: string;
  metaDescription?: string;
  metaKeywords?: string;
  type: 'UNIVERSITY' | 'COLLEGE' | 'SCHOOL' | 'INSTITUTE' | 'OTHER';
  status: 'ACTIVE' | 'INACTIVE' | 'PENDING';
  email: string;
  phone?: string;
  contactPerson?: string;
  contactEmail?: string;
  contactPhone?: string;
  legalName?: string;
  registrationNumber?: string;
  taxId?: string;
  subscriptionPlan?: string;
  maxUsers?: number;
  maxStorageGB?: number;
}

export function getSubdomain(): string | null {
  if (typeof window === 'undefined') {
    // Server-side: try to get from headers
    return null;
  }
  
  const host = window.location.hostname;
  const rootDomain = 'dualdimension.org';
  
  if (host.endsWith(rootDomain)) {
    const parts = host.split('.');
    if (parts.length > 2) {
      return parts[0];
    }
  }
  
  return null;
}

export function getTenantFromSubdomain(subdomain: string): Promise<TenantInfo | null> {
  if (!subdomain) return Promise.resolve(null);
  
  return fetch(`https://dualdauth.onrender.com/api/tenants/by-domain/${subdomain}`)
    .then(res => {
      if (!res.ok) {
        console.warn(`Failed to fetch tenant for domain ${subdomain}:`, res.status);
        return null;
      }
      return res.json();
    })
    .catch((error) => {
      console.error(`Error fetching tenant for domain ${subdomain}:`, error);
      return null;
    });
}

export function getTenantBranding(tenant: TenantInfo | null) {
  if (!tenant) {
    return {
      name: 'Dual Dimension Consulting',
      logoUrl: '/images/default-logo.png',
      primaryColor: '#00A79D',
      secondaryColor: '#EF8201',
      tagline: 'Leading Quality Management Systems & ISMS Implementation',
      description: 'We help businesses achieve ISO certifications and enhance their operational efficiency.',
      website: 'https://dualdimension.org',
      address: '',
      city: '',
      county: '',
      country: 'Kenya',
      postalCode: '',
      socialMedia: {},
      metaTitle: 'Dual Dimension Consulting - Quality Management Systems',
      metaDescription: 'Leading Quality Management Systems & ISMS Implementation',
      metaKeywords: 'quality management, ISO certification, audit',
      contactPerson: '',
      contactEmail: '',
      contactPhone: '',
      legalName: 'Dual Dimension Consulting',
      registrationNumber: '',
      taxId: '',
      subscriptionPlan: 'BASIC',
      maxUsers: 10,
      maxStorageGB: 5,
    };
  }
  
  return {
    name: tenant.name,
    logoUrl: tenant.logoUrl || '/images/default-logo.png',
    primaryColor: tenant.primaryColor || getTenantPrimaryColor(tenant.type),
    secondaryColor: tenant.secondaryColor || getTenantSecondaryColor(tenant.type),
    tagline: tenant.tagline || getTenantTagline(tenant.type),
    description: tenant.description || getTenantDescription(tenant.type),
    website: tenant.website || '',
    address: tenant.address || '',
    city: tenant.city || '',
    county: tenant.county || '',
    country: tenant.country || 'Kenya',
    postalCode: tenant.postalCode || '',
    socialMedia: tenant.socialMedia || {},
    metaTitle: tenant.metaTitle || `${tenant.name} - Quality Management System`,
    metaDescription: tenant.metaDescription || tenant.description || getTenantDescription(tenant.type),
    metaKeywords: tenant.metaKeywords || 'quality management, ISO certification, audit',
    contactPerson: tenant.contactPerson || '',
    contactEmail: tenant.contactEmail || tenant.email,
    contactPhone: tenant.contactPhone || tenant.phone || '',
    legalName: tenant.legalName || tenant.name,
    registrationNumber: tenant.registrationNumber || '',
    taxId: tenant.taxId || '',
    subscriptionPlan: tenant.subscriptionPlan || 'BASIC',
    maxUsers: tenant.maxUsers || 10,
    maxStorageGB: tenant.maxStorageGB || 5,
    type: tenant.type
  };
}

function getTenantTagline(type: string): string {
  switch (type) {
    case 'UNIVERSITY':
      return 'Excellence in Higher Education & Quality Management';
    case 'COLLEGE':
      return 'Advancing Education Through Quality Standards';
    case 'SCHOOL':
      return 'Building Future Leaders with Quality Education';
    case 'INSTITUTE':
      return 'Professional Excellence Through Quality Management';
    default:
      return 'Leading Quality Management Systems & ISMS Implementation';
  }
}

function getTenantDescription(type: string): string {
  switch (type) {
    case 'UNIVERSITY':
      return 'Empowering academic excellence through comprehensive quality management systems and ISO certifications.';
    case 'COLLEGE':
      return 'Enhancing educational standards with robust quality management frameworks and continuous improvement.';
    case 'SCHOOL':
      return 'Fostering quality education through systematic management approaches and international standards.';
    case 'INSTITUTE':
      return 'Delivering professional excellence through advanced quality management systems and certifications.';
    default:
      return 'We help businesses achieve ISO certifications and enhance their operational efficiency.';
  }
}

function getTenantPrimaryColor(type: string): string {
  switch (type) {
    case 'UNIVERSITY':
      return '#1E40AF'; // Blue
    case 'COLLEGE':
      return '#059669'; // Green
    case 'SCHOOL':
      return '#DC2626'; // Red
    case 'INSTITUTE':
      return '#7C3AED'; // Purple
    default:
      return '#00A79D'; // Default teal
  }
}

function getTenantSecondaryColor(type: string): string {
  switch (type) {
    case 'UNIVERSITY':
      return '#F59E0B'; // Amber
    case 'COLLEGE':
      return '#EF4444'; // Red
    case 'SCHOOL':
      return '#10B981'; // Green
    case 'INSTITUTE':
      return '#F97316'; // Orange
    default:
      return '#EF8201'; // Default orange
  }
} 
export interface TenantInfo {
  id: string;
  name: string;
  domain: string;
  logoUrl?: string;
  faviconUrl?: string; // Add favicon support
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
  branding?: {
    id: string;
    logoUrl?: string;
    faviconUrl?: string;
    primaryColor?: string;
    secondaryColor?: string;
    tagline?: string;
    description?: string;
    metaTitle?: string;
    metaDescription?: string;
    metaKeywords?: string;
    isActive: boolean;
  };
}

export function getSubdomain(): string | null {
  if (typeof window === 'undefined') {
    // Server-side: try to get from headers
    return null;
  }
  
  const host = window.location.hostname;
  const rootDomain = 'dualdimension.org';
  
  console.log('Current hostname:', host);
  console.log('Root domain:', rootDomain);
  
  if (host.endsWith(rootDomain)) {
    const parts = host.split('.');
    console.log('Host parts:', parts);
    if (parts.length > 2) {
      const subdomain = parts[0];
      console.log('Detected subdomain:', subdomain);
      return subdomain;
    }
  }
  
  console.log('No subdomain detected');
  return null;
}

export function getTenantFromSubdomain(subdomain: string): Promise<TenantInfo | null> {
  if (!subdomain || typeof window === 'undefined') return Promise.resolve(null);
  
  console.log('Fetching tenant data for subdomain:', subdomain);
  
  return fetch(`https://dualdauth.onrender.com/api/tenants/by-domain/${subdomain}`)
    .then(res => {
      console.log('API response status:', res.status);
      if (!res.ok) {
        console.warn(`Failed to fetch tenant for domain ${subdomain}:`, res.status);
        return null;
      }
      return res.json();
    })
    .then(data => {
      console.log('API response data:', data);
      return data;
    })
    .catch((error) => {
      console.error(`Error fetching tenant for domain ${subdomain}:`, error);
      return null;
    });
}

export function getTenantBranding(tenant: TenantInfo | null) {
  if (!tenant) {
    return {
      logoUrl: null,
      faviconUrl: null,
      primaryColor: '#00A79D',
      secondaryColor: '#EF8201',
      tagline: '',
      description: '',
      metaTitle: '',
      metaDescription: '',
      metaKeywords: '',
      isActive: true
    };
  }

  // Use branding data if available, fallback to tenant defaults
  const branding = tenant.branding || {};
  
  return {
    logoUrl: (branding as any).logoUrl || tenant.logoUrl || null,
    faviconUrl: (branding as any).faviconUrl || null,
    primaryColor: (branding as any).primaryColor || tenant.primaryColor || getTenantPrimaryColor(tenant.type),
    secondaryColor: (branding as any).secondaryColor || tenant.secondaryColor || getTenantSecondaryColor(tenant.type),
    tagline: (branding as any).tagline || tenant.tagline || getTenantTagline(tenant.type),
    description: (branding as any).description || tenant.description || getTenantDescription(tenant.type),
    metaTitle: (branding as any).metaTitle || tenant.metaTitle || tenant.name,
    metaDescription: (branding as any).metaDescription || tenant.metaDescription || '',
    metaKeywords: (branding as any).metaKeywords || tenant.metaKeywords || '',
    isActive: (branding as any).isActive !== false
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
import { useTenant } from '@/context/tenant-context';
import { useEffect } from 'react';

/**
 * Hook to apply tenant branding styles dynamically to the document
 * This ensures consistent branding across all pages
 */
export function useTenantStyles() {
  const { branding, loading } = useTenant();

  useEffect(() => {
    if (loading || !branding) return;

    const root = document.documentElement;
    
    // Set CSS custom properties for branding
    root.style.setProperty('--tenant-primary-color', branding.primaryColor);
    root.style.setProperty('--tenant-secondary-color', branding.secondaryColor);
    root.style.setProperty('--tenant-accent-color', branding.secondaryColor);
    
    // Update the primary color in the existing CSS system
    root.style.setProperty('--primary', branding.primaryColor);
    
    // Set favicon if available and not default
    if (branding.logoUrl && branding.logoUrl !== '/images/default-logo.png') {
      let favicon = document.querySelector('link[rel="icon"]') as HTMLLinkElement;
      if (!favicon) {
        favicon = document.createElement('link');
        favicon.rel = 'icon';
        document.head.appendChild(favicon);
      }
      favicon.href = branding.logoUrl;
    }

    // Set document title if meta title is available
    if (branding.metaTitle) {
      document.title = branding.metaTitle;
    } else if (branding.name) {
      document.title = `${branding.name} - Quality Management System`;
    }

    // Set meta description if available
    if (branding.metaDescription) {
      let metaDesc = document.querySelector('meta[name="description"]') as HTMLMetaElement;
      if (!metaDesc) {
        metaDesc = document.createElement('meta');
        metaDesc.name = 'description';
        document.head.appendChild(metaDesc);
      }
      metaDesc.content = branding.metaDescription;
    }

    // Set meta keywords if available
    if (branding.metaKeywords) {
      let metaKeywords = document.querySelector('meta[name="keywords"]') as HTMLMetaElement;
      if (!metaKeywords) {
        metaKeywords = document.createElement('meta');
        metaKeywords.name = 'keywords';
        document.head.appendChild(metaKeywords);
      }
      metaKeywords.content = branding.metaKeywords;
    }

    // Cleanup function
    return () => {
      // Reset to default values if needed when component unmounts
      root.style.removeProperty('--tenant-primary-color');
      root.style.removeProperty('--tenant-secondary-color');
      root.style.removeProperty('--tenant-accent-color');
    };
  }, [branding, loading]);
}

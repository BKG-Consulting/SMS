import { useTenant } from '@/context/tenant-context';
import { useEffect, useState } from 'react';

/**
 * Hook to apply tenant branding styles dynamically to the document
 * This ensures consistent branding across all pages with sophisticated application
 */
export function useTenantStyles() {
  const { branding, tenant, loading } = useTenant();
  const [isClient, setIsClient] = useState(false);

  // Ensure this only runs on client side
  useEffect(() => {
    setIsClient(true);
  }, []);

  useEffect(() => {
    // Only run on client side and when document is available
    if (!isClient || typeof window === 'undefined' || !document || loading || !branding) return;

    const root = document.documentElement;
    
    // Set sophisticated branding CSS custom properties
    // Primary color for highlights, accents, and primary actions
    root.style.setProperty('--tenant-primary-color', branding.primaryColor);
    root.style.setProperty('--tenant-secondary-color', branding.secondaryColor);
    
    // Sophisticated color variations for different use cases
    root.style.setProperty('--tenant-primary-light', getLightColor(branding.primaryColor, 0.1));
    root.style.setProperty('--tenant-primary-lighter', getLightColor(branding.primaryColor, 0.05));
    root.style.setProperty('--tenant-primary-dark', getDarkColor(branding.primaryColor, 0.2));
    
    root.style.setProperty('--tenant-secondary-light', getLightColor(branding.secondaryColor, 0.1));
    root.style.setProperty('--tenant-secondary-lighter', getLightColor(branding.secondaryColor, 0.05));
    root.style.setProperty('--tenant-secondary-dark', getDarkColor(branding.secondaryColor, 0.2));
    
    // Neutral colors for backgrounds and text (not using brand colors)
    root.style.setProperty('--tenant-bg-primary', '#ffffff');
    root.style.setProperty('--tenant-bg-secondary', '#f8fafc');
    root.style.setProperty('--tenant-bg-tertiary', '#f1f5f9');
    root.style.setProperty('--tenant-text-primary', '#0f172a');
    root.style.setProperty('--tenant-text-secondary', '#475569');
    root.style.setProperty('--tenant-text-muted', '#64748b');
    
    // Border colors using subtle brand color tints
    root.style.setProperty('--tenant-border-primary', getLightColor(branding.primaryColor, 0.15));
    root.style.setProperty('--tenant-border-secondary', getLightColor(branding.secondaryColor, 0.15));
    root.style.setProperty('--tenant-border-neutral', '#e2e8f0');
    
    // Focus and hover states using brand colors
    root.style.setProperty('--tenant-focus-ring', `${branding.primaryColor}40`);
    root.style.setProperty('--tenant-hover-bg', getLightColor(branding.primaryColor, 0.05));
    
    // Update the primary color in the existing CSS system for compatibility
    root.style.setProperty('--primary', branding.primaryColor);
    
    // Enhanced favicon handling
    updateFavicon(branding);
    
    // Set document title if meta title is available
    if (branding.metaTitle) {
      document.title = branding.metaTitle;
    } else if (tenant?.name) {
      document.title = `${tenant.name} - Quality Management System`;
    }

    // Only proceed with meta tag updates if document.head is available
    if (!document.head) return;

    // Set meta description if available
    if (branding.metaDescription) {
      try {
        let metaDesc = document.querySelector('meta[name="description"]') as HTMLMetaElement;
        if (!metaDesc) {
          metaDesc = document.createElement('meta');
          metaDesc.name = 'description';
          if (document.head) {
            document.head.appendChild(metaDesc);
          }
        }
        if (metaDesc) {
          metaDesc.content = branding.metaDescription;
        }
      } catch (error) {
        console.warn('Error updating meta description:', error);
      }
    }

    // Set meta keywords if available
    if (branding.metaKeywords) {
      try {
        let metaKeywords = document.querySelector('meta[name="keywords"]') as HTMLMetaElement;
        if (!metaKeywords) {
          metaKeywords = document.createElement('meta');
          metaKeywords.name = 'keywords';
          if (document.head) {
            document.head.appendChild(metaKeywords);
          }
        }
        if (metaKeywords) {
          metaKeywords.content = branding.metaKeywords;
        }
      } catch (error) {
        console.warn('Error updating meta keywords:', error);
      }
    }

    // Set Open Graph meta tags
    updateOpenGraphTags(branding);

    // Cleanup function to handle unmounting
    return () => {
      // Cleanup any dynamic elements if needed
      try {
        // Reset document title to default
        document.title = 'Dual Dimension Consulting';
      } catch (error) {
        console.warn('Error during cleanup:', error);
      }
    };

  }, [branding, loading, tenant?.name]);
}

/**
 * Get a lighter version of a color
 */
function getLightColor(color: string, opacity: number): string {
  // Convert hex to RGB and add white overlay
  const hex = color.replace('#', '');
  const r = parseInt(hex.substr(0, 2), 16);
  const g = parseInt(hex.substr(2, 2), 16);
  const b = parseInt(hex.substr(4, 2), 16);
  
  const lightR = Math.round(r + (255 - r) * opacity);
  const lightG = Math.round(g + (255 - g) * opacity);
  const lightB = Math.round(b + (255 - b) * opacity);
  
  return `rgb(${lightR}, ${lightG}, ${lightB})`;
}

/**
 * Get a darker version of a color
 */
function getDarkColor(color: string, opacity: number): string {
  // Convert hex to RGB and add black overlay
  const hex = color.replace('#', '');
  const r = parseInt(hex.substr(0, 2), 16);
  const g = parseInt(hex.substr(2, 2), 16);
  const b = parseInt(hex.substr(4, 2), 16);
  
  const darkR = Math.round(r * (1 - opacity));
  const darkG = Math.round(g * (1 - opacity));
  const darkB = Math.round(b * (1 - opacity));
  
  return `rgb(${darkR}, ${darkG}, ${darkB})`;
}

/**
 * Update favicon dynamically based on tenant branding
 */
function updateFavicon(branding: any) {
  try {
    // Remove existing favicon links with null checks
    const existingFavicons = document.querySelectorAll('link[rel*="icon"]');
    existingFavicons.forEach(link => {
      if (link && link.parentNode) {
        link.parentNode.removeChild(link);
      }
    });

    // Create new favicon link
    const favicon = document.createElement('link');
    favicon.rel = 'icon';
    
    // Use faviconUrl if available, otherwise use logoUrl, otherwise use default
    if (branding.faviconUrl && branding.faviconUrl !== '/images/default-logo.png') {
      favicon.href = branding.faviconUrl;
    } else if (branding.logoUrl && branding.logoUrl !== '/images/default-logo.png') {
      favicon.href = branding.logoUrl;
    } else {
      favicon.href = '/favicon.ico'; // Default favicon
    }
    
    favicon.type = 'image/x-icon';
    document.head.appendChild(favicon);

    // Add Apple touch icon for iOS devices
    const appleTouchIcon = document.createElement('link');
    appleTouchIcon.rel = 'apple-touch-icon';
    appleTouchIcon.href = branding.logoUrl || '/images/default-logo.png';
    document.head.appendChild(appleTouchIcon);
  } catch (error) {
    console.warn('Error updating favicon:', error);
  }
}

/**
 * Update Open Graph meta tags for social media sharing
 */
function updateOpenGraphTags(branding: any) {
  try {
    const ogTags = [
      { property: 'og:title', content: branding.metaTitle || branding.name },
      { property: 'og:description', content: branding.metaDescription || branding.description },
      { property: 'og:image', content: branding.logoUrl || '/images/default-logo.png' },
      { property: 'og:type', content: 'website' },
      { property: 'og:site_name', content: branding.name },
      { name: 'twitter:card', content: 'summary_large_image' },
      { name: 'twitter:title', content: branding.metaTitle || branding.name },
      { name: 'twitter:description', content: branding.metaDescription || branding.description },
      { name: 'twitter:image', content: branding.logoUrl || '/images/default-logo.png' },
    ];

    ogTags.forEach(({ property, name, content }) => {
      const selector = property ? `meta[property="${property}"]` : `meta[name="${name}"]`;
      let metaTag = document.querySelector(selector) as HTMLMetaElement;
      
      if (!metaTag) {
        metaTag = document.createElement('meta');
        if (property) {
          metaTag.setAttribute('property', property);
        } else if (name) {
          metaTag.setAttribute('name', name);
        }
        if (document.head) {
          document.head.appendChild(metaTag);
        }
      }
      
      if (metaTag) {
        metaTag.content = content;
      }
    });
  } catch (error) {
    console.warn('Error updating Open Graph tags:', error);
  }
}

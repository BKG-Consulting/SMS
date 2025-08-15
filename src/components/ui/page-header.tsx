import React from 'react';
import { useTenant } from '@/context/tenant-context';
import { BrandedHeading } from '@/components/ui/branded-heading';
import { cn } from '@/lib/utils';

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  description?: string;
  children?: React.ReactNode;
  className?: string;
  /**
   * Whether to include tenant name in the title
   */
  includeTenantName?: boolean;
  /**
   * Use custom tagline instead of subtitle
   */
  useTagline?: boolean;
}

/**
 * A consistent page header component that applies tenant branding
 */
export function PageHeader({ 
  title, 
  subtitle, 
  description, 
  children, 
  className,
  includeTenantName = false,
  useTagline = false
}: PageHeaderProps) {
  const { branding, tenant } = useTenant();

  const displayTitle = includeTenantName ? `${title} - ${tenant?.name || 'Dual Dimension Consulting'}` : title;
  const displaySubtitle = useTagline ? branding.tagline : subtitle;

  return (
    <header className={cn("mb-8 space-y-4", className)}>
      <div className="flex flex-col gap-2">
        <BrandedHeading level={1}>
          {displayTitle}
        </BrandedHeading>
        
        {displaySubtitle && (
          <p className="text-gray-600 dark:text-gray-400 text-lg">
            {displaySubtitle}
          </p>
        )}
        
        {description && (
          <p className="text-gray-600 dark:text-gray-400">
            {description}
          </p>
        )}
      </div>
      
      {children && (
        <div className="flex flex-wrap gap-4 items-center">
          {children}
        </div>
      )}
    </header>
  );
}

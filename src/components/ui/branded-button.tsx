import React from 'react';
import { useTenant } from '@/context/tenant-context';
import { Button, ButtonProps } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface BrandedButtonProps extends ButtonProps {
  /**
   * Whether to use the primary brand color (default) or secondary
   */
  brandVariant?: 'primary' | 'secondary';
  /**
   * Whether to apply branding colors or use default button styling
   */
  useBranding?: boolean;
}

/**
 * A button component that automatically applies tenant branding colors
 */
export function BrandedButton({ 
  brandVariant = 'primary', 
  useBranding = true,
  className,
  style,
  children,
  ...props 
}: BrandedButtonProps) {
  const { branding } = useTenant();

  const brandedStyle = useBranding ? {
    backgroundColor: brandVariant === 'primary' ? branding.primaryColor : branding.secondaryColor,
    borderColor: brandVariant === 'primary' ? branding.primaryColor : branding.secondaryColor,
    ...style
  } : style;

  return (
    <Button
      className={cn(
        useBranding && "text-white hover:brightness-110 transition-all duration-200",
        className
      )}
      style={brandedStyle}
      {...props}
    >
      {children}
    </Button>
  );
}

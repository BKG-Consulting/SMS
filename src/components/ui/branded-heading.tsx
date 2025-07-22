import React from 'react';
import { useTenant } from '@/context/tenant-context';
import { cn } from '@/lib/utils';

interface BrandedHeadingProps {
  readonly children: React.ReactNode;
  readonly level?: 1 | 2 | 3 | 4 | 5 | 6;
  readonly className?: string;
  readonly style?: React.CSSProperties;
  /**
   * Whether to apply brand color (default: true)
   */
  readonly useBrandColor?: boolean;
  /**
   * Use primary or secondary brand color
   */
  readonly brandVariant?: 'primary' | 'secondary';
}

/**
 * A heading component that automatically applies tenant branding colors
 */
export function BrandedHeading({ 
  children, 
  level = 1, 
  className, 
  style, 
  useBrandColor = true,
  brandVariant = 'primary'
}: BrandedHeadingProps) {
  const { branding } = useTenant();
  
  const Tag = `h${level}` as keyof React.JSX.IntrinsicElements;
  
  const brandedStyle = useBrandColor ? {
    color: brandVariant === 'primary' ? branding.primaryColor : branding.secondaryColor,
    ...style
  } : style;

  const defaultClasses = {
    1: 'text-3xl font-bold',
    2: 'text-2xl font-bold',
    3: 'text-xl font-semibold',
    4: 'text-lg font-semibold',
    5: 'text-base font-medium',
    6: 'text-sm font-medium'
  };

  return (
    <Tag 
      className={cn(defaultClasses[level], className)}
      style={brandedStyle}
    >
      {children}
    </Tag>
  );
}

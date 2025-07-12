import React from 'react';
import { cn } from '@/lib/utils';

interface NotificationSkeletonProps {
  count?: number;
  compact?: boolean;
}

export const NotificationSkeleton: React.FC<NotificationSkeletonProps> = ({
  count = 3,
  compact = false,
}) => {
  return (
    <div className="space-y-3">
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className={cn(
            'animate-pulse',
            compact ? 'p-3' : 'p-4'
          )}
        >
          <div className="flex items-start gap-3">
            {/* Icon skeleton */}
            <div className={cn(
              'flex-shrink-0 rounded-full bg-gray-200 dark:bg-gray-700',
              compact ? 'w-8 h-8' : 'w-10 h-10'
            )} />
            
            {/* Content skeleton */}
            <div className="flex-1 min-w-0 space-y-2">
              {/* Title skeleton */}
              <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-3/4" />
              
              {/* Message skeleton */}
              <div className="space-y-1">
                <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-full" />
                <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-2/3" />
              </div>
              
              {/* Meta skeleton */}
              <div className="flex items-center gap-2">
                <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-16" />
                <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-20" />
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}; 
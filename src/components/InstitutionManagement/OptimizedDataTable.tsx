import React, { useMemo, useCallback, useState, useRef, useEffect } from 'react';
import { FixedSizeList as List } from 'react-window';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  Search, 
  Filter, 
  MoreHorizontal,
  ArrowUpDown,
  RefreshCw,
  Plus,
  TrendingUp,
  TrendingDown
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { TableColumn, TableAction } from '@/types/institution';

// Virtualized row component for performance
const VirtualizedRow = React.memo<{
  index: number;
  style: React.CSSProperties;
  data: {
    items: any[];
    columns: TableColumn<any>[];
    actions: TableAction<any>[];
    onActionClick: (action: TableAction<any>, item: any) => void;
  };
}>(({ index, style, data }) => {
  const { items, columns, actions, onActionClick } = data;
  const item = items[index];
  
  if (!item) return null;
  
  return (
    <div style={style} className="flex items-center border-b border-gray-100 hover:bg-gray-50">
      {columns.map((column, colIndex) => (
        <div
          key={column.key}
          className={`px-4 py-3 text-sm ${
            colIndex === 0 ? 'flex-1' : 'w-48'
          } ${column.className || ''}`}
        >
          {column.render 
            ? column.render(item)
            : item[column.key as keyof typeof item]
          }
        </div>
      ))}
      {actions.length > 0 && (
        <div className="w-16 px-4 py-3">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {actions.map((action, actionIndex) => {
                const isDisabled = typeof action.disabled === 'function'
                  ? action.disabled(item)
                  : !!action.disabled;
                const isHidden = typeof action.hidden === 'function'
                  ? action.hidden(item)
                  : !!action.hidden;
                
                if (isHidden) return null;
                
                return (
                  <DropdownMenuItem
                    key={actionIndex}
                    disabled={isDisabled}
                    onClick={() => !isDisabled && onActionClick(action, item)}
                    className="flex items-center gap-2"
                  >
                    {action.icon && (
                      (() => {
                        // Check if icon is a function by trying to call it with item
                        if (typeof action.icon === 'function') {
                          // Try to determine if it's a dynamic icon function
                          const iconFunction = action.icon as any;
                          if (iconFunction.length > 0) {
                            // It expects parameters, so it's a dynamic icon
                            const IconComponent = iconFunction(item);
                            return <IconComponent className="h-4 w-4" />;
                          }
                        }
                        // It's a static component
                        const IconComponent = action.icon as React.ComponentType<{ className?: string }>;
                        return <IconComponent className="h-4 w-4" />;
                      })()
                    )}
                    {typeof action.label === 'function' ? action.label(item) : action.label}
                  </DropdownMenuItem>
                );
              })}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      )}
    </div>
  );
});

VirtualizedRow.displayName = 'VirtualizedRow';

// Performance monitoring hook
const usePerformanceMonitor = (componentName: string) => {
  const renderStartTime = useRef<number>(0);
  
  useEffect(() => {
    renderStartTime.current = performance.now();
    return () => {
      const duration = performance.now() - renderStartTime.current;
      console.log(`${componentName} render time: ${duration.toFixed(2)}ms`);
    };
  });
};

interface OptimizedDataTableProps<T> {
  data: T[];
  columns: TableColumn<T>[];
  actions?: TableAction<T>[];
  title?: string;
  loading?: boolean;
  error?: string | null;
  searchable?: boolean;
  filterable?: boolean;
  sortable?: boolean;
  virtualized?: boolean;
  itemHeight?: number;
  maxHeight?: number;
  searchQuery?: string;
  onSearchChange?: (query: string) => void;
  sortConfig?: { key: string; direction: 'asc' | 'desc' };
  onSortChange?: (config: { key: string; direction: 'asc' | 'desc' }) => void;
  filters?: Record<string, any>;
  onFilterChange?: (filters: Record<string, any>) => void;
  onRefresh?: () => void;
  onAdd?: () => void;
  emptyMessage?: string;
  className?: string;
  analytics?: {
    totalCount: number;
    activeCount: number;
    growth?: number;
  };
}

export function OptimizedDataTable<T extends { id: string }>({
  data = [],
  columns = [],
  actions = [],
  title,
  loading = false,
  error,
  searchable = true,
  filterable = true,
  sortable = true,
  virtualized = false,
  itemHeight = 60,
  maxHeight = 600,
  searchQuery = '',
  onSearchChange,
  sortConfig,
  onSortChange,
  filters = {},
  onFilterChange,
  onRefresh,
  onAdd,
  emptyMessage = 'No data found',
  className = '',
  analytics,
}: OptimizedDataTableProps<T>) {
  usePerformanceMonitor('OptimizedDataTable');
  
  const [localSearchQuery, setLocalSearchQuery] = useState(searchQuery);
  
  // Debounced search to improve performance
  const debouncedSearch = useMemo(() => {
    const timeoutId = setTimeout(() => {
      onSearchChange?.(localSearchQuery);
    }, 300);
    
    return () => clearTimeout(timeoutId);
  }, [localSearchQuery, onSearchChange]);
  
  useEffect(() => {
    return debouncedSearch;
  }, [debouncedSearch]);
  
  // Memoized filtered and sorted data
  const processedData = useMemo(() => {
    let filteredData = [...data];
    
    // Apply local search if no external search handler
    if (!onSearchChange && localSearchQuery) {
      const query = localSearchQuery.toLowerCase();
      filteredData = filteredData.filter(item =>
        columns.some(column => {
          const value = item[column.key as keyof T];
          return String(value).toLowerCase().includes(query);
        })
      );
    }
    
    // Apply filters
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== null && value !== undefined && value !== '') {
        filteredData = filteredData.filter(item => item[key as keyof T] === value);
      }
    });
    
    // Apply sorting
    if (sortConfig) {
      filteredData.sort((a, b) => {
        const aVal = a[sortConfig.key as keyof T] as string;
        const bVal = b[sortConfig.key as keyof T] as string;
        const comparison = String(aVal || '').localeCompare(String(bVal || ''));
        return sortConfig.direction === 'asc' ? comparison : -comparison;
      });
    }
    
    return filteredData;
  }, [data, localSearchQuery, filters, sortConfig, columns, onSearchChange]);
  
  // Handle action clicks
  const handleActionClick = useCallback((action: TableAction<T>, item: T) => {
    action.onClick(item);
  }, []);
  
  // Handle sort changes
  const handleSort = useCallback((key: string) => {
    if (!sortable || !onSortChange) return;
    
    const newDirection = 
      sortConfig?.key === key && sortConfig.direction === 'asc' ? 'desc' : 'asc';
    
    onSortChange({ key, direction: newDirection });
  }, [sortable, onSortChange, sortConfig]);
  
  // Virtualization data for react-window
  const itemData = useMemo(() => ({
    items: processedData,
    columns,
    actions,
    onActionClick: handleActionClick,
  }), [processedData, columns, actions, handleActionClick]);
  
  if (error) {
    return (
      <Card className={`${className}`}>
        <CardContent className="p-6">
          <div className="text-center text-red-600">
            <p className="text-sm">Error: {error}</p>
            {onRefresh && (
              <Button 
                variant="outline" 
                size="sm" 
                onClick={onRefresh}
                className="mt-2"
              >
                <RefreshCw className="h-4 w-4 mr-2" />
                Retry
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    );
  }
  
  return (
    <Card className={`${className}`}>
      {/* Header with analytics */}
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <CardTitle className="text-lg font-semibold">
              {title}
              {analytics && (
                <span className="ml-2 text-sm font-normal text-gray-500">
                  ({analytics.totalCount} total, {analytics.activeCount} active)
                </span>
              )}
            </CardTitle>
            
            {analytics?.growth !== undefined && (
              <div className={`flex items-center space-x-1 text-sm ${
                analytics.growth >= 0 ? 'text-green-600' : 'text-red-600'
              }`}>
                {analytics.growth >= 0 ? (
                  <TrendingUp className="h-4 w-4" />
                ) : (
                  <TrendingDown className="h-4 w-4" />
                )}
                <span>{Math.abs(analytics.growth)}%</span>
              </div>
            )}
          </div>
          
          <div className="flex items-center space-x-2">
            {onRefresh && (
              <Button
                variant="outline"
                size="sm"
                onClick={onRefresh}
                disabled={loading}
              >
                <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              </Button>
            )}
            
            {onAdd && (
              <Button size="sm" onClick={onAdd}>
                <Plus className="h-4 w-4 mr-2" />
                Add
              </Button>
            )}
          </div>
        </div>
        
        {/* Search and filters */}
        {(searchable || filterable) && (
          <div className="flex items-center space-x-4 pt-4">
            {searchable && (
              <div className="relative flex-1 max-w-sm">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search..."
                  value={localSearchQuery}
                  onChange={(e) => setLocalSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
            )}
            
            {filterable && (
              <Button variant="outline" size="sm">
                <Filter className="h-4 w-4 mr-2" />
                Filters
              </Button>
            )}
          </div>
        )}
      </CardHeader>
      
      <CardContent className="p-0">
        {loading ? (
          <div className="flex items-center justify-center p-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            <span className="ml-2 text-gray-600">Loading...</span>
          </div>
        ) : processedData.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <p>{emptyMessage}</p>
          </div>
        ) : (
          <div className="relative">
            {/* Table Header */}
            <div className="flex items-center bg-gray-50 border-b border-gray-200 font-medium text-sm text-gray-700">
              {columns.map((column, index) => (
                <div
                  key={column.key}
                  className={`px-4 py-3 ${
                    index === 0 ? 'flex-1' : 'w-48'
                  } ${column.className || ''}`}
                >
                  {sortable && column.sortable !== false ? (
                    <button
                      onClick={() => handleSort(column.key)}
                      className="flex items-center space-x-1 hover:text-gray-900 transition-colors"
                    >
                      <span>{column.label}</span>
                      <ArrowUpDown className="h-3 w-3" />
                    </button>
                  ) : (
                    column.label
                  )}
                </div>
              ))}
              {actions.length > 0 && (
                <div className="w-16 px-4 py-3">Actions</div>
              )}
            </div>
            
            {/* Table Body */}
            {virtualized && processedData.length > 20 ? (
              <List
                height={Math.min(maxHeight, processedData.length * itemHeight)}
                width="100%"
                itemCount={processedData.length}
                itemSize={itemHeight}
                itemData={itemData}
                className="scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-gray-100"
              >
                {VirtualizedRow}
              </List>
            ) : (
              <div className="max-h-96 overflow-auto">
                {processedData.map((item, index) => (
                  <motion.div
                    key={item.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.15, delay: index * 0.01 }}
                    className="flex items-center border-b border-gray-100 hover:bg-gray-50 transition-colors"
                  >
                    {columns.map((column, colIndex) => (
                      <div
                        key={column.key}
                        className={`px-4 py-3 text-sm ${
                          colIndex === 0 ? 'flex-1' : 'w-48'
                        } ${column.className || ''}`}
                      >
                        {column.render 
                          ? column.render(item)
                          : String(item[column.key as keyof T] ?? '')
                        }
                      </div>
                    ))}
                    {actions.length > 0 && (
                      <div className="w-16 px-4 py-3">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="sm">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            {actions.map((action, actionIndex) => {
                              const isDisabled = typeof action.disabled === 'function'
                                ? action.disabled(item)
                                : !!action.disabled;
                              const isHidden = typeof action.hidden === 'function'
                                ? action.hidden(item)
                                : !!action.hidden;
                              
                              if (isHidden) return null;
                              
                              return (
                                <DropdownMenuItem
                                  key={actionIndex}
                                  disabled={isDisabled}
                                  onClick={() => !isDisabled && handleActionClick(action, item)}
                                  className="flex items-center gap-2"
                                >
                                  {action.icon && (
                                    (() => {
                                      // Check if icon is a function by trying to call it with item
                                      if (typeof action.icon === 'function') {
                                        // Try to determine if it's a dynamic icon function
                                        const iconFunction = action.icon as any;
                                        if (iconFunction.length > 0) {
                                          // It expects parameters, so it's a dynamic icon
                                          const IconComponent = iconFunction(item);
                                          return <IconComponent className="h-4 w-4" />;
                                        }
                                      }
                                      // It's a static component
                                      const IconComponent = action.icon as React.ComponentType<{ className?: string }>;
                                      return <IconComponent className="h-4 w-4" />;
                                    })()
                                  )}
                                  {typeof action.label === 'function' ? action.label(item) : action.label}
                                </DropdownMenuItem>
                              );
                            })}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    )}
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default OptimizedDataTable;

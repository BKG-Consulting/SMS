import React, { useState, useMemo } from 'react';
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
  ChevronDown, 
  ChevronUp, 
  Search, 
  Filter, 
  MoreHorizontal,
  ArrowUpDown,
  Eye,
  Edit,
  Trash2,
  Plus,
  RefreshCw
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { 
  TableColumn, 
  TableAction, 
  FilterConfig, 
  SortConfig,
  FilterOption 
} from '@/types/institution';

interface DataTableProps<T> {
  data: T[];
  columns: TableColumn<T>[];
  actions?: TableAction<T>[];
  title?: string;
  loading?: boolean;
  error?: string | null;
  searchable?: boolean;
  filterable?: boolean;
  sortable?: boolean;
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    onPageChange: (page: number) => void;
    onLimitChange: (limit: number) => void;
  };
  filters?: {
    options: FilterOption[];
    value: FilterConfig[];
    onChange: (filters: FilterConfig[]) => void;
  };
  sorting?: {
    value: SortConfig;
    onChange: (sort: SortConfig) => void;
  };
  onRefresh?: () => void;
  emptyMessage?: string;
  className?: string;
}

export function DataTable<T extends { id: string }>({
  data,
  columns = [],
  actions = [],
  title,
  loading = false,
  error,
  searchable = true,
  filterable = true,
  sortable = true,
  pagination,
  filters,
  sorting,
  onRefresh,
  emptyMessage = 'No data found',
  className = '',
}: DataTableProps<T>) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set());
  const [showFilters, setShowFilters] = useState(false);

  // Filter data based on search term
  const filteredData = useMemo(() => {
    if (!searchTerm) return data;
    
    return data.filter(item =>
      columns.some(column => {
        const value = item[column.key as keyof T];
        return value?.toString().toLowerCase().includes(searchTerm.toLowerCase());
      })
    );
  }, [data, searchTerm, columns]);

  // Handle sorting
  const handleSort = (key: string) => {
    if (!sorting) return;
    
    const currentSort = sorting.value;
    const newDirection = currentSort.key === key && currentSort.direction === 'asc' ? 'desc' : 'asc';
    sorting.onChange({ key, direction: newDirection });
  };

  // Handle bulk selection
  const handleSelectAll = () => {
    if (selectedItems.size === filteredData.length) {
      setSelectedItems(new Set());
    } else {
      setSelectedItems(new Set(filteredData.map(item => item.id)));
    }
  };

  const handleSelectItem = (id: string) => {
    const newSelected = new Set(selectedItems);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedItems(newSelected);
  };

  // Get sort indicator
  const getSortIndicator = (key: string) => {
    if (!sorting || sorting.value.key !== key) return null;
    return sorting.value.direction === 'asc' ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />;
  };

  return (
    <Card className={`bg-white/80 backdrop-blur-md border-none shadow-lg hover:shadow-xl transition-shadow duration-300 ${className}`}>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
        <div className="flex items-center space-x-4">
          {title && (
            <CardTitle className="text-xl font-semibold text-gray-800">
              {title}
            </CardTitle>
          )}
          {loading && (
            <div className="flex items-center space-x-2">
              <RefreshCw className="h-4 w-4 animate-spin text-blue-500" />
              <span className="text-sm text-gray-500">Loading...</span>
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
          
          {actions.some(action => !action.hidden) && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm">
                  <MoreHorizontal className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>Actions</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {actions
                  .filter(action => !action.hidden)
                  .map((action, index) => (
                    <DropdownMenuItem
                      key={index}
                      onClick={() => {
                        // Since this is a header action without specific item, we'll skip it
                        // Header actions should be handled differently
                        console.log('Header action clicked:', action.label);
                      }}
                      disabled={typeof action.disabled === "function" ? false : action.disabled}
                    >
                      {action.icon && (() => {
                        if (typeof action.icon === 'function' && action.icon.length > 0) {
                          // Skip dynamic icons in header since we don't have an item
                          return null;
                        } else {
                          // It's a static React component
                          const IconComponent = action.icon as React.ComponentType<{ className?: string }>;
                          return <IconComponent className="h-4 w-4 mr-2" />;
                        }
                      })()}
                      {typeof action.label === 'function' ? 'Action' : action.label}
                    </DropdownMenuItem>
                  ))}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Search and Filters */}
        <div className="flex flex-col sm:flex-row gap-4">
          {searchable && (
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          )}
          
          {filterable && filters && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowFilters(!showFilters)}
              className="flex items-center space-x-2"
            >
              <Filter className="h-4 w-4" />
              <span>Filters</span>
              {filters.value.length > 0 && (
                <Badge variant="secondary" className="ml-1">
                  {filters.value.length}
                </Badge>
              )}
            </Button>
          )}
        </div>

        {/* Filter Panel */}
        <AnimatePresence>
          {showFilters && filters && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="border rounded-lg p-4 bg-gray-50"
            >
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {filters.options.map((option) => (
                  <div key={option.value} className="space-y-2">
                    <label className="text-sm font-medium text-gray-700">
                      {option.label}
                    </label>
                    <Select
                      value={filters.value.find(f => f.key === option.value)?.value as string || ''}
                      onValueChange={(value) => {
                        const newFilters = filters.value.filter(f => f.key !== option.value);
                        if (value) {
                          newFilters.push({ key: option.value, value, operator: 'equals' });
                        }
                        filters.onChange(newFilters);
                      }}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder={`Select ${option.label}`} />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="">All</SelectItem>
                        {option.options?.map((opt: { value: string; label: string }) => (
                          <SelectItem key={opt.value} value={opt.value}>
                            {opt.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Error Message */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <p className="text-red-600 text-sm">{error}</p>
          </div>
        )}

        {/* Table */}
        <div className="rounded-md border overflow-x-auto">
          <Table className="min-w-full">
            <TableHeader>
              <TableRow className="bg-gray-50 hover:bg-gray-100 transition-colors">
                {/* Checkbox for bulk selection */}
                <TableHead className="w-12">
                  <input
                    type="checkbox"
                    checked={selectedItems.size === filteredData.length && filteredData.length > 0}
                    onChange={handleSelectAll}
                    className="rounded border-gray-300"
                  />
                </TableHead>
                
                {columns?.map((column) => (
                  <TableHead
                    key={column.key}
                    className={`font-semibold text-gray-700 ${
                      column.sortable && sortable ? 'cursor-pointer hover:text-blue-600' : ''
                    }`}
                    onClick={() => column.sortable && sortable && handleSort(column.key)}
                    style={{ width: column.width }}
                  >
                    <div className={`flex items-center space-x-1 ${column.align === 'center' ? 'justify-center' : column.align === 'right' ? 'justify-end' : ''}`}>
                      <span>{column.label}</span>
                      {column.sortable && sortable && (
                        <div className="flex flex-col">
                          {getSortIndicator(column.key)}
                        </div>
                      )}
                    </div>
                  </TableHead>
                ))}
                
                {actions.length > 0 && (
                  <TableHead className="w-20 text-right">Actions</TableHead>
                )}
              </TableRow>
            </TableHeader>
            
            <TableBody>
              {filteredData.length > 0 ? (
                filteredData.map((item, index) => (
                  <motion.tr
                    key={item.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className="hover:bg-gray-50 transition-colors"
                  >
                    {/* Checkbox */}
                    <TableCell>
                      <input
                        type="checkbox"
                        checked={selectedItems.has(item.id)}
                        onChange={() => handleSelectItem(item.id)}
                        className="rounded border-gray-300"
                      />
                    </TableCell>
                    
                    {/* Data cells */}
                    {columns?.map((column) => (
                      <TableCell
                        key={column.key}
                        className={`text-gray-600 ${column.align === 'center' ? 'text-center' : column.align === 'right' ? 'text-right' : ''}`}
                      >
                        {column.render ? column.render(item) : (item[column.key as keyof T] as React.ReactNode) || 'N/A'}
                      </TableCell>
                    ))}
                    
                    {/* Actions */}
                    {actions.length > 0 && (
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="sm">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            {actions
                              .filter(action => !action.hidden?.(item))
                              .map((action, actionIndex) => (
                                <DropdownMenuItem
                                  key={actionIndex}
                                  onClick={() => action.onClick(item)}
                                  disabled={typeof action.disabled === "function" ? action.disabled(item) : action.disabled}
                                  className={action.variant === 'destructive' ? 'text-red-600' : ''}
                                >
                                  {action.icon && (() => {
                                    if (typeof action.icon === 'function' && action.icon.length > 0) {
                                      // It's a function that takes an item parameter
                                      const IconComponent = (action.icon as (item: T) => React.ComponentType<{ className?: string }>)(item);
                                      return <IconComponent className="h-4 w-4 mr-2" />;
                                    } else {
                                      // It's a static React component
                                      const IconComponent = action.icon as React.ComponentType<{ className?: string }>;
                                      return <IconComponent className="h-4 w-4 mr-2" />;
                                    }
                                  })()}
                                  {typeof action.label === 'function' ? action.label(item) : action.label}
                                </DropdownMenuItem>
                              ))}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    )}
                  </motion.tr>
                ))
              ) : (
                <TableRow>
                  <TableCell
                    colSpan={(columns?.length || 0) + (actions.length > 0 ? 2 : 1)}
                    className="text-center text-gray-500 py-12"
                  >
                    <div className="flex flex-col items-center space-y-2">
                      <div className="h-12 w-12 rounded-full bg-gray-100 flex items-center justify-center">
                        <Search className="h-6 w-6 text-gray-400" />
                      </div>
                      <p className="text-sm">{emptyMessage}</p>
                    </div>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>

        {/* Pagination */}
        {pagination && (
          <div className="flex items-center justify-between">
            <div className="text-sm text-gray-500">
              Showing {((pagination.page - 1) * pagination.limit) + 1} to{' '}
              {Math.min(pagination.page * pagination.limit, pagination.total)} of{' '}
              {pagination.total} results
            </div>
            
            <div className="flex items-center space-x-2">
              <Select
                value={pagination.limit.toString()}
                onValueChange={(value) => pagination.onLimitChange(parseInt(value))}
              >
                <SelectTrigger className="w-20">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="10">10</SelectItem>
                  <SelectItem value="25">25</SelectItem>
                  <SelectItem value="50">50</SelectItem>
                  <SelectItem value="100">100</SelectItem>
                </SelectContent>
              </Select>
              
              <div className="flex items-center space-x-1">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => pagination.onPageChange(pagination.page - 1)}
                  disabled={pagination.page <= 1}
                >
                  Previous
                </Button>
                
                <span className="px-3 py-1 text-sm">
                  Page {pagination.page} of {pagination.totalPages}
                </span>
                
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => pagination.onPageChange(pagination.page + 1)}
                  disabled={pagination.page >= pagination.totalPages}
                >
                  Next
                </Button>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
} 
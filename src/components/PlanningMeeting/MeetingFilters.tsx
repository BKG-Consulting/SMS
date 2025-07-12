import React, { memo } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  Search, 
  Filter, 
  Calendar,
  X,
  RefreshCw
} from 'lucide-react';
import { MeetingFilters } from '@/types/planningMeeting';
import { cn } from '@/lib/utils';

interface MeetingFiltersProps {
  filters: MeetingFilters;
  onFiltersChange: (filters: Partial<MeetingFilters>) => void;
  onClearFilters: () => void;
  onRefresh: () => void;
  loading?: boolean;
  className?: string;
}

const MeetingFiltersComponent = memo<MeetingFiltersProps>(({
  filters,
  onFiltersChange,
  onClearFilters,
  onRefresh,
  loading = false,
  className
}) => {
  const hasActiveFilters = filters.status !== 'all' || 
                          filters.type !== 'all' || 
                          filters.search || 
                          filters.dateRange;

  return (
    <Card className={cn("mb-6", className)}>
      <CardContent className="pt-6">
        <div className="flex flex-col lg:flex-row gap-4">
          {/* Search Input */}
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
              <Input
                placeholder="Search meetings by audit number, program, or notes..."
                value={filters.search || ''}
                onChange={(e) => onFiltersChange({ search: e.target.value })}
                className="pl-10"
              />
              {filters.search && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="absolute right-2 top-1/2 transform -translate-y-1/2 h-6 w-6"
                  onClick={() => onFiltersChange({ search: '' })}
                >
                  <X className="h-3 w-3" />
                </Button>
              )}
            </div>
          </div>

          {/* Status Filter */}
          <div className="flex gap-2">
            <Select 
              value={filters.status || 'all'} 
              onValueChange={(value) => onFiltersChange({ status: value as any })}
            >
              <SelectTrigger className="w-40">
                <Filter className="h-4 w-4 mr-2" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="upcoming">Upcoming</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="cancelled">Cancelled</SelectItem>
              </SelectContent>
            </Select>

            {/* Type Filter */}
            <Select 
              value={filters.type || 'all'} 
              onValueChange={(value) => onFiltersChange({ type: value as any })}
            >
              <SelectTrigger className="w-40">
                <Calendar className="h-4 w-4 mr-2" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="PLANNING">Planning</SelectItem>
                <SelectItem value="OPENING">Opening</SelectItem>
                <SelectItem value="CLOSING">Closing</SelectItem>
                <SelectItem value="MANAGEMENT_REVIEW">Management Review</SelectItem>
              </SelectContent>
            </Select>

            {/* Date Range Picker */}
            <div className="flex gap-2">
              <Input
                type="date"
                placeholder="Start Date"
                value={filters.dateRange?.start ? filters.dateRange.start.split('T')[0] : ''}
                onChange={(e) => onFiltersChange({
                  dateRange: {
                    start: e.target.value ? new Date(e.target.value).toISOString() : '',
                    end: filters.dateRange?.end || ''
                  }
                })}
                className="w-40"
              />
              <Input
                type="date"
                placeholder="End Date"
                value={filters.dateRange?.end ? filters.dateRange.end.split('T')[0] : ''}
                onChange={(e) => onFiltersChange({
                  dateRange: {
                    start: filters.dateRange?.start || '',
                    end: e.target.value ? new Date(e.target.value).toISOString() : ''
                  }
                })}
                className="w-40"
              />
            </div>

            {/* Action Buttons */}
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="icon"
                onClick={onRefresh}
                disabled={loading}
              >
                <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
              </Button>

              {hasActiveFilters && (
                <Button
                  variant="outline"
                  onClick={onClearFilters}
                  className="flex items-center gap-2"
                >
                  <X className="h-4 w-4" />
                  Clear
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* Active Filters Display */}
        {hasActiveFilters && (
          <div className="flex flex-wrap gap-2 mt-4 pt-4 border-t">
            <span className="text-sm text-muted-foreground">Active filters:</span>
            
            {filters.status !== 'all' && (
              <Badge variant="secondary" className="text-xs">
                Status: {filters.status}
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-3 w-3 ml-1"
                  onClick={() => onFiltersChange({ status: 'all' })}
                >
                  <X className="h-2 w-2" />
                </Button>
              </Badge>
            )}

            {filters.type !== 'all' && (
              <Badge variant="secondary" className="text-xs">
                Type: {filters.type}
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-3 w-3 ml-1"
                  onClick={() => onFiltersChange({ type: 'all' })}
                >
                  <X className="h-2 w-2" />
                </Button>
              </Badge>
            )}

            {filters.search && (
              <Badge variant="secondary" className="text-xs">
                Search: "{filters.search}"
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-3 w-3 ml-1"
                  onClick={() => onFiltersChange({ search: '' })}
                >
                  <X className="h-2 w-2" />
                </Button>
              </Badge>
            )}

            {filters.dateRange?.start && filters.dateRange?.end && (
              <Badge variant="secondary" className="text-xs">
                Date Range: {new Date(filters.dateRange.start).toLocaleDateString()} - {new Date(filters.dateRange.end).toLocaleDateString()}
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-3 w-3 ml-1"
                  onClick={() => onFiltersChange({ dateRange: undefined })}
                >
                  <X className="h-2 w-2" />
                </Button>
              </Badge>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
});

MeetingFiltersComponent.displayName = 'MeetingFilters';

export default MeetingFiltersComponent; 
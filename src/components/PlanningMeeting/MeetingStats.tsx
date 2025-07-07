import React, { memo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  Calendar, 
  Clock, 
  CheckCircle, 
  XCircle, 
  TrendingUp,
  Users
} from 'lucide-react';
import { PlanningMeetingStats } from '@/types/planningMeeting';
import { cn } from '@/lib/utils';

interface MeetingStatsProps {
  stats: PlanningMeetingStats;
  className?: string;
}

const MeetingStatsComponent = memo<MeetingStatsProps>(({ stats, className }) => {
  const statCards = [
    {
      title: 'Total Meetings',
      value: stats.total,
      icon: Calendar,
      color: 'text-blue-600',
      bgColor: 'bg-blue-50',
      borderColor: 'border-blue-200'
    },
    {
      title: 'Active Meetings',
      value: stats.active,
      icon: Clock,
      color: 'text-green-600',
      bgColor: 'bg-green-50',
      borderColor: 'border-green-200'
    },
    {
      title: 'Completed',
      value: stats.completed,
      icon: CheckCircle,
      color: 'text-emerald-600',
      bgColor: 'bg-emerald-50',
      borderColor: 'border-emerald-200'
    },
    {
      title: 'Upcoming',
      value: stats.upcoming,
      icon: TrendingUp,
      color: 'text-orange-600',
      bgColor: 'bg-orange-50',
      borderColor: 'border-orange-200'
    },
    {
      title: 'Today',
      value: stats.today,
      icon: Users,
      color: 'text-purple-600',
      bgColor: 'bg-purple-50',
      borderColor: 'border-purple-200'
    },
    {
      title: 'Cancelled',
      value: stats.cancelled,
      icon: XCircle,
      color: 'text-red-600',
      bgColor: 'bg-red-50',
      borderColor: 'border-red-200'
    }
  ];

  return (
    <div className={cn("grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-6", className)}>
      {statCards.map((stat) => {
        const Icon = stat.icon;
        return (
          <Card 
            key={stat.title}
            className={cn(
              "hover:shadow-md transition-all duration-200",
              stat.borderColor
            )}
          >
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {stat.title}
                </CardTitle>
                <div className={cn("p-2 rounded-lg", stat.bgColor)}>
                  <Icon className={cn("h-4 w-4", stat.color)} />
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="text-2xl font-bold text-foreground">
                {stat.value}
              </div>
              {stat.title === 'Total Meetings' && stats.total > 0 && (
                <div className="text-xs text-muted-foreground mt-1">
                  {((stats.completed / stats.total) * 100).toFixed(1)}% completed
                </div>
              )}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
});

MeetingStatsComponent.displayName = 'MeetingStats';

export default MeetingStatsComponent; 
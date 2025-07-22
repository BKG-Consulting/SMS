import React from 'react';
import { motion } from 'framer-motion';
import { Users, Building2, Shield, TrendingUp } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { InstitutionAnalytics } from '@/types/institution';

interface AnalyticsCardsProps {
  analytics: InstitutionAnalytics;
  branding?: any;
}

export function AnalyticsCards({ analytics, branding }: AnalyticsCardsProps) {
  const cards = [
    {
      title: 'Total Users',
      value: analytics.totalUsers,
      subtitle: `${analytics.activeUsers} active (${analytics.userGrowth}%)`,
      icon: Users,
      gradient: branding?.primaryColor ? `from-[${branding.primaryColor}] to-blue-600` : 'from-blue-500 to-blue-600',
      delay: 0.1,
    },
    {
      title: 'Departments',
      value: analytics.totalDepartments,
      subtitle: `${analytics.activeDepartments} active (${analytics.departmentUtilization}%)`,
      icon: Building2,
      gradient: branding?.secondaryColor ? `from-[${branding.secondaryColor}] to-green-600` : 'from-green-500 to-green-600',
      delay: 0.2,
    },
    {
      title: 'Roles',
      value: analytics.totalRoles,
      subtitle: `${analytics.activeRoles} active`,
      icon: Shield,
      gradient: branding?.primaryColor ? `from-[${branding.primaryColor}] to-purple-600` : 'from-purple-500 to-purple-600',
      delay: 0.3,
    },
    {
      title: 'Growth',
      value: `+${analytics.userGrowth}%`,
      subtitle: 'User growth this month',
      icon: TrendingUp,
      gradient: branding?.accentColor ? `from-[${branding.accentColor}] to-teal-600` : 'from-teal-500 to-teal-600',
      delay: 0.4,
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {cards.map((card) => (
        <motion.div
          key={card.title}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: card.delay }}
        >
          <Card className={`bg-gradient-to-r ${card.gradient} text-white`}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{card.title}</CardTitle>
              <card.icon className="h-4 w-4" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{card.value}</div>
              <p className={`text-xs ${card.gradient.includes('blue') ? 'text-blue-100' : card.gradient.includes('green') ? 'text-green-100' : card.gradient.includes('purple') ? 'text-purple-100' : 'text-orange-100'}`}>
                {card.subtitle}
              </p>
            </CardContent>
          </Card>
        </motion.div>
      ))}
    </div>
  );
}
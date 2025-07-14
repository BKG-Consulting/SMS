"use client";

import { useState, useEffect, useMemo } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  BarChart3, 
  TrendingUp, 
  AlertTriangle, 
  CheckCircle, 
  Clock, 
  XCircle,
  Filter,
  RefreshCw,
  Calendar,
  Building,
  Target,
  PieChart,
  FileText,
  Users,
  Activity
} from "lucide-react";
import { toast } from "sonner";
import { getGlobalFindings } from "@/api/findingService";
import { useAuthStore } from "@/store/authStore";

interface Finding {
  id: string;
  title: string;
  description: string;
  status: string;
  criteria: string;
  createdAt: string;
  updatedAt: string;
  category: string;
  department: string;
  audit: {
    type: string;
    auditProgram: {
      title: string;
    };
  };
}

interface GlobalFindingsResponse {
  message: string;
  findings: Finding[];
  total: number;
  page: number;
  pageSize: number;
}

export default function AuditAnalytics() {
  const { accessToken } = useAuthStore();
  const [findings, setFindings] = useState<Finding[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [timeFilter, setTimeFilter] = useState<string>("all");
  const [departmentFilter, setDepartmentFilter] = useState<string>("all");

  // Fetch global findings data
  useEffect(() => {
    const fetchFindings = async () => {
      if (!accessToken) return;
      
      try {
        setLoading(true);
        setError(null);
        
        const filters: Record<string, any> = {};
        if (timeFilter !== "all") {
          const now = new Date();
          let startDate: Date;
          
          switch (timeFilter) {
            case "30days":
              startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
              break;
            case "90days":
              startDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
              break;
            case "6months":
              startDate = new Date(now.getTime() - 180 * 24 * 60 * 60 * 1000);
              break;
            default:
              startDate = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
          }
          filters.createdAt = startDate.toISOString();
        }
        
        if (departmentFilter !== "all") {
          filters.department = departmentFilter;
        }
        
        const response = await getGlobalFindings(filters, accessToken);
        setFindings(response.findings || []);
      } catch (err) {
        console.error("Error fetching findings:", err);
        setError("Failed to load audit analytics data");
        toast.error("Failed to load audit analytics");
      } finally {
        setLoading(false);
      }
    };

    fetchFindings();
  }, [accessToken, timeFilter, departmentFilter]);

  // Compute analytics data
  const analytics = useMemo(() => {
    if (!findings.length) return null;

    const totalFindings = findings.length;
    const acceptedFindings = findings.filter(f => f.status === "ACCEPTED").length;
    const refusedFindings = findings.filter(f => f.status === "REFUSED").length;
    const pendingFindings = findings.filter(f => f.status === "PENDING").length;

    // Category breakdown
    const categoryBreakdown = findings.reduce((acc, finding) => {
      acc[finding.category] = (acc[finding.category] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    // Department breakdown
    const departmentBreakdown = findings.reduce((acc, finding) => {
      acc[finding.department] = (acc[finding.department] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    // Audit type breakdown
    const auditTypeBreakdown = findings.reduce((acc, finding) => {
      acc[finding.audit.type] = (acc[finding.audit.type] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    // Monthly trends (last 6 months)
    const monthlyTrends = Array.from({ length: 6 }, (_, i) => {
      const date = new Date();
      date.setMonth(date.getMonth() - i);
      const monthKey = date.toISOString().slice(0, 7); // YYYY-MM
      const monthFindings = findings.filter(f => 
        f.createdAt.startsWith(monthKey)
      ).length;
      return {
        month: date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
        count: monthFindings
      };
    }).reverse();

    // Top departments by findings count
    const topDepartments = Object.entries(departmentBreakdown)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 5)
      .map(([dept, count]) => ({ department: dept, count }));

    return {
      totalFindings,
      acceptedFindings,
      refusedFindings,
      pendingFindings,
      categoryBreakdown,
      departmentBreakdown,
      auditTypeBreakdown,
      monthlyTrends,
      topDepartments,
      acceptanceRate: totalFindings > 0 ? Math.round((acceptedFindings / totalFindings) * 100) : 0
    };
  }, [findings]);

  const handleRefresh = () => {
    setTimeFilter("all");
    setDepartmentFilter("all");
  };

  if (loading) {
    return (
      <Card className="border border-slate-200/60 shadow-sm bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm rounded-xl overflow-hidden">
        <CardHeader className="pb-4 bg-gradient-to-r from-slate-50 to-white dark:from-slate-800 dark:to-slate-700 border-b border-slate-200/60">
          <CardTitle className="text-lg font-semibold text-slate-900 dark:text-white flex items-center gap-2">
            <div className="p-2 bg-gradient-to-br from-[#00A79D]/10 to-[#00A79D]/5 dark:from-[#00A79D]/20 dark:to-[#00A79D]/10 rounded-lg border border-[#00A79D]/20">
              <BarChart3 className="h-5 w-5 text-[#00A79D]" />
            </div>
            Audit Analytics
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          <div className="flex items-center justify-center h-32">
            <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
              <RefreshCw className="h-4 w-4 animate-spin" />
              Loading audit analytics...
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className="border border-slate-200/60 shadow-sm bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm rounded-xl overflow-hidden">
        <CardHeader className="pb-4 bg-gradient-to-r from-slate-50 to-white dark:from-slate-800 dark:to-slate-700 border-b border-slate-200/60">
          <CardTitle className="text-lg font-semibold text-slate-900 dark:text-white flex items-center gap-2">
            <div className="p-2 bg-gradient-to-br from-[#00A79D]/10 to-[#00A79D]/5 dark:from-[#00A79D]/20 dark:to-[#00A79D]/10 rounded-lg border border-[#00A79D]/20">
              <BarChart3 className="h-5 w-5 text-[#00A79D]" />
            </div>
            Audit Analytics
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          <div className="flex items-center justify-center h-32">
            <div className="text-center">
              <AlertTriangle className="h-8 w-8 text-red-500 mx-auto mb-2" />
              <p className="text-slate-600 dark:text-slate-400">{error}</p>
              <Button onClick={handleRefresh} variant="outline" size="sm" className="mt-2">
                <RefreshCw className="h-4 w-4 mr-2" />
                Retry
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!analytics) {
    return (
      <Card className="border border-slate-200/60 shadow-sm bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm rounded-xl overflow-hidden">
        <CardHeader className="pb-4 bg-gradient-to-r from-slate-50 to-white dark:from-slate-800 dark:to-slate-700 border-b border-slate-200/60">
          <CardTitle className="text-lg font-semibold text-slate-900 dark:text-white flex items-center gap-2">
            <div className="p-2 bg-gradient-to-br from-[#00A79D]/10 to-[#00A79D]/5 dark:from-[#00A79D]/20 dark:to-[#00A79D]/10 rounded-lg border border-[#00A79D]/20">
              <BarChart3 className="h-5 w-5 text-[#00A79D]" />
            </div>
            Audit Analytics
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          <div className="flex items-center justify-center h-32">
            <div className="text-center">
              <FileText className="h-8 w-8 text-slate-400 mx-auto mb-2" />
              <p className="text-slate-600 dark:text-slate-400">No audit findings data available</p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border border-slate-200/60 shadow-sm bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm rounded-xl overflow-hidden">
      <CardHeader className="pb-4 bg-gradient-to-r from-slate-50 to-white dark:from-slate-800 dark:to-slate-700 border-b border-slate-200/60">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-lg font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <div className="p-2 bg-gradient-to-br from-[#00A79D]/10 to-[#00A79D]/5 dark:from-[#00A79D]/20 dark:to-[#00A79D]/10 rounded-lg border border-[#00A79D]/20">
                <BarChart3 className="h-5 w-5 text-[#00A79D]" />
              </div>
              Audit Analytics
            </CardTitle>
            <CardDescription className="text-slate-600 dark:text-slate-400 mt-1">
              Comprehensive analysis of audit findings and trends
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Select value={timeFilter} onValueChange={setTimeFilter}>
              <SelectTrigger className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Time</SelectItem>
                <SelectItem value="30days">Last 30 Days</SelectItem>
                <SelectItem value="90days">Last 90 Days</SelectItem>
                <SelectItem value="6months">Last 6 Months</SelectItem>
                <SelectItem value="1year">Last Year</SelectItem>
              </SelectContent>
            </Select>
            <Select value={departmentFilter} onValueChange={setDepartmentFilter}>
              <SelectTrigger className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Departments</SelectItem>
                {Object.keys(analytics.departmentBreakdown).map(dept => (
                  <SelectItem key={dept} value={dept}>{dept}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button onClick={handleRefresh} variant="outline" size="sm">
              <RefreshCw className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-6">
        {/* Key Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <Card className="border border-slate-200/60 bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-600 dark:text-slate-400">Total Findings</p>
                  <p className="text-2xl font-bold text-slate-900 dark:text-white">{analytics.totalFindings}</p>
                </div>
                <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
                  <FileText className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border border-slate-200/60 bg-gradient-to-br from-green-50 to-green-100 dark:from-green-900/20 dark:to-green-800/20">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-600 dark:text-slate-400">Accepted</p>
                  <p className="text-2xl font-bold text-slate-900 dark:text-white">{analytics.acceptedFindings}</p>
                </div>
                <div className="p-2 bg-green-100 dark:bg-green-900/30 rounded-lg">
                  <CheckCircle className="h-5 w-5 text-green-600 dark:text-green-400" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border border-slate-200/60 bg-gradient-to-br from-red-50 to-red-100 dark:from-red-900/20 dark:to-red-800/20">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-600 dark:text-slate-400">Refused</p>
                  <p className="text-2xl font-bold text-slate-900 dark:text-white">{analytics.refusedFindings}</p>
                </div>
                <div className="p-2 bg-red-100 dark:bg-red-900/30 rounded-lg">
                  <XCircle className="h-5 w-5 text-red-600 dark:text-red-400" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border border-slate-200/60 bg-gradient-to-br from-[#00A79D]/10 to-[#00A79D]/5 dark:from-[#00A79D]/20 dark:to-[#00A79D]/10">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-600 dark:text-slate-400">Acceptance Rate</p>
                  <p className="text-2xl font-bold text-slate-900 dark:text-white">{analytics.acceptanceRate}%</p>
                </div>
                <div className="p-2 bg-[#00A79D]/20 dark:bg-[#00A79D]/30 rounded-lg">
                  <TrendingUp className="h-5 w-5 text-[#00A79D]" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Category Breakdown */}
          <Card className="border border-slate-200/60">
            <CardHeader>
              <CardTitle className="text-base font-semibold flex items-center gap-2">
                <PieChart className="h-4 w-4 text-[#00A79D]" />
                Findings by Category
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {Object.entries(analytics.categoryBreakdown).map(([category, count]) => (
                  <div key={category} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className={`w-3 h-3 rounded-full ${
                        category === 'NON_CONFORMITY' ? 'bg-red-500' :
                        category === 'IMPROVEMENT' ? 'bg-yellow-500' :
                        category === 'COMPLIANCE' ? 'bg-green-500' : 'bg-blue-500'
                      }`} />
                      <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                        {category.replace('_', ' ')}
                      </span>
                    </div>
                    <Badge variant="secondary" className="bg-slate-100 dark:bg-slate-700">
                      {count}
                    </Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Top Departments */}
          <Card className="border border-slate-200/60">
            <CardHeader>
              <CardTitle className="text-base font-semibold flex items-center gap-2">
                <Building className="h-4 w-4 text-[#00A79D]" />
                Top Departments
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {analytics.topDepartments.map(({ department, count }) => (
                  <div key={department} className="flex items-center justify-between">
                    <span className="text-sm font-medium text-slate-700 dark:text-slate-300 truncate">
                      {department}
                    </span>
                    <div className="flex items-center gap-2">
                      <div className="w-20 bg-slate-200 dark:bg-slate-700 rounded-full h-2">
                        <div 
                          className="bg-[#00A79D] h-2 rounded-full" 
                          style={{ width: `${(count / analytics.totalFindings) * 100}%` }}
                        />
                      </div>
                      <Badge variant="secondary" className="bg-slate-100 dark:bg-slate-700">
                        {count}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Monthly Trends */}
        <Card className="border border-slate-200/60 mt-6">
          <CardHeader>
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <Activity className="h-4 w-4 text-[#00A79D]" />
              Monthly Trends
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-end justify-between h-32">
              {analytics.monthlyTrends.map(({ month, count }) => (
                <div key={month} className="flex flex-col items-center gap-2">
                  <div 
                    className="bg-[#00A79D] rounded-t-sm min-w-[20px]"
                    style={{ 
                      height: `${Math.max((count / Math.max(...analytics.monthlyTrends.map(t => t.count))) * 80, 4)}px` 
                    }}
                  />
                  <span className="text-xs text-slate-600 dark:text-slate-400 text-center">
                    {month}
                  </span>
                  <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    {count}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Summary Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
          <Card className="border border-slate-200/60">
            <CardContent className="p-4">
              <div className="text-center">
                <p className="text-sm font-medium text-slate-600 dark:text-slate-400">Audit Types</p>
                <div className="mt-2 space-y-1">
                  {Object.entries(analytics.auditTypeBreakdown).map(([type, count]) => (
                    <div key={type} className="flex justify-between text-sm">
                      <span className="text-slate-700 dark:text-slate-300">
                        {type.replace('_', ' ')}
                      </span>
                      <span className="font-medium text-slate-900 dark:text-white">{count}</span>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border border-slate-200/60">
            <CardContent className="p-4">
              <div className="text-center">
                <p className="text-sm font-medium text-slate-600 dark:text-slate-400">Status Distribution</p>
                <div className="mt-2 space-y-1">
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-700 dark:text-slate-300">Accepted</span>
                    <span className="font-medium text-green-600">{analytics.acceptedFindings}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-700 dark:text-slate-300">Refused</span>
                    <span className="font-medium text-red-600">{analytics.refusedFindings}</span>
                  </div>
                  {analytics.pendingFindings > 0 && (
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-700 dark:text-slate-300">Pending</span>
                      <span className="font-medium text-yellow-600">{analytics.pendingFindings}</span>
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border border-slate-200/60">
            <CardContent className="p-4">
              <div className="text-center">
                <p className="text-sm font-medium text-slate-600 dark:text-slate-400">Quick Stats</p>
                <div className="mt-2 space-y-1">
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-700 dark:text-slate-300">Departments</span>
                    <span className="font-medium text-slate-900 dark:text-white">
                      {Object.keys(analytics.departmentBreakdown).length}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-700 dark:text-slate-300">Categories</span>
                    <span className="font-medium text-slate-900 dark:text-white">
                      {Object.keys(analytics.categoryBreakdown).length}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-700 dark:text-slate-300">Avg/Dept</span>
                    <span className="font-medium text-slate-900 dark:text-white">
                      {Math.round(analytics.totalFindings / Object.keys(analytics.departmentBreakdown).length)}
                    </span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </CardContent>
    </Card>
  );
} 
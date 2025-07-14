import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  FileText, 
  ClipboardList, 
  CheckCircle, 
  Clock, 
  AlertTriangle,
  TrendingUp,
  Users,
  Archive,
  Edit3,
  Eye
} from "lucide-react";

interface OverviewCardsGroupProps {
  data: {
    totalAuditPrograms?: { value: number; growthRate: number };
    activeAuditPrograms?: { value: number; growthRate: number };
    totalAudits?: { value: number; growthRate: number };
    completedAudits?: { value: number; growthRate: number };
    pendingAudits?: { value: number; growthRate: number };
    totalDocuments?: { value: number; growthRate: number };
    documentsUnderReview?: { value: number; growthRate: number };
    changeRequests?: { value: number; growthRate: number };
    pendingChangeRequests?: { value: number; growthRate: number };
  };
}

export function OverviewCardsGroup({ data }: OverviewCardsGroupProps) {
  const formatNumber = (num: number) => {
    if (num >= 1000) return `${(num / 1000).toFixed(1)}k`;
    return num.toString();
  };

  const getGrowthColor = (rate: number) => {
    if (rate > 0) return "text-green-600 dark:text-green-400";
    if (rate < 0) return "text-red-600 dark:text-red-400";
    return "text-gray-600 dark:text-gray-400";
  };

  const getGrowthIcon = (rate: number) => {
    if (rate > 0) return "↗";
    if (rate < 0) return "↘";
    return "→";
  };

  return (
    <div className="space-y-8">
      {/* Audit Programs & Audits Section */}
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
            <ClipboardList className="h-5 w-5 text-blue-600 dark:text-blue-400" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              Audit Management
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Programs, audits, and execution status
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Total Audit Programs */}
          <Card className="border-0 shadow-sm hover:shadow-md transition-shadow">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-400">
                  Total Programs
                </CardTitle>
                <div className="p-2 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                  <ClipboardList className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-bold text-gray-900 dark:text-white">
                  {formatNumber(data.totalAuditPrograms?.value || 0)}
                </span>
                <span className={`text-sm ${getGrowthColor(data.totalAuditPrograms?.growthRate || 0)}`}>
                  {getGrowthIcon(data.totalAuditPrograms?.growthRate || 0)} {Math.abs(data.totalAuditPrograms?.growthRate || 0)}%
                </span>
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Audit programs created
              </p>
            </CardContent>
          </Card>

          {/* Active Audit Programs */}
          <Card className="border-0 shadow-sm hover:shadow-md transition-shadow">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-400">
                  Active Programs
                </CardTitle>
                <div className="p-2 bg-green-50 dark:bg-green-900/20 rounded-lg">
                  <TrendingUp className="h-4 w-4 text-green-600 dark:text-green-400" />
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-bold text-gray-900 dark:text-white">
                  {formatNumber(data.activeAuditPrograms?.value || 0)}
                </span>
                <span className={`text-sm ${getGrowthColor(data.activeAuditPrograms?.growthRate || 0)}`}>
                  {getGrowthIcon(data.activeAuditPrograms?.growthRate || 0)} {Math.abs(data.activeAuditPrograms?.growthRate || 0)}%
                </span>
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Currently running
              </p>
            </CardContent>
          </Card>

          {/* Total Audits */}
          <Card className="border-0 shadow-sm hover:shadow-md transition-shadow">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-400">
                  Total Audits
                </CardTitle>
                <div className="p-2 bg-purple-50 dark:bg-purple-900/20 rounded-lg">
                  <Users className="h-4 w-4 text-purple-600 dark:text-purple-400" />
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-bold text-gray-900 dark:text-white">
                  {formatNumber(data.totalAudits?.value || 0)}
                </span>
                <span className={`text-sm ${getGrowthColor(data.totalAudits?.growthRate || 0)}`}>
                  {getGrowthIcon(data.totalAudits?.growthRate || 0)} {Math.abs(data.totalAudits?.growthRate || 0)}%
                </span>
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Audits scheduled
              </p>
            </CardContent>
          </Card>

          {/* Completed Audits */}
          <Card className="border-0 shadow-sm hover:shadow-md transition-shadow">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-400">
                  Completed
                </CardTitle>
                <div className="p-2 bg-emerald-50 dark:bg-emerald-900/20 rounded-lg">
                  <CheckCircle className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-bold text-gray-900 dark:text-white">
                  {formatNumber(data.completedAudits?.value || 0)}
                </span>
                <span className={`text-sm ${getGrowthColor(data.completedAudits?.growthRate || 0)}`}>
                  {getGrowthIcon(data.completedAudits?.growthRate || 0)} {Math.abs(data.completedAudits?.growthRate || 0)}%
                </span>
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Successfully finished
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Pending Audits - Highlight Card */}
        {(data.pendingAudits?.value || 0) > 0 && (
          <Card className="border-l-4 border-l-orange-500 bg-orange-50 dark:bg-orange-900/10">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-orange-100 dark:bg-orange-900/30 rounded-lg">
                    <Clock className="h-5 w-5 text-orange-600 dark:text-orange-400" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-orange-900 dark:text-orange-100">
                      {data.pendingAudits?.value || 0} Pending Audits
                    </h4>
                    <p className="text-sm text-orange-700 dark:text-orange-200">
                      Require attention or Principal approval
                    </p>
                  </div>
                </div>
                <Badge variant="outline" className="border-orange-300 text-orange-700 dark:border-orange-600 dark:text-orange-300">
                  Monitor
                </Badge>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Documents Section */}
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-teal-100 dark:bg-teal-900/30 rounded-lg">
            <FileText className="h-5 w-5 text-teal-600 dark:text-teal-400" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              Document Management
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Policies, procedures, and change requests
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Total Documents */}
          <Card className="border-0 shadow-sm hover:shadow-md transition-shadow">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-400">
                  Total Documents
                </CardTitle>
                <div className="p-2 bg-teal-50 dark:bg-teal-900/20 rounded-lg">
                  <Archive className="h-4 w-4 text-teal-600 dark:text-teal-400" />
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-bold text-gray-900 dark:text-white">
                  {formatNumber(data.totalDocuments?.value || 0)}
                </span>
                <span className={`text-sm ${getGrowthColor(data.totalDocuments?.growthRate || 0)}`}>
                  {getGrowthIcon(data.totalDocuments?.growthRate || 0)} {Math.abs(data.totalDocuments?.growthRate || 0)}%
                </span>
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Documents in system
              </p>
            </CardContent>
          </Card>

          {/* Documents Under Review */}
          <Card className="border-0 shadow-sm hover:shadow-md transition-shadow">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-400">
                  Under Review
                </CardTitle>
                <div className="p-2 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg">
                  <Eye className="h-4 w-4 text-yellow-600 dark:text-yellow-400" />
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-bold text-gray-900 dark:text-white">
                  {formatNumber(data.documentsUnderReview?.value || 0)}
                </span>
                <span className={`text-sm ${getGrowthColor(data.documentsUnderReview?.growthRate || 0)}`}>
                  {getGrowthIcon(data.documentsUnderReview?.growthRate || 0)} {Math.abs(data.documentsUnderReview?.growthRate || 0)}%
                </span>
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Awaiting approval
              </p>
            </CardContent>
          </Card>

          {/* Change Requests */}
          <Card className="border-0 shadow-sm hover:shadow-md transition-shadow">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-400">
                  Change Requests
                </CardTitle>
                <div className="p-2 bg-indigo-50 dark:bg-indigo-900/20 rounded-lg">
                  <Edit3 className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-bold text-gray-900 dark:text-white">
                  {formatNumber(data.changeRequests?.value || 0)}
                </span>
                <span className={`text-sm ${getGrowthColor(data.changeRequests?.growthRate || 0)}`}>
                  {getGrowthIcon(data.changeRequests?.growthRate || 0)} {Math.abs(data.changeRequests?.growthRate || 0)}%
                </span>
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Total requests
              </p>
            </CardContent>
          </Card>

          {/* Pending Change Requests */}
          <Card className="border-0 shadow-sm hover:shadow-md transition-shadow">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-400">
                  Pending Requests
                </CardTitle>
                <div className="p-2 bg-red-50 dark:bg-red-900/20 rounded-lg">
                  <AlertTriangle className="h-4 w-4 text-red-600 dark:text-red-400" />
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-bold text-gray-900 dark:text-white">
                  {formatNumber(data.pendingChangeRequests?.value || 0)}
                </span>
                <span className={`text-sm ${getGrowthColor(data.pendingChangeRequests?.growthRate || 0)}`}>
                  {getGrowthIcon(data.pendingChangeRequests?.growthRate || 0)} {Math.abs(data.pendingChangeRequests?.growthRate || 0)}%
                </span>
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Need attention
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Action Required Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Documents Under Review Alert */}
          {(data.documentsUnderReview?.value || 0) > 0 && (
            <Card className="border-l-4 border-l-yellow-500 bg-yellow-50 dark:bg-yellow-900/10">
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-yellow-100 dark:bg-yellow-900/30 rounded-lg">
                      <Eye className="h-5 w-5 text-yellow-600 dark:text-yellow-400" />
                    </div>
                    <div>
                      <h4 className="font-semibold text-yellow-900 dark:text-yellow-100">
                        {data.documentsUnderReview?.value || 0} Documents Under Review
                      </h4>
                      <p className="text-sm text-yellow-700 dark:text-yellow-200">
                        Ready for approval
                      </p>
                    </div>
                  </div>
                  <Badge variant="outline" className="border-yellow-300 text-yellow-700 dark:border-yellow-600 dark:text-yellow-300">
                    Review
                  </Badge>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Pending Change Requests Alert */}
          {(data.pendingChangeRequests?.value || 0) > 0 && (
            <Card className="border-l-4 border-l-red-500 bg-red-50 dark:bg-red-900/10">
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-red-100 dark:bg-red-900/30 rounded-lg">
                      <AlertTriangle className="h-5 w-5 text-red-600 dark:text-red-400" />
                    </div>
                    <div>
                      <h4 className="font-semibold text-red-900 dark:text-red-100">
                        {data.pendingChangeRequests?.value || 0} Pending Change Requests
                      </h4>
                      <p className="text-sm text-red-700 dark:text-red-200">
                        Require immediate attention
                      </p>
                    </div>
                  </div>
                  <Badge variant="outline" className="border-red-300 text-red-700 dark:border-red-600 dark:text-red-300">
                    Urgent
                  </Badge>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

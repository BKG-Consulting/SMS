'use client';
import React from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useRouter } from "next/navigation";
import { 
  CheckCircle, 
  FileText, 
  Clock, 
  Archive, 
  Eye, 
  User, 
  Calendar,
  GitBranch,
  ExternalLink,
  History
} from "lucide-react";

interface DocumentVersion {
  id: string;
  version: number;
  createdAt: string;
  createdById: string;
  status: 'CURRENT' | 'OBSOLETE' | 'ARCHIVED';
  isCurrent: boolean;
  changeSummary?: string;
  appliedAt?: string;
  changeRequest?: {
    id: string;
    clauseNumber: string;
    proposedChange: string;
  };
  createdBy?: {
    firstName: string;
    lastName: string;
  };
}

interface DocumentVersionsProps {
  versions: DocumentVersion[] | null;
  loading: boolean;
  documentId: string;
}

export function DocumentVersions({ versions, loading, documentId }: DocumentVersionsProps) {
  const router = useRouter();

  const handleViewVersion = (versionId: string) => {
    router.push(`/documents/${documentId}/view?version=${versionId}`);
  };

  const getStatusBadge = (status: string, isCurrent: boolean) => {
    if (isCurrent) {
      return (
        <Badge className="bg-green-100 text-green-800 border-green-200 dark:bg-green-900/20 dark:text-green-400 dark:border-green-800">
          <CheckCircle className="h-3 w-3 mr-1" />
          Current
        </Badge>
      );
    }
    switch (status) {
      case 'OBSOLETE':
        return (
          <Badge className="bg-gray-100 text-gray-800 border-gray-200 dark:bg-gray-900/20 dark:text-gray-400 dark:border-gray-800">
            <Archive className="h-3 w-3 mr-1" />
            Obsolete
          </Badge>
        );
      case 'ARCHIVED':
        return (
          <Badge className="bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/20 dark:text-blue-400 dark:border-blue-800">
            <Clock className="h-3 w-3 mr-1" />
            Archived
          </Badge>
        );
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <Skeleton className="h-6 w-32 rounded" />
          <Skeleton className="h-6 w-16 rounded" />
        </div>
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="border-0 shadow-sm">
              <CardContent className="p-6">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <Skeleton className="h-6 w-24 rounded" />
                    <Skeleton className="h-6 w-20 rounded" />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <Skeleton className="h-4 w-full rounded" />
                    <Skeleton className="h-4 w-full rounded" />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (!versions || versions.length === 0) {
    return (
      <div className="text-center py-12">
        <div className="text-gray-400 text-4xl mb-4">📄</div>
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
          No Versions Found
        </h3>
        <p className="text-gray-600 dark:text-gray-400">
          This document doesn't have any version history yet.
        </p>
      </div>
    );
  }

  // Sort versions by version number (newest first)
  const sortedVersions = [...versions].sort((a, b) => b.version - a.version);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
            <History className="h-5 w-5 text-blue-600 dark:text-blue-400" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              Document Versions
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Version history and change tracking
            </p>
          </div>
        </div>
        <Badge variant="outline" className="text-sm">
          {versions.length} version{versions.length !== 1 ? 's' : ''}
        </Badge>
      </div>
      
      {/* Timeline */}
      <div className="relative">
        {/* Timeline line */}
        <div className="absolute left-6 top-0 bottom-0 w-0.5 bg-gray-200 dark:bg-gray-700"></div>
        
        <div className="space-y-6">
          {sortedVersions.map((version, index) => (
            <div key={version.id} className="relative">
              {/* Timeline dot */}
              <div className={`absolute left-6 w-3 h-3 rounded-full border-2 border-white dark:border-gray-800 transform -translate-x-1/2 ${
                version.isCurrent 
                  ? 'bg-green-500 border-green-500' 
                  : 'bg-gray-400 border-gray-400'
              }`}></div>
              
              <Card 
                className={`ml-12 border-0 shadow-sm transition-all duration-200 hover:shadow-md ${
                  version.isCurrent 
                    ? 'bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 border-l-4 border-l-green-500' 
                    : 'bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm'
                }`}
              >
                <CardContent className="p-6">
                  <div className="space-y-4">
                    {/* Version Header */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className={`p-2 rounded-lg ${
                          version.isCurrent 
                            ? 'bg-green-100 dark:bg-green-900/30' 
                            : 'bg-gray-100 dark:bg-gray-800'
                        }`}>
                          <GitBranch className={`h-4 w-4 ${
                            version.isCurrent 
                              ? 'text-green-600 dark:text-green-400' 
                              : 'text-gray-600 dark:text-gray-400'
                          }`} />
                        </div>
                        <div>
                          <h4 className="text-lg font-semibold text-gray-900 dark:text-white">
                            Version {version.version}
                          </h4>
                          <div className="flex items-center gap-2 mt-1">
                            {getStatusBadge(version.status, version.isCurrent)}
                            {version.isCurrent && (
                              <span className="text-xs text-green-600 dark:text-green-400 font-medium">
                                Latest
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleViewVersion(version.id)}
                          className="border-blue-200 text-blue-700 hover:bg-blue-50 dark:border-blue-800 dark:text-blue-400 dark:hover:bg-blue-900/20"
                        >
                          <Eye className="h-4 w-4 mr-1" />
                          View
                        </Button>
                      </div>
                    </div>
                    
                    {/* Version Details */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-3">
                        <div className="flex items-center gap-2 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                          <Calendar className="h-4 w-4 text-gray-500" />
                          <div>
                            <div className="text-sm font-medium text-gray-700 dark:text-gray-300">
                              Created
                            </div>
                            <div className="text-sm text-gray-600 dark:text-gray-400">
                              {new Date(version.createdAt).toLocaleDateString()}
                            </div>
                          </div>
                        </div>
                        
                        {version.createdBy && (
                          <div className="flex items-center gap-2 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                            <User className="h-4 w-4 text-gray-500" />
                            <div>
                              <div className="text-sm font-medium text-gray-700 dark:text-gray-300">
                                Created By
                              </div>
                              <div className="text-sm text-gray-600 dark:text-gray-400">
                                {version.createdBy.firstName} {version.createdBy.lastName}
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                      
                      {version.changeRequest && (
                        <div className="space-y-3">
                          <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
                            <div className="flex items-center gap-2 mb-2">
                              <FileText className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                              <span className="text-sm font-medium text-blue-800 dark:text-blue-200">
                                Change Request
                              </span>
                            </div>
                            <div className="space-y-1">
                              <div className="text-sm text-blue-700 dark:text-blue-300">
                                Clause {version.changeRequest.clauseNumber}
                              </div>
                              <p className="text-sm text-blue-600 dark:text-blue-400 line-clamp-2">
                                {version.changeRequest.proposedChange}
                              </p>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                    
                    {/* Change Summary */}
                    {version.changeSummary && (
                      <div className="pt-4 border-t border-gray-200 dark:border-gray-700">
                        <div className="flex items-center gap-2 mb-2">
                          <FileText className="h-4 w-4 text-gray-500" />
                          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                            Change Summary
                          </span>
                        </div>
                        <p className="text-sm text-gray-600 dark:text-gray-400 bg-gray-50 dark:bg-gray-800 p-3 rounded-lg">
                          {version.changeSummary}
                        </p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
} 
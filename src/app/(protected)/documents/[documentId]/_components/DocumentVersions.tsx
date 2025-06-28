'use client';
import React from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useRouter } from "next/navigation";
import { CheckCircle, FileText, Clock, Archive, Eye } from "lucide-react";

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
      return <Badge variant="default" className="flex items-center gap-1"><CheckCircle className="h-3 w-3" />Current</Badge>;
    }
    switch (status) {
      case 'OBSOLETE':
        return <Badge variant="secondary" className="flex items-center gap-1"><Archive className="h-3 w-3" />Obsolete</Badge>;
      case 'ARCHIVED':
        return <Badge variant="outline" className="flex items-center gap-1"><Clock className="h-3 w-3" />Archived</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  if (loading) {
    return <Skeleton className="h-32 w-full rounded" />;
  }

  if (!versions || versions.length === 0) {
    return <div className="text-gray-400 italic">No versions found for this document.</div>;
  }

  // Sort versions by version number (newest first)
  const sortedVersions = [...versions].sort((a, b) => b.version - a.version);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">Document Versions</h3>
        <Badge variant="outline" className="text-sm">
          {versions.length} version{versions.length !== 1 ? 's' : ''}
        </Badge>
      </div>
      
      <div className="space-y-3">
        {sortedVersions.map((version) => (
          <Card 
            key={version.id} 
            className={`transition-all duration-200 ${
              version.isCurrent 
                ? 'border-primary bg-primary/5' 
                : 'border-gray-200 dark:border-gray-700'
            }`}
          >
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <CardTitle className="text-lg">Version {version.version}</CardTitle>
                  {getStatusBadge(version.status, version.isCurrent)}
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleViewVersion(version.id)}
                    className="text-blue-600 hover:text-blue-800"
                  >
                    <Eye className="h-4 w-4 mr-1" />
                    View
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div>
                  <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400 mb-1">
                    <FileText className="h-4 w-4" />
                    <span className="font-medium">Created</span>
                  </div>
                  <p>{new Date(version.createdAt).toLocaleString()}</p>
                  {version.createdBy && (
                    <p className="text-gray-600 dark:text-gray-400">
                      by {version.createdBy.firstName} {version.createdBy.lastName}
                    </p>
                  )}
                </div>
                
                {version.changeRequest && (
                  <div>
                    <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400 mb-1">
                      <FileText className="h-4 w-4" />
                      <span className="font-medium">Change Request</span>
                    </div>
                    <p className="text-blue-600 dark:text-blue-400">
                      Clause {version.changeRequest.clauseNumber}
                    </p>
                    <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-2">
                      {version.changeRequest.proposedChange}
                    </p>
                  </div>
                )}
              </div>
              
              {version.changeSummary && (
                <div className="mt-3 pt-3 border-t">
                  <div className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Change Summary:
                  </div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    {version.changeSummary}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
} 
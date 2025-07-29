'use client';
import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  FileText, 
  Clock, 
  User, 
  Download, 
  Eye, 
  Archive,
  RefreshCw,
  AlertCircle,
  CheckCircle,
  XCircle
} from "lucide-react";
import { DocumentVersion } from "@/store/documentsStore";

interface DocumentVersionHistoryProps {
  documentId: string;
  token: string;
}

interface VersionWithDetails extends DocumentVersion {
  changeRequest?: {
    id: string;
    clauseNumber?: string;
    proposedChange?: string;
    status: string;
    requestedBy?: {
      firstName: string;
      lastName: string;
      email: string;
    };
  };
  createdBy?: {
    firstName: string;
    lastName: string;
    email: string;
  };
}

export function DocumentVersionHistory({ documentId, token }: DocumentVersionHistoryProps) {
  const [versions, setVersions] = useState<VersionWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchVersions();
  }, [documentId, token]);

  const fetchVersions = async () => {
    try {
      setLoading(true);
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL || "https://dualdauth.onrender.com"}/api/documents/${documentId}/versions`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      
      if (!response.ok) {
        throw new Error('Failed to fetch versions');
      }
      
      const data = await response.json();
      setVersions(data.versions || []);
    } catch (err: any) {
      setError(err.message || 'Failed to load version history');
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'ACTIVE':
        return <CheckCircle className="h-4 w-4 text-green-600" />;
      case 'OBSOLETE':
        return <Archive className="h-4 w-4 text-gray-500" />;
      case 'ARCHIVED':
        return <Archive className="h-4 w-4 text-yellow-600" />;
      default:
        return <AlertCircle className="h-4 w-4 text-gray-500" />;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'ACTIVE':
        return <Badge className="bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400">Current</Badge>;
      case 'OBSOLETE':
        return <Badge className="bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200">Archived</Badge>;
      case 'ARCHIVED':
        return <Badge className="bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400">Archived</Badge>;
      default:
        return <Badge className="bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200">{status}</Badge>;
    }
  };

  const handleViewVersion = (version: VersionWithDetails) => {
    // Open the version in a new tab
    window.open(version.fileUrl, '_blank');
  };

  if (loading) {
    return (
      <Card className="border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <FileText className="h-5 w-5 text-purple-600 dark:text-purple-400" />
            Version History
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="animate-pulse">
                <div className="h-20 bg-gray-200 dark:bg-gray-700 rounded-lg"></div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className="border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <FileText className="h-5 w-5 text-purple-600 dark:text-purple-400" />
            Version History
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
            <p className="text-gray-600 dark:text-gray-400">{error}</p>
            <Button onClick={fetchVersions} className="mt-4">
              Try Again
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (versions.length === 0) {
    return (
      <Card className="border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <FileText className="h-5 w-5 text-purple-600 dark:text-purple-400" />
            Version History
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600 dark:text-gray-400">No version history available</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-0 shadow-sm">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <FileText className="h-5 w-5 text-purple-600 dark:text-purple-400" />
          Version History
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {versions.map((version, index) => (
            <div
              key={version.id}
              className={`p-4 rounded-lg border ${
                version.status === 'ACTIVE'
                  ? 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800'
                  : version.status === 'OBSOLETE'
                  ? 'bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700 opacity-75'
                  : 'bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-700'
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="flex items-center gap-2">
                      {getStatusIcon(version.status || 'UNKNOWN')}
                      <span className="font-semibold text-gray-900 dark:text-white">
                        Version {version.version}
                      </span>
                    </div>
                    {getStatusBadge(version.status || 'UNKNOWN')}
                    {version.changeRequest && (
                      <Badge className="bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400">
                        <RefreshCw className="h-3 w-3 mr-1" />
                        Change Request
                      </Badge>
                    )}
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
                        <Clock className="h-4 w-4" />
                        <span>Created: {new Date(version.createdAt).toLocaleDateString()}</span>
                      </div>
                      {version.createdBy && (
                        <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
                          <User className="h-4 w-4" />
                          <span>
                            By: {version.createdBy.firstName} {version.createdBy.lastName}
                          </span>
                        </div>
                      )}
                    </div>
                    
                    {version.changeRequest && (
                      <div className="space-y-2">
                        <div className="text-sm">
                          <span className="font-medium text-gray-700 dark:text-gray-300">
                            Change Request Details:
                          </span>
                        </div>
                        {version.changeRequest.clauseNumber && (
                          <div className="text-xs text-gray-600 dark:text-gray-400">
                            Clause: {version.changeRequest.clauseNumber}
                          </div>
                        )}
                        {version.changeRequest.requestedBy && (
                          <div className="text-xs text-gray-600 dark:text-gray-400">
                            Requested by: {version.changeRequest.requestedBy.firstName} {version.changeRequest.requestedBy.lastName}
                          </div>
                        )}
                        {version.changeRequest.proposedChange && (
                          <div className="text-xs text-gray-600 dark:text-gray-400 line-clamp-2">
                            Change: {version.changeRequest.proposedChange}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
                
                <div className="flex items-center gap-2 ml-4">
                  {version.status === 'ACTIVE' && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleViewVersion(version)}
                      className="text-green-600 border-green-300 hover:bg-green-50"
                    >
                      <Eye className="h-4 w-4 mr-1" />
                      View
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => handleViewVersion(version)}
                  >
                    <Download className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
} 
"use client";

import { useState, useEffect } from 'react';
import { useAuth } from '@/context/auth-context';
import { permissionAwareAuditProgramService } from '@/api/auditProgramService';
import { toast } from 'react-hot-toast';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Plus, Loader2 } from 'lucide-react';

// Define the AuditProgram type
interface AuditProgram {
  id: string;
  title: string;
  objectives: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export default function AuditProgramsPage() {
  const { user, accessToken } = useAuth();
  const [auditPrograms, setAuditPrograms] = useState<AuditProgram[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);

  // Load audit programs on mount
  useEffect(() => {
    if (accessToken) {
      loadAuditPrograms();
    }
  }, [accessToken]);

  const loadAuditPrograms = async () => {
    try {
      setLoading(true);
      const response = await permissionAwareAuditProgramService.getAuditPrograms();
      setAuditPrograms(response.data || []);
    } catch (error) {
      console.error('Failed to load audit programs:', error);
      toast.error('Failed to load audit programs');
    } finally {
      setLoading(false);
    }
  };

  // Example: Create audit program with permission check
  const handleCreateAuditProgram = async () => {
    try {
      setCreating(true);
      
      // This will automatically check permission before executing
      const result = await permissionAwareAuditProgramService.createAuditProgram(
        {
          title: 'New Audit Program',
          objectives: 'Sample objectives'
        }
      );

      if (result.success) {
        toast.success('Audit program created successfully!');
        loadAuditPrograms(); // Refresh the list
      } else {
        // Permission denied or other error
        toast.error(result.error || 'Failed to create audit program');
      }
    } catch (error) {
      console.error('Error creating audit program:', error);
      toast.error('Failed to create audit program');
    } finally {
      setCreating(false);
    }
  };

  // Example: Delete audit program with permission check
  const handleDeleteAuditProgram = async (programId: string) => {
    try {
      const result = await permissionAwareAuditProgramService.deleteAuditProgram(programId);
      
      if (result.success) {
        toast.success('Audit program deleted successfully!');
        loadAuditPrograms(); // Refresh the list
      } else {
        // Permission denied or other error
        toast.error(result.error || 'Failed to delete audit program');
      }
    } catch (error) {
      console.error('Error deleting audit program:', error);
      toast.error('Failed to delete audit program');
    }
  };

  // Example: Commit audit program with permission check
  const handleCommitAuditProgram = async (programId: string) => {
    try {
      const result = await permissionAwareAuditProgramService.commitAuditProgram(programId);
      
      if (result.success) {
        toast.success('Audit program committed successfully!');
        loadAuditPrograms(); // Refresh the list
      } else {
        // Permission denied or other error
        toast.error(result.error || 'Failed to commit audit program');
      }
    } catch (error) {
      console.error('Error committing audit program:', error);
      toast.error('Failed to commit audit program');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
        <span className="ml-2">Loading audit programs...</span>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Audit Programs</h1>
        
        {/* Create button - no conditional rendering based on permissions */}
        <Button 
          onClick={handleCreateAuditProgram}
          disabled={creating}
          className="flex items-center gap-2"
        >
          {creating ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Plus className="h-4 w-4" />
          )}
          {creating ? 'Creating...' : 'Create Program'}
        </Button>
      </div>

      {/* Audit Programs List */}
      <div className="grid gap-4">
        {auditPrograms.length === 0 ? (
          <Card>
            <CardContent className="flex items-center justify-center py-8">
              <p className="text-gray-500">No audit programs found</p>
            </CardContent>
          </Card>
        ) : (
          auditPrograms.map((program: any) => (
            <Card key={program.id}>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>{program.title}</span>
                  <div className="flex items-center gap-2">
                    {/* Action buttons - no conditional rendering */}
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleCommitAuditProgram(program.id)}
                    >
                      Commit
                    </Button>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => handleDeleteAuditProgram(program.id)}
                    >
                      Delete
                    </Button>
                  </div>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-gray-600">{program.objectives}</p>
                <div className="mt-2">
                  <span className={`inline-block px-2 py-1 text-xs rounded-full ${
                    program.status === 'DRAFT' ? 'bg-gray-100 text-gray-800' :
                    program.status === 'UNDER_REVIEW' ? 'bg-yellow-100 text-yellow-800' :
                    program.status === 'APPROVED' ? 'bg-green-100 text-green-800' :
                    'bg-red-100 text-red-800'
                  }`}>
                    {program.status}
                  </span>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
} 
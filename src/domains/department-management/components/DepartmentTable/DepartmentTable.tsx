import { useState } from 'react';
import { Department } from '../../types/department.types';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from '@/components/ui/dropdown-menu';
import { 
  Building, 
  Edit, 
  Trash2, 
  MoreHorizontal, 
  Crown, 
  Users,
  Loader2
} from 'lucide-react';

interface DepartmentTableProps {
  departments: Department[] | any; // Allow any type to handle API response objects
  loading?: boolean;
  onEditDepartment?: (department: Department) => void;
  onDeleteDepartment?: (departmentId: string) => void;
  onManageUsers?: (departmentId: string) => void;
}

export function DepartmentTable({ 
  departments, 
  loading = false,
  onEditDepartment,
  onDeleteDepartment,
  onManageUsers
}: DepartmentTableProps) {
  const [deletingDepartments, setDeletingDepartments] = useState<Set<string>>(new Set());

  const handleDeleteDepartment = async (departmentId: string) => {
    if (!onDeleteDepartment) return;
    
    setDeletingDepartments(prev => new Set(prev).add(departmentId));
    try {
      await onDeleteDepartment(departmentId);
    } finally {
      setDeletingDepartments(prev => {
        const newSet = new Set(prev);
        newSet.delete(departmentId);
        return newSet;
      });
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin text-blue-600 mx-auto mb-2" />
          <p className="text-gray-600">Loading departments...</p>
        </div>
      </div>
    );
  }

  // Ensure departments is an array
  const departmentsArray = Array.isArray(departments) ? departments : [];
  
  if (departmentsArray.length === 0) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <Building className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No departments yet</h3>
          <p className="text-gray-600">Create your first department to get started.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg border shadow-sm">
      <Table>
        <TableHeader>
          <TableRow className="bg-gray-50">
            <TableHead className="font-semibold text-gray-900">Department</TableHead>
            <TableHead className="font-semibold text-gray-900">Code</TableHead>
            <TableHead className="font-semibold text-gray-900">Head of Department</TableHead>
            <TableHead className="font-semibold text-gray-900">Users</TableHead>
            <TableHead className="font-semibold text-gray-900">Created</TableHead>
            <TableHead className="font-semibold text-gray-900 text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {departmentsArray.map((department) => (
            <TableRow key={department.id} className="hover:bg-gray-50">
              {/* Department Info */}
              <TableCell>
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                    <Building className="h-5 w-5 text-blue-600" />
                  </div>
                  <div>
                    <div className="font-medium text-gray-900">{department.name}</div>
                    {department.description && (
                      <div className="text-sm text-gray-500 truncate max-w-xs">
                        {department.description}
                      </div>
                    )}
                  </div>
                </div>
              </TableCell>

              {/* Department Code */}
              <TableCell>
                {department.code ? (
                  <Badge variant="outline" className="font-mono text-xs">
                    {department.code}
                  </Badge>
                ) : (
                  <span className="text-gray-400 text-sm">—</span>
                )}
              </TableCell>

              {/* Head of Department */}
              <TableCell>
                {department.hod ? (
                  <div className="flex items-center space-x-2">
                    <div className="w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center">
                      <span className="text-xs font-semibold text-purple-600">
                        {department.hod.firstName?.charAt(0) || 'H'}{department.hod.lastName?.charAt(0) || 'D'}
                      </span>
                    </div>
                    <div>
                      <div className="text-sm font-medium text-gray-900">
                        {department.hod.firstName} {department.hod.lastName}
                      </div>
                      <div className="text-xs text-gray-500">{department.hod.email}</div>
                    </div>
                    <Badge variant="destructive" className="text-xs">
                      <Crown className="h-3 w-3 mr-1" />
                      HOD
                    </Badge>
                  </div>
                ) : (
                  <div className="flex items-center space-x-2">
                    <div className="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center">
                      <Users className="h-4 w-4 text-gray-400" />
                    </div>
                    <span className="text-sm text-gray-500">No HOD assigned</span>
                  </div>
                )}
              </TableCell>

              {/* User Count */}
              <TableCell>
                <div className="flex items-center space-x-2">
                  <Users className="h-4 w-4 text-gray-400" />
                  <span className="text-sm font-medium text-gray-900">
                    {department.userCount || 0} users
                  </span>
                </div>
              </TableCell>

              {/* Created Date */}
              <TableCell>
                <div className="text-sm text-gray-500">
                  {new Date(department.createdAt).toLocaleDateString()}
                </div>
              </TableCell>

              {/* Actions */}
              <TableCell className="text-right">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-48">
                    {onEditDepartment && (
                      <DropdownMenuItem onClick={() => onEditDepartment(department)}>
                        <Edit className="h-4 w-4 mr-2" />
                        Edit Department
                      </DropdownMenuItem>
                    )}
                    {onManageUsers && (
                      <DropdownMenuItem onClick={() => onManageUsers(department.id)}>
                        <Users className="h-4 w-4 mr-2" />
                        Manage Users
                      </DropdownMenuItem>
                    )}
                    {onDeleteDepartment && (
                      <DropdownMenuItem 
                        onClick={() => handleDeleteDepartment(department.id)}
                        disabled={deletingDepartments.has(department.id)}
                        className="text-red-600 focus:text-red-600"
                      >
                        {deletingDepartments.has(department.id) ? (
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        ) : (
                          <Trash2 className="h-4 w-4 mr-2" />
                        )}
                        {deletingDepartments.has(department.id) ? 'Deleting...' : 'Delete Department'}
                      </DropdownMenuItem>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
} 
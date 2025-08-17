# On-Demand Permission Checking Example

## 🎯 **Overview**

This example demonstrates the new on-demand permission checking approach that combines the best of both worlds:
- **Conditional rendering** (UI shows only what user can do)
- **On-demand permission checks** (no complex permission context)
- **Caching** (permissions are cached after first check)

## 🚀 **How It Works**

### **1. PermissionGate Component**

```typescript
import { PermissionGate } from '@/components/PermissionGate';

// Show button only if user has permission
<PermissionGate permission="auditProgram:create">
  <Button onClick={handleCreate}>Create Program</Button>
</PermissionGate>

// With custom loading state
<PermissionGate 
  permission="auditProgram:create"
  loadingFallback={<Button disabled>Loading...</Button>}
>
  <Button onClick={handleCreate}>Create Program</Button>
</PermissionGate>

// With custom fallback
<PermissionGate 
  permission="auditProgram:create"
  fallback={<p>You don't have permission to create programs</p>}
>
  <Button onClick={handleCreate}>Create Program</Button>
</PermissionGate>
```

### **2. usePermissionCheck Hook**

```typescript
import { usePermissionCheck } from '@/hooks/usePermissionCheck';

function MyComponent() {
  const { hasPermission, hasAnyPermission, hasAllPermissions, clearCache } = usePermissionCheck();

  const handleAction = async () => {
    // Check permission on-demand
    const canCreate = await hasPermission('auditProgram:create');
    
    if (canCreate) {
      // Proceed with action
      await createAuditProgram();
    } else {
      toast.error('Permission denied');
    }
  };

  const handleMultiplePermissions = async () => {
    // Check if user has any of these permissions
    const canManage = await hasAnyPermission([
      'auditProgram:create',
      'auditProgram:update',
      'auditProgram:delete'
    ]);

    if (canManage) {
      // User can manage audit programs
    }
  };

  const handleAllPermissions = async () => {
    // Check if user has all these permissions
    const canFullyManage = await hasAllPermissions([
      'auditProgram:create',
      'auditProgram:update',
      'auditProgram:delete',
      'auditProgram:approve'
    ]);

    if (canFullyManage) {
      // User has full management permissions
    }
  };
}
```

### **3. usePermissionGate Hook**

```typescript
import { usePermissionGate } from '@/components/PermissionGate';

function MyComponent() {
  const { hasAccess, isLoading, checkPermission } = usePermissionGate('auditProgram:create');

  if (isLoading) {
    return <div>Checking permissions...</div>;
  }

  if (!hasAccess) {
    return <div>You don't have permission to create audit programs</div>;
  }

  return (
    <Button onClick={handleCreate}>
      Create Program
    </Button>
  );
}
```

## 📋 **Complete Example: Audit Programs Page**

```typescript
"use client";

import { useState, useEffect } from "react";
import { PermissionGate } from "@/components/PermissionGate";
import { permissionAwareAuditProgramService } from "@/api/auditProgramService";
import { Button } from "@/components/ui/button";
import { Plus, Edit, Eye } from "lucide-react";

export default function AuditProgramsPage() {
  const [programs, setPrograms] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadPrograms();
  }, []);

  const loadPrograms = async () => {
    try {
      const response = await permissionAwareAuditProgramService.getAuditPrograms();
      setPrograms(response.data || []);
    } catch (error) {
      console.error('Failed to load programs:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (programId: string) => {
    const result = await permissionAwareAuditProgramService.deleteAuditProgram(programId);
    
    if (result.success) {
      toast.success('Program deleted successfully!');
      loadPrograms(); // Refresh list
    } else {
      toast.error(result.error || 'Failed to delete program');
    }
  };

  if (loading) {
    return <div>Loading programs...</div>;
  }

  return (
    <div className="container mx-auto p-6">
      {/* Header with conditional Create button */}
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Audit Programs</h1>
        
        <PermissionGate permission="auditProgram:create">
          <Link href="/audit-programs/create">
            <Button className="flex items-center gap-2">
              <Plus className="h-4 w-4" />
              Create Program
            </Button>
          </Link>
        </PermissionGate>
      </div>

      {/* Programs List */}
      <div className="grid gap-4">
        {programs.map((program) => (
          <div key={program.id} className="border rounded-lg p-4">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-semibold">{program.title}</h3>
              
              <div className="flex gap-2">
                {/* View button - always visible */}
                <Link href={`/audit-programs/${program.id}`}>
                  <Button variant="outline" size="sm">
                    <Eye className="h-4 w-4" />
                  </Button>
                </Link>

                {/* Edit button - only for DRAFT programs with permission */}
                {program.status === 'DRAFT' && (
                  <PermissionGate permission="auditProgram:update">
                    <Link href={`/audit-programs/${program.id}/edit`}>
                      <Button variant="outline" size="sm">
                        <Edit className="h-4 w-4" />
                      </Button>
                    </Link>
                  </PermissionGate>
                )}

                {/* Delete button - only with permission */}
                <PermissionGate permission="auditProgram:delete">
                  <Button 
                    variant="destructive" 
                    size="sm"
                    onClick={() => handleDelete(program.id)}
                  >
                    Delete
                  </Button>
                </PermissionGate>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Empty state with conditional Create button */}
      {programs.length === 0 && (
        <div className="text-center py-12">
          <h3 className="text-lg font-medium mb-2">No audit programs found</h3>
          <p className="text-gray-600 mb-4">Get started by creating your first audit program.</p>
          
          <PermissionGate permission="auditProgram:create">
            <Link href="/audit-programs/create">
              <Button className="flex items-center gap-2">
                <Plus className="h-4 w-4" />
                Create First Program
              </Button>
            </Link>
          </PermissionGate>
        </div>
      )}
    </div>
  );
}
```

## 🎯 **Key Benefits**

### **1. Conditional Rendering**
- UI shows only what the user can do
- No confusing buttons that lead to permission errors
- Better user experience

### **2. On-Demand Permission Checks**
- Permissions checked only when needed
- No upfront permission loading
- Faster page loads

### **3. Caching**
- Permissions cached after first check
- Subsequent checks are instant
- Reduces API calls

### **4. No Complex Context**
- No permission context hydration issues
- No race conditions
- No stale permission data

### **5. Real-time Validation**
- Backend still validates all permissions
- No frontend permission bypass
- Secure and reliable

## 🔧 **Usage Patterns**

### **Pattern 1: Conditional Rendering**
```typescript
<PermissionGate permission="auditProgram:create">
  <Button>Create Program</Button>
</PermissionGate>
```

### **Pattern 2: On-Demand Action Validation**
```typescript
const handleAction = async () => {
  const canDo = await hasPermission('auditProgram:create');
  if (canDo) {
    // Proceed with action
  } else {
    toast.error('Permission denied');
  }
};
```

### **Pattern 3: Multiple Permission Check**
```typescript
const canManage = await hasAnyPermission([
  'auditProgram:create',
  'auditProgram:update',
  'auditProgram:delete'
]);
```

### **Pattern 4: Custom Loading States**
```typescript
<PermissionGate 
  permission="auditProgram:create"
  loadingFallback={<Button disabled>Checking...</Button>}
  fallback={<p>No permission</p>}
>
  <Button>Create Program</Button>
</PermissionGate>
```

## 🚨 **Important Notes**

1. **Backend Security**: Backend permission middleware is still required
2. **Caching**: Permissions are cached, clear cache when user roles change
3. **Error Handling**: Always handle permission errors gracefully
4. **Loading States**: Show appropriate loading states during permission checks

This approach gives you the best of both worlds: conditional rendering for better UX and on-demand permission checking for better performance! 
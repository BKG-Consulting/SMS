# Click-Based Permission Checking Example

## 🎯 **Overview**

This example demonstrates the **click-based permission checking approach** where:
- **UI always renders** (including all buttons)
- **Permission checks happen only when user clicks** an action
- **Immediate feedback** with "Permission denied" message
- **No complex permission context** needed

## 🚀 **How It Works**

### **1. usePermissionAction Hook**

```typescript
import { usePermissionAction } from '@/hooks/usePermissionAction';

function MyComponent() {
  const { executeWithPermission, createPermissionHandler, checkPermissionOnly } = usePermissionAction();

  // Method 1: Execute action with permission check
  const handleCreate = async () => {
    const result = await executeWithPermission(
      'auditProgram:create',
      async () => {
        // Your action here
        return await createAuditProgram(data);
      },
      {
        successMessage: "Program created successfully!",
        permissionDeniedMessage: "You don't have permission to create programs."
      }
    );

    if (result.success) {
      // Handle success
      router.push('/programs');
    }
  };

  // Method 2: Create permission-checked click handler
  const handleDelete = createPermissionHandler(
    'auditProgram:delete',
    async () => {
      await deleteAuditProgram(id);
    },
    {
      successMessage: "Program deleted successfully!",
      permissionDeniedMessage: "You don't have permission to delete programs."
    }
  );

  // Method 3: Check permission only (for navigation)
  const handleNavigate = async () => {
    const hasPermission = await checkPermissionOnly('auditProgram:create');
    if (hasPermission) {
      router.push('/create-program');
    }
  };
}
```

### **2. Always Render UI - Check on Click**

```typescript
"use client";

import { usePermissionAction } from '@/hooks/usePermissionAction';
import { Button } from '@/components/ui/button';
import { Plus, Edit, Trash2 } from 'lucide-react';

export default function AuditProgramsPage() {
  const { executeWithPermission, createPermissionHandler } = usePermissionAction();

  // Always render the Create button - permission checked on click
  const handleCreateClick = async () => {
    const result = await executeWithPermission(
      'auditProgram:create',
      async () => {
        // Navigate to create page
        router.push('/audit-programs/create');
      },
      {
        permissionDeniedMessage: "You don't have permission to create audit programs."
      }
    );
  };

  // Always render the Delete button - permission checked on click
  const handleDelete = createPermissionHandler(
    'auditProgram:delete',
    async () => {
      await deleteProgram(programId);
      // Refresh list
      loadPrograms();
    },
    {
      successMessage: "Program deleted successfully!",
      permissionDeniedMessage: "You don't have permission to delete this program."
    }
  );

  return (
    <div className="container mx-auto p-6">
      {/* Header - Create button always visible */}
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Audit Programs</h1>
        
        {/* Button always renders - permission checked on click */}
        <Button onClick={handleCreateClick} className="flex items-center gap-2">
          <Plus className="h-4 w-4" />
          Create Program
        </Button>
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
                    View
                  </Button>
                </Link>

                {/* Edit button - always visible for DRAFT programs */}
                {program.status === 'DRAFT' && (
                  <Link href={`/audit-programs/${program.id}/edit`}>
                    <Button variant="outline" size="sm">
                      <Edit className="h-4 w-4" />
                    </Button>
                  </Link>
                )}

                {/* Delete button - always visible, permission checked on click */}
                <Button 
                  variant="destructive" 
                  size="sm"
                  onClick={() => handleDelete(program.id)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
```

### **3. Create Page - Permission Check on Submit**

```typescript
"use client";

import { usePermissionAction } from '@/hooks/usePermissionAction';

export default function CreateAuditProgramPage() {
  const { executeWithPermission } = usePermissionAction();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    title: "",
    objectives: ""
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Form validation
    if (!formData.title.trim()) {
      toast.error("Program title is required");
      return;
    }

    try {
      setLoading(true);
      
      // Permission check happens here when user submits
      const result = await executeWithPermission(
        'auditProgram:create',
        async () => {
          // The actual API call
          return await createAuditProgram(formData);
        },
        {
          successMessage: "Audit program created successfully!",
          permissionDeniedMessage: "You don't have permission to create audit programs."
        }
      );

      if (result.success && result.data) {
        // Navigate to next step
        router.push(`/audit-programs/${result.data.id}/add-audit`);
      }
    } catch (error) {
      console.error('Error:', error);
      toast.error("Failed to create audit program");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white p-6">
      <div className="max-w-3xl mx-auto">
        <h1 className="text-2xl font-bold mb-6">Create Audit Program</h1>
        
        {/* Form always renders - permission checked on submit */}
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="title">Program Title *</Label>
            <Input
              id="title"
              value={formData.title}
              onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="objectives">Objectives *</Label>
            <Textarea
              id="objectives"
              value={formData.objectives}
              onChange={(e) => setFormData(prev => ({ ...prev, objectives: e.target.value }))}
              required
            />
          </div>

          <div className="flex gap-3">
            {/* Submit button always renders - permission checked on click */}
            <Button type="submit" disabled={loading}>
              {loading ? "Creating..." : "Create Program"}
            </Button>
            <Link href="/audit-programs">
              <Button type="button" variant="outline">Cancel</Button>
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
```

## 🎯 **Key Benefits**

### **1. Simple UI Rendering**
- No complex conditional rendering logic
- All buttons always visible
- Cleaner component code

### **2. On-Demand Permission Checks**
- Permissions checked only when needed
- No upfront permission loading
- Faster page loads

### **3. Immediate User Feedback**
- Clear "Permission denied" messages
- No confusing 403 errors
- Better user experience

### **4. No Complex Context**
- No permission context hydration issues
- No race conditions
- No stale permission data

### **5. Backend Security**
- Backend still validates all permissions
- No frontend permission bypass
- Secure and reliable

## 🔧 **Usage Patterns**

### **Pattern 1: Button Click Permission Check**
```typescript
const handleAction = async () => {
  const result = await executeWithPermission(
    'auditProgram:create',
    async () => {
      // Your action here
      return await someAction();
    },
    {
      successMessage: "Action completed successfully!",
      permissionDeniedMessage: "You don't have permission for this action."
    }
  );
};
```

### **Pattern 2: Form Submit Permission Check**
```typescript
const handleSubmit = async (e) => {
  e.preventDefault();
  
  const result = await executeWithPermission(
    'auditProgram:create',
    async () => {
      return await createAuditProgram(formData);
    },
    {
      successMessage: "Program created successfully!",
      permissionDeniedMessage: "You don't have permission to create programs."
    }
  );
};
```

### **Pattern 3: Navigation Permission Check**
```typescript
const handleNavigate = async () => {
  const hasPermission = await checkPermissionOnly('auditProgram:create');
  if (hasPermission) {
    router.push('/create-program');
  }
};
```

### **Pattern 4: Reusable Permission Handler**
```typescript
const handleDelete = createPermissionHandler(
  'auditProgram:delete',
  async () => {
    await deleteProgram(id);
  },
  {
    successMessage: "Deleted successfully!",
    permissionDeniedMessage: "You don't have permission to delete."
  }
);

// Use in JSX
<Button onClick={() => handleDelete(programId)}>Delete</Button>
```

## 🚨 **Important Notes**

1. **UI Always Renders**: All buttons and forms are always visible
2. **Permission Check on Action**: Permissions checked only when user clicks/submits
3. **Immediate Feedback**: Clear error messages for permission denials
4. **Backend Security**: Backend still validates all permissions
5. **No Complex Context**: No permission context needed

## 📋 **Migration from Permission Context**

### **Before (Complex Permission Context)**
```typescript
const { hasPermission, loading, hydrated } = usePermissions();

if (loading || !hydrated) return <div>Loading...</div>;

{hasPermission('auditProgram:create') && (
  <Button>Create Program</Button>
)}
```

### **After (Click-Based Permission Check)**
```typescript
const { executeWithPermission } = usePermissionAction();

// Button always renders
<Button onClick={handleCreate}>Create Program</Button>

const handleCreate = async () => {
  await executeWithPermission(
    'auditProgram:create',
    async () => { /* action */ },
    { permissionDeniedMessage: "Permission denied" }
  );
};
```

This approach is much simpler, more performant, and provides better user experience with immediate feedback! 
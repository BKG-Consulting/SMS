# Permission System Migration Guide

## 🎯 **Overview**

This guide shows how to migrate from the complex permission context to a simple, backend-first permission system.

## 🔄 **Before vs After**

### **Before: Complex Permission Context**

```typescript
// Complex permission context with hydration issues
const { hasPermission, loading, hydrated } = usePermissions();

// Conditional rendering based on permissions
{hasPermission('auditProgram:create') && (
  <Button onClick={handleCreate}>Create Program</Button>
)}

// Action handler
const handleCreate = async () => {
  try {
    await createAuditProgram(data);
    toast.success('Created successfully!');
  } catch (error) {
    toast.error('Failed to create');
  }
};
```

### **After: Simple Backend-First Approach**

```typescript
// No complex permission context needed
// No conditional rendering based on permissions

// Action handler with built-in permission check
const handleCreate = async () => {
  const result = await auditProgramService.createAuditProgram(data, token);
  
  if (result.success) {
    toast.success('Created successfully!');
  } else {
    // Permission denied or other error
    toast.error(result.error || 'Failed to create');
  }
};
```

## 🚀 **Migration Steps**

### **Step 1: Remove Permission Context Dependencies**

```typescript
// Remove these imports
// import { usePermissions } from '@/context/permission-context';

// Keep only auth context
import { useAuth } from '@/context/auth-context';
```

### **Step 2: Remove Conditional Rendering**

```typescript
// Before: Conditional rendering
{hasPermission('auditProgram:create') && (
  <Button onClick={handleCreate}>Create Program</Button>
)}

// After: Always show the button
<Button onClick={handleCreate}>Create Program</Button>
```

### **Step 3: Update Action Handlers**

```typescript
// Before: Direct API call
const handleCreate = async () => {
  try {
    await createAuditProgram(data);
    toast.success('Created successfully!');
  } catch (error) {
    toast.error('Failed to create');
  }
};

// After: Permission-aware API call
const handleCreate = async () => {
  const result = await auditProgramService.createAuditProgram(data, token);
  
  if (result.success) {
    toast.success('Created successfully!');
    // Refresh data or navigate
  } else {
    toast.error(result.error || 'Failed to create');
  }
};
```

### **Step 4: Update Service Functions**

```typescript
// Before: Direct API call
export const createAuditProgram = async (data: any) => {
  const response = await fetch('/api/audit-programs', {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${token}` },
    body: JSON.stringify(data),
  });
  return response.json();
};

// After: Permission-aware API call
export const createAuditProgram = async (data: any, token: string) => {
  return executeWithPermission(
    'auditProgram:create',
    () => createAuditProgramAPI(data, token),
    token
  );
};
```

## 📋 **Complete Migration Example**

### **Component Migration**

```typescript
// Before: Complex permission context
"use client";

import { usePermissions } from '@/context/permission-context';
import { useAuth } from '@/context/auth-context';

export default function AuditProgramsPage() {
  const { hasPermission, loading, hydrated } = usePermissions();
  const { accessToken } = useAuth();
  
  // Wait for permissions to load
  if (loading || !hydrated) {
    return <div>Loading permissions...</div>;
  }
  
  return (
    <div>
      <h1>Audit Programs</h1>
      
      {/* Conditional rendering */}
      {hasPermission('auditProgram:create') && (
        <Button onClick={handleCreate}>Create Program</Button>
      )}
      
      {auditPrograms.map(program => (
        <div key={program.id}>
          <h3>{program.title}</h3>
          
          {/* More conditional rendering */}
          {hasPermission('auditProgram:update') && (
            <Button onClick={() => handleEdit(program.id)}>Edit</Button>
          )}
          
          {hasPermission('auditProgram:delete') && (
            <Button onClick={() => handleDelete(program.id)}>Delete</Button>
          )}
        </div>
      ))}
    </div>
  );
}

// After: Simple backend-first approach
"use client";

import { useAuth } from '@/context/auth-context';
import { auditProgramService } from '@/api/auditProgramService';

export default function AuditProgramsPage() {
  const { accessToken } = useAuth();
  
  return (
    <div>
      <h1>Audit Programs</h1>
      
      {/* No conditional rendering - always show buttons */}
      <Button onClick={handleCreate}>Create Program</Button>
      
      {auditPrograms.map(program => (
        <div key={program.id}>
          <h3>{program.title}</h3>
          
          {/* No conditional rendering - always show buttons */}
          <Button onClick={() => handleEdit(program.id)}>Edit</Button>
          <Button onClick={() => handleDelete(program.id)}>Delete</Button>
        </div>
      ))}
    </div>
  );
  
  // Permission checks happen in action handlers
  const handleCreate = async () => {
    const result = await auditProgramService.createAuditProgram(data, accessToken!);
    
    if (result.success) {
      toast.success('Created successfully!');
      loadAuditPrograms(); // Refresh data
    } else {
      toast.error(result.error || 'Failed to create');
    }
  };
}
```

## 🎯 **Benefits of Migration**

### **1. Eliminates Permission Context Issues**
- No more hydration problems
- No more race conditions
- No more stale permission data

### **2. Improves Performance**
- No upfront permission loading
- Faster page loads
- Reduced bundle size

### **3. Simplifies Code**
- No complex permission context
- No conditional rendering logic
- Cleaner component code

### **4. Better Security**
- Backend always validates permissions
- No frontend permission bypass
- Real-time permission checks

### **5. Better User Experience**
- Immediate page loads
- Clear error messages
- Consistent behavior

## 🔧 **Implementation Checklist**

- [ ] Remove `usePermissions` hook usage
- [ ] Remove conditional rendering based on permissions
- [ ] Update service functions to use `executeWithPermission`
- [ ] Update action handlers to handle permission errors
- [ ] Test all permission scenarios
- [ ] Remove permission context from providers
- [ ] Clean up unused permission utilities

## 🚨 **Important Notes**

1. **Backend permission middleware is still required** - this approach doesn't replace backend security
2. **Always handle permission errors gracefully** - show user-friendly error messages
3. **Test thoroughly** - ensure all permission scenarios work correctly
4. **Keep backend permission system** - it's already well-implemented and secure

This migration will eliminate your permission context instability while maintaining security and improving performance. 
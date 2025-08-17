# Permission-Aware Audit Program Service Usage Example

## 🎯 **Overview**

This example shows how to use the new `permissionAwareAuditProgramService` that automatically checks permissions before executing actions.

## 🚀 **Basic Usage**

### **Import the Service**

```typescript
import { permissionAwareAuditProgramService } from '@/api/auditProgramService';
```

### **Create Audit Program with Permission Check**

```typescript
const handleCreateAuditProgram = async () => {
  try {
    const result = await permissionAwareAuditProgramService.createAuditProgram({
      title: 'New Audit Program',
      objectives: 'Sample objectives'
    });

    if (result.success) {
      // Permission granted and action completed
      toast.success('Audit program created successfully!');
      console.log('Created program:', result.data);
    } else {
      // Permission denied or other error
      toast.error(result.error || 'Failed to create audit program');
    }
  } catch (error) {
    console.error('Error:', error);
    toast.error('An unexpected error occurred');
  }
};
```

### **Update Audit Program with Permission Check**

```typescript
const handleUpdateAuditProgram = async (programId: string) => {
  try {
    const result = await permissionAwareAuditProgramService.updateAuditProgram(
      programId,
      {
        title: 'Updated Title',
        objectives: 'Updated objectives'
      }
    );

    if (result.success) {
      toast.success('Audit program updated successfully!');
      console.log('Updated program:', result.data);
    } else {
      toast.error(result.error || 'Failed to update audit program');
    }
  } catch (error) {
    console.error('Error:', error);
    toast.error('An unexpected error occurred');
  }
};
```

### **Delete Audit Program with Permission Check**

```typescript
const handleDeleteAuditProgram = async (programId: string) => {
  try {
    const result = await permissionAwareAuditProgramService.deleteAuditProgram(programId);

    if (result.success) {
      toast.success('Audit program deleted successfully!');
      // Refresh your data or navigate away
    } else {
      toast.error(result.error || 'Failed to delete audit program');
    }
  } catch (error) {
    console.error('Error:', error);
    toast.error('An unexpected error occurred');
  }
};
```

### **Commit Audit Program with Permission Check**

```typescript
const handleCommitAuditProgram = async (programId: string) => {
  try {
    const result = await permissionAwareAuditProgramService.commitAuditProgram(programId);

    if (result.success) {
      toast.success('Audit program committed successfully!');
      console.log('Committed program:', result.data);
    } else {
      toast.error(result.error || 'Failed to commit audit program');
    }
  } catch (error) {
    console.error('Error:', error);
    toast.error('An unexpected error occurred');
  }
};
```

### **Approve/Reject Audit Program with Permission Check**

```typescript
const handleApproveAuditProgram = async (programId: string, comment: string) => {
  try {
    const result = await permissionAwareAuditProgramService.approveAuditProgram(
      programId,
      comment
    );

    if (result.success) {
      toast.success('Audit program approved successfully!');
      console.log('Approved program:', result.data);
    } else {
      toast.error(result.error || 'Failed to approve audit program');
    }
  } catch (error) {
    console.error('Error:', error);
    toast.error('An unexpected error occurred');
  }
};

const handleRejectAuditProgram = async (programId: string, comment: string) => {
  try {
    const result = await permissionAwareAuditProgramService.rejectAuditProgram(
      programId,
      comment
    );

    if (result.success) {
      toast.success('Audit program rejected successfully!');
      console.log('Rejected program:', result.data);
    } else {
      toast.error(result.error || 'Failed to reject audit program');
    }
  } catch (error) {
    console.error('Error:', error);
    toast.error('An unexpected error occurred');
  }
};
```

## 📋 **Read Operations (No Permission Check)**

Read operations don't need permission checks as they're handled by backend middleware:

```typescript
// Get all audit programs
const loadAuditPrograms = async () => {
  try {
    const response = await permissionAwareAuditProgramService.getAuditPrograms();
    setAuditPrograms(response.data || []);
  } catch (error) {
    console.error('Failed to load audit programs:', error);
    toast.error('Failed to load audit programs');
  }
};

// Get specific audit program
const loadAuditProgram = async (programId: string) => {
  try {
    const response = await permissionAwareAuditProgramService.getAuditProgramById(programId);
    setAuditProgram(response.auditProgram);
  } catch (error) {
    console.error('Failed to load audit program:', error);
    toast.error('Failed to load audit program');
  }
};
```

## 🎯 **Key Benefits**

1. **Automatic Permission Checking**: No need to manually check permissions
2. **Graceful Error Handling**: Clear error messages for permission denials
3. **Type Safety**: Full TypeScript support
4. **Consistent API**: Same interface as original service
5. **Backend Security**: All permission checks happen on the backend

## 🔧 **Error Handling**

The service returns a consistent result object:

```typescript
interface PermissionResult<T> {
  success: boolean;
  data?: T;
  error?: string;
}
```

- `success: true` - Permission granted and action completed
- `success: false` - Permission denied or other error
- `data` - The result data (when successful)
- `error` - Error message (when unsuccessful)

## 🚨 **Important Notes**

1. **No Conditional Rendering**: Don't hide buttons based on permissions - let the service handle it
2. **Always Check Result**: Always check `result.success` before proceeding
3. **Handle Errors Gracefully**: Show user-friendly error messages
4. **Backend Still Validates**: Backend permission middleware is still required for security

This approach eliminates permission context issues while maintaining security and providing a better user experience. 
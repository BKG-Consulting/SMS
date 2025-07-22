# Tenant-Scoped Role System Integration Guide

## Overview

This document explains how the tenant-scoped role system works, particularly how predefined roles with automatic permissions are integrated and scoped to individual tenants.

## How The System Works

### 1. **Tenant Scoping**

- **All roles are tenant-scoped**: Every role created belongs to a specific tenant
- **Automatic tenant detection**: The backend extracts `tenantId` from the authenticated user's JWT token
- **No cross-tenant access**: Users can only see and manage roles within their own tenant

### 2. **Predefined Role Templates**

#### **Available Predefined Roles**
```javascript
const PREDEFINED_ROLES = [
  'SYSTEM_ADMIN',    // Full tenant management
  'SUPER_ADMIN',     // Global system access
  'MR',              // Management Representative  
  'PRINCIPAL',       // Institution approval authority
  'AUDITOR',         // Audit execution
  'TEAM_LEADER',     // Team management
  'ADMIN',           // Institution management
  'HOD',             // Department management
  'REGISTRAR',       // Administrative oversight
  'STAFF',           // Basic access
  'TRAINER',         // Training management
  'TRAINEE'          // Limited access
];
```

#### **How Predefined Roles Work**
1. **User selects predefined role**: Frontend shows available template roles
2. **Role creation**: Backend creates role with `tenantId` from authenticated user
3. **Automatic permissions**: System automatically assigns permissions based on role matrix
4. **Tenant isolation**: Role and permissions are isolated to the specific tenant

### 3. **Permission Assignment Process**

```mermaid
graph TD
    A[User Creates Role] --> B{Is Predefined Role?}
    B -->|Yes| C[Create Role with tenantId]
    B -->|No| D[Create Custom Role]
    C --> E[Auto-assign permissions from matrix]
    D --> F[Manual permission assignment]
    E --> G[Role ready with permissions]
    F --> G
```

#### **Backend Permission Assignment**
```javascript
// When a predefined role is created:
const role = await roleService.createOrUpdateRole({
  name: 'MR',
  description: 'Management Representative',
  tenantId: req.user.tenantId  // Auto-extracted from JWT
});

// System automatically calls:
await rolePermissionService.assignPermissionsToRole(
  role.id, 
  'MR', 
  tenantId
);
```

## API Endpoints

### **Role Management**
- `GET /api/roles/tenant/roles` - Get roles for current user's tenant
- `POST /api/roles/roles` - Create role (auto-scoped to tenant)
- `PUT /api/roles/roles/:id` - Update role
- `DELETE /api/roles/roles/:id` - Delete role
- `GET /api/roles/available-roles` - Get predefined role templates

### **Permission Management**
- `GET /api/roles/role-permissions?tenantId=:id` - Get role-permissions for tenant
- `POST /api/roles/role-permissions` - Update role permission
- `POST /api/roles/:roleId/reset-permissions` - Reset role to default permissions

## Frontend Integration

### **Role Store Updates**
```typescript
// Now uses tenant-scoped endpoint
const fetchAllRoles = async () => {
  const response = await api.get('/roles/tenant/roles');
  const roles = response.data.roles || [];
  // Roles are automatically scoped to user's tenant
};
```

### **Role Creation Flow**
1. **User opens role form**: Can choose predefined template or custom role
2. **Template selection**: Shows available predefined roles with descriptions
3. **Automatic permissions**: System shows that permissions will be auto-assigned
4. **Role creation**: Backend creates role with tenant scope and permissions
5. **Immediate availability**: Role is available for assignment within the tenant

## Security & Isolation

### **Tenant Isolation**
- ✅ Roles are isolated per tenant
- ✅ Permissions are tenant-scoped
- ✅ Users can only see roles from their tenant
- ✅ No cross-tenant role access possible

### **Permission Inheritance**
```javascript
// Example: MR role automatically gets these permissions
MR: {
  permissions: {
    audit: ['create', 'read', 'update', 'delete', 'assign'],
    auditProgram: ['create', 'read', 'update', 'delete'],
    user: ['read', 'assign'],
    document: ['create', 'read', 'update', 'delete', 'publish'],
    // ... more permissions
  }
}
```

## Permission Matrix Example

### **SYSTEM_ADMIN Role**
```javascript
SYSTEM_ADMIN: {
  description: 'System administrator with full tenant management permissions',
  permissions: {
    user: ['create', 'read', 'update', 'delete', 'assign', 'approve'],
    role: ['create', 'read', 'update', 'delete', 'assign'],
    department: ['create', 'read', 'update', 'delete', 'assign'],
    audit: ['create', 'read', 'update', 'delete', 'approve', 'assign'],
    document: ['create', 'read', 'update', 'delete', 'approve', 'publish'],
    // ... full tenant permissions
  }
}
```

### **MR Role**
```javascript
MR: {
  description: 'Management Representative as Document Custodian',
  permissions: {
    audit: ['create', 'read', 'update', 'delete', 'assign', 'review'],
    auditProgram: ['create', 'read', 'update', 'delete', 'assign'],
    document: ['create', 'read', 'update', 'delete', 'publish', 'archive'],
    user: ['read', 'assign'],
    // ... MR-specific permissions
  }
}
```

## Benefits

### **For Administrators**
- **Quick Setup**: Predefined roles provide instant, properly configured roles
- **Consistent Permissions**: Standard roles have consistent permission sets
- **Tenant Safety**: No risk of cross-tenant access or data leakage

### **For Users**
- **Clear Role Definitions**: Each role has well-defined responsibilities
- **Automatic Permissions**: No need to manually configure complex permission sets
- **Institution-Specific**: All roles are scoped to their institution

### **For System**
- **Scalable**: Each tenant has isolated role management
- **Maintainable**: Centralized permission matrix for updates
- **Secure**: Multi-layer security with tenant isolation

## Usage Examples

### **Creating a Management Representative**
1. User clicks "Add Role"
2. Selects "Use Predefined Role Template"
3. Chooses "MR - Management Representative"
4. System auto-fills name and description
5. User submits form
6. Backend creates role with automatic permissions
7. Role is immediately available for assignment

### **Custom Role Creation**
1. User clicks "Add Role"
2. Leaves predefined template unchecked
3. Manually enters role name and description
4. System creates role without auto-permissions
5. Administrator manually assigns permissions via Permission Matrix

## Troubleshooting

### **Common Issues**
1. **Role not showing permissions**: Check if role name matches predefined matrix
2. **Cross-tenant access**: Verify JWT token has correct tenantId
3. **Permission conflicts**: Use reset permissions endpoint to restore defaults

### **Verification Steps**
1. Check role has correct tenantId
2. Verify permissions are assigned in database
3. Test user access with assigned role
4. Confirm tenant isolation works properly

## Next Steps

1. **Test the integration**: Create predefined roles and verify permissions
2. **Update documentation**: Keep role descriptions current
3. **Monitor usage**: Track which roles are most commonly used
4. **Extend templates**: Add new predefined roles as needed

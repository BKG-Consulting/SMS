# Audit Program Permission Matrix System

## 🎯 **Overview**

The Audit Program Permission Matrix System provides SYSTEM_ADMIN users with a visual interface to manage role-based permissions for audit program operations. This system allows granular control over who can perform specific actions within the audit program domain.

## 🏗️ **System Architecture**

### **Frontend Components**

#### 1. **AuditProgramPermissionMatrix Component**
- **Location**: `src/components/AuditProgramPermissionMatrix.tsx`
- **Purpose**: Main interface for permission management
- **Features**:
  - Visual permission matrix with checkboxes
  - Real-time change tracking
  - Search and filter functionality
  - Batch permission updates
  - Change validation and confirmation

#### 2. **Permission Matrix Page**
- **Location**: `src/app/(protected)/admin/audit-program-permissions/page.tsx`
- **Purpose**: Dedicated page for permission management
- **Access**: SYSTEM_ADMIN and SUPER_ADMIN only

### **Backend Components**

#### 1. **Role Permission Routes**
- **Location**: `dualdauth/src/routes/rolePermissionRoutes.js`
- **Endpoints**:
  - `GET /api/roles` - Fetch all roles
  - `GET /api/permissions` - Fetch all permissions
  - `GET /api/role-permissions` - Fetch role permission matrix
  - `PUT /api/role-permissions/batch` - Batch update permissions
  - `GET /api/permissions/module/:module` - Get module-specific permissions

#### 2. **Role Permission Controller**
- **Location**: `dualdauth/src/controllers/rolePermissionController.js`
- **Features**:
  - CRUD operations for role permissions
  - Batch update functionality
  - Tenant isolation
  - Permission validation

#### 3. **Permission Middleware**
- **Location**: `dualdauth/src/middleware/auditProgramPermissionMiddleware.js`
- **Purpose**: Enforce permissions on audit program operations

## 🔐 **Permission Structure**

### **Available Permissions**

| Permission | Action | Description |
|------------|--------|-------------|
| `auditProgram:create` | Create | Create new audit programs |
| `auditProgram:read` | Read | View audit programs and details |
| `auditProgram:update` | Update | Edit audit program details |
| `auditProgram:delete` | Delete | Delete audit programs |
| `auditProgram:submit` | Submit | Commit audit programs for approval |
| `auditProgram:approve` | Approve | Approve or reject audit programs |
| `auditProgram:review` | Review | Review audit program details |
| `auditProgram:publish` | Publish | Publish approved audit programs |
| `auditProgram:export` | Export | Export audit program data |
| `auditProgram:manage` | Manage | Override ownership restrictions |

### **Default Role Permissions**

#### **SYSTEM_ADMIN & SUPER_ADMIN**
```javascript
{
  permissions: [
    'create', 'read', 'update', 'delete', 'submit', 
    'approve', 'review', 'publish', 'export', 'manage'
  ]
}
```

#### **MR (Management Representative)**
```javascript
{
  permissions: [
    'create', 'read', 'update', 'delete', 'submit', 
    'review', 'publish'
  ]
}
```

#### **PRINCIPAL**
```javascript
{
  permissions: [
    'read', 'approve', 'review', 'publish'
  ]
}
```

#### **Other Roles**
```javascript
{
  AUDITOR: ['read'],
  TEAM_LEADER: ['read'],
  HOD: ['read'],
  ADMIN: ['read', 'update'],
  REGISTRAR: ['read', 'update'],
  STAFF: ['read'],
  TRAINER: ['read'],
  TRAINEE: ['read']
}
```

## 🚀 **Usage Guide**

### **Accessing the Permission Matrix**

1. **Navigate to**: `/admin/audit-program-permissions`
2. **Authentication**: Must be logged in as SYSTEM_ADMIN or SUPER_ADMIN
3. **Authorization**: Requires `role:read` and `role:update` permissions

### **Managing Permissions**

#### **1. View Current Permissions**
- The matrix displays all roles (columns) and permissions (rows)
- ✅ Green checkboxes indicate granted permissions
- ❌ Empty checkboxes indicate denied permissions
- 🟠 Orange ring indicates modified (unsaved) permissions

#### **2. Modify Permissions**
- **Click checkboxes** to toggle permissions
- **Search** for specific permissions using the search bar
- **Filter** by role using the role dropdown
- **Real-time tracking** of changes

#### **3. Save Changes**
- **Save Changes** button appears when modifications are made
- **Batch update** processes all changes at once
- **Validation** ensures only valid changes are applied
- **Confirmation** shows success/failure messages

#### **4. Reset Changes**
- **Reset** button reverts all unsaved changes
- **Original state** is restored
- **No data loss** - only unsaved changes are affected

### **Permission Matrix Interface**

```
┌─────────────────┬─────────┬─────────┬─────────┬─────────┐
│ Permission      │ MR      │ Principal│ Auditor │ Staff   │
├─────────────────┼─────────┼─────────┼─────────┼─────────┤
│ Create          │ ✅      │ ❌       │ ❌       │ ❌       │
│ Read            │ ✅      │ ✅       │ ✅       │ ✅       │
│ Update          │ ✅      │ ❌       │ ❌       │ ❌       │
│ Delete          │ ✅      │ ❌       │ ❌       │ ❌       │
│ Submit          │ ✅      │ ❌       │ ❌       │ ❌       │
│ Approve         │ ❌      │ ✅       │ ❌       │ ❌       │
│ Review          │ ✅      │ ✅       │ ❌       │ ❌       │
│ Publish         │ ✅      │ ✅       │ ❌       │ ❌       │
│ Export          │ ❌      │ ❌       │ ❌       │ ❌       │
│ Manage          │ ❌      │ ❌       │ ❌       │ ❌       │
└─────────────────┴─────────┴─────────┴─────────┴─────────┘
```

## 🔧 **Technical Implementation**

### **Database Schema**

#### **Permission Table**
```sql
CREATE TABLE "Permission" (
  "id" TEXT NOT NULL,
  "module" TEXT NOT NULL,
  "action" TEXT NOT NULL,
  "description" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Permission_pkey" PRIMARY KEY ("id")
);
```

#### **RolePermission Table**
```sql
CREATE TABLE "RolePermission" (
  "id" TEXT NOT NULL,
  "roleId" TEXT NOT NULL,
  "permissionId" TEXT NOT NULL,
  "allowed" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "RolePermission_pkey" PRIMARY KEY ("id")
);
```

### **API Endpoints**

#### **Get Roles**
```http
GET /api/roles
Authorization: Bearer <token>
```

#### **Get Permissions**
```http
GET /api/permissions?module=auditProgram
Authorization: Bearer <token>
```

#### **Get Role Permissions**
```http
GET /api/role-permissions
Authorization: Bearer <token>
```

#### **Batch Update Permissions**
```http
PUT /api/role-permissions/batch
Authorization: Bearer <token>
Content-Type: application/json

{
  "changes": [
    {
      "roleId": "role-id",
      "permissionId": "permission-id",
      "allowed": true
    }
  ]
}
```

### **Frontend State Management**

#### **Permission Matrix State**
```typescript
interface PermissionMatrixData {
  roles: Role[];
  permissions: AuditProgramPermission[];
  rolePermissions: RolePermission[];
}

interface RolePermission {
  id: string;
  roleId: string;
  permissionId: string;
  allowed: boolean;
}
```

#### **Change Tracking**
```typescript
const [originalMatrix, setOriginalMatrix] = useState<Record<string, boolean>>({});
const [hasChanges, setHasChanges] = useState(false);
```

## 🛡️ **Security Features**

### **Access Control**
- **Role-based access**: Only SYSTEM_ADMIN and SUPER_ADMIN can access
- **Permission validation**: All operations require appropriate permissions
- **Tenant isolation**: Users can only manage their own tenant's permissions

### **Data Validation**
- **Input validation**: All permission changes are validated
- **Role verification**: Ensures roles belong to the correct tenant
- **Permission verification**: Validates permission existence

### **Audit Logging**
- **Change tracking**: All permission modifications are logged
- **User attribution**: Changes are attributed to the modifying user
- **Timestamp recording**: All changes include timestamps

## 📊 **Monitoring and Analytics**

### **Permission Usage Tracking**
```javascript
// Log permission checks
logger.debug('[PERMISSION] Checking', { 
  userId, 
  module: 'auditProgram', 
  action: 'create' 
});
```

### **Change Analytics**
```javascript
// Track permission changes
logger.info('Role permission updated', {
  tenantId,
  roleId,
  permissionId,
  allowed,
  updatedBy
});
```

## 🔄 **Workflow Integration**

### **Permission Enforcement**
1. **Frontend**: UI elements are conditionally rendered based on permissions
2. **API**: All endpoints check permissions before processing requests
3. **Middleware**: Permission middleware validates access at the route level
4. **Service Layer**: Business logic validates permissions for complex operations

### **Real-time Updates**
- **Permission changes** are immediately reflected in the UI
- **User sessions** are updated to reflect new permissions
- **Cached data** is invalidated when permissions change

## 🚀 **Deployment Guide**

### **1. Database Setup**
```bash
# Run migrations
npx prisma migrate deploy

# Seed permissions
node scripts/seed_audit_program_permissions.js
```

### **2. Backend Configuration**
```javascript
// Add routes to main app
app.use('/api', require('./routes/rolePermissionRoutes'));
```

### **3. Frontend Integration**
```typescript
// Add to navigation
{
  path: '/admin/audit-program-permissions',
  component: AuditProgramPermissionsPage,
  requiresAuth: true,
  requiredRoles: ['SYSTEM_ADMIN', 'SUPER_ADMIN']
}
```

### **4. Testing**
```bash
# Run permission tests
node scripts/test_audit_program_permissions.js
```

## 📋 **Best Practices**

### **Permission Design**
- **Principle of least privilege**: Grant minimum necessary permissions
- **Role-based design**: Design permissions around roles, not individuals
- **Consistent naming**: Use consistent module:action naming convention

### **User Experience**
- **Clear feedback**: Provide clear success/error messages
- **Visual indicators**: Use colors and icons to indicate permission status
- **Bulk operations**: Support batch updates for efficiency

### **Security**
- **Regular audits**: Periodically review permission assignments
- **Change logging**: Log all permission modifications
- **Access reviews**: Regular reviews of who has access to what

## 🔮 **Future Enhancements**

### **Planned Features**
1. **Permission Templates**: Predefined permission sets for common roles
2. **Temporary Permissions**: Time-limited permission grants
3. **Permission Delegation**: Allow users to delegate permissions
4. **Advanced Analytics**: Permission usage analytics and reports
5. **Audit Reports**: Comprehensive permission audit reports

### **Integration Opportunities**
1. **SSO Integration**: Integrate with external identity providers
2. **API Management**: Expose permission APIs for external systems
3. **Workflow Integration**: Integrate with approval workflows
4. **Notification System**: Notify users of permission changes

---

**Implementation Status**: ✅ **Complete**
**Last Updated**: January 2025
**Version**: 1.0.0 
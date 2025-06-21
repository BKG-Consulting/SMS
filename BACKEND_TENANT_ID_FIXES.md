# Backend TenantId Extraction Fixes

## Problem Identified

The backend controllers were expecting `tenantId` to be sent in request bodies or URL parameters, but the frontend was not consistently providing it. This caused validation errors like:

```
ZodError: [
  {
    "code": "invalid_type",
    "expected": "string",
    "received": "undefined",
    "path": ["tenantId"],
    "message": "Required"
  }
]
```

## Root Cause

The JWT token already contains the `tenantId` in the payload:
```json
{
  "exp": 1750588042,
  "iat": 1750501642,
  "roleNames": ["SYSTEM_ADMIN"],
  "tenantId": "21c6e6dc-e3aa-4739-ac8d-6559a8bc4732",
  "userId": "bae0926c-8d7b-49e8-ac36-b0702c7b3cd0"
}
```

But the controllers were not extracting it from the authenticated user context.

## Solution Implemented

### 1. Role Controller Fix (`/controllers/roleController.js`)

#### **Before:**
```javascript
const roleSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1),
  description: z.string().optional(),
  tenantId: z.string(), // Required in request body
});

const role = await roleService.createOrUpdateRole(roleData);
```

#### **After:**
```javascript
const roleSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1),
  description: z.string().optional(),
  // tenantId removed from schema
});

const tenantId = req.user.tenantId; // Extract from authenticated user
const role = await roleService.createOrUpdateRole({
  ...roleData,
  tenantId
});
```

### 2. Department Controller Fix (`/controllers/departmentController.js`)

#### **Before:**
```javascript
const tenantId = req.params.id || req.body.tenantId; // From URL or body
```

#### **After:**
```javascript
const tenantId = req.user.tenantId; // Extract from authenticated user

if (!tenantId) {
  return res.status(400).json({ 
    message: 'Tenant ID not found in user context',
    error: 'Missing tenant context'
  });
}
```

### 3. Tenant Controller Fix (`/controllers/tenantController.js`)

#### **Before:**
```javascript
const { tenantId } = req.params; // From URL parameters
```

#### **After:**
```javascript
const tenantId = req.user.tenantId; // Extract from authenticated user

if (!tenantId) {
  return res.status(400).json({ 
    message: 'Tenant ID not found in user context',
    error: 'Missing tenant context'
  });
}
```

## Route Updates

### 1. Department Routes (`/routes/departmentRoutes.js`)

#### **Before:**
```javascript
router.post('/:id', authenticateToken, restrictTo(['SYSTEM_ADMIN']), createDepartment);
```

#### **After:**
```javascript
router.post('/', authenticateToken, restrictTo(['SYSTEM_ADMIN']), createDepartment);
```

### 2. Tenant Routes (`/routes/tenantRoutes.js`)

#### **Before:**
```javascript
router.post('/:tenantId/users', authenticateToken, restrictTo(['SYSTEM_ADMIN']), tenantController.registerUser);
```

#### **After:**
```javascript
router.post('/users', authenticateToken, restrictTo(['SYSTEM_ADMIN']), tenantController.registerUser);
```

## Frontend Updates

### Institution Store (`/store/institutionStore.ts`)

#### **Role Management:**
```typescript
// Remove tenantId from data since backend will extract it from authenticated user
const { tenantId: _, ...roleData } = data;
const response = await api.post('/roles/roles', roleData);
```

#### **Department Management:**
```typescript
// Remove tenantId from data since backend will extract it from authenticated user
const { tenantId: _, ...departmentData } = data;
const response = await api.post('/departments', departmentData);
```

#### **User Management:**
```typescript
// Remove tenantId from data since backend will extract it from authenticated user
const { tenantId: _, ...userData } = data;
const response = await api.post('/tenants/users', userData);
```

## Security Benefits

### 1. **Automatic Tenant Scoping**
- All operations automatically scoped to the authenticated user's tenant
- No possibility of cross-tenant data access
- Consistent security across all endpoints

### 2. **Simplified Frontend**
- Frontend doesn't need to manage tenantId
- Reduced chance of sending wrong tenantId
- Cleaner API calls

### 3. **Better Error Handling**
- Clear error messages when tenant context is missing
- Proper validation of authentication state

## API Endpoints Updated

### **Role Management:**
- `POST /roles/roles` - Create role (tenantId from auth)
- `PUT /roles/roles/:id` - Update role
- `DELETE /roles/roles/:id` - Delete role

### **Department Management:**
- `POST /departments` - Create department (tenantId from auth)
- `PUT /departments/:id` - Update department
- `DELETE /departments/:id` - Delete department

### **User Management:**
- `POST /tenants/users` - Create user (tenantId from auth)
- `PUT /users/:id` - Update user
- `DELETE /users/:id` - Delete user

## Testing

### **Test Cases:**
1. **Valid Request**: Should work with just name/description
2. **Missing Auth**: Should return 401
3. **Missing Tenant**: Should return 400 with clear error
4. **Cross-Tenant**: Should not be possible

### **Expected Payload:**
```json
{
  "name": "HOD AUDITOR",
  "description": "Department Heads That can conduct Audit"
}
```

### **Expected Response:**
```json
{
  "message": "Role created or updated successfully",
  "role": {
    "id": "role-id",
    "name": "HOD AUDITOR",
    "description": "Department Heads That can conduct Audit",
    "tenantId": "21c6e6dc-e3aa-4739-ac8d-6559a8bc4732"
  }
}
```

## Benefits Achieved

### 1. **Security**
- ✅ Automatic tenant scoping
- ✅ No cross-tenant access possible
- ✅ Consistent authentication validation

### 2. **Simplicity**
- ✅ Cleaner API calls
- ✅ No tenantId management in frontend
- ✅ Reduced error surface

### 3. **Reliability**
- ✅ Consistent behavior across endpoints
- ✅ Better error messages
- ✅ Proper validation

### 4. **Maintainability**
- ✅ Centralized tenant extraction
- ✅ Consistent patterns
- ✅ Easier to debug 
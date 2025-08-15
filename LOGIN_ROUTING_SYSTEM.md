# Login Routing System

## Overview

The application now uses a sophisticated login routing system that prioritizes the `loginDestination` field from user roles, with intelligent fallbacks to ensure users are always routed to the appropriate dashboard.

## How It Works

### 1. Primary Routing Logic

The routing system follows this priority order:

1. **Default Role with loginDestination** - Highest priority
2. **Default UserRole with loginDestination** - Second priority  
3. **Any UserRole with loginDestination** - Third priority
4. **Default Department Role with loginDestination** - Fourth priority
5. **Any Department Role with loginDestination** - Fifth priority
6. **Fallback to role-based routing** - Legacy logic as final fallback

### 2. Implementation

The routing logic is implemented in `src/utils/institutionUtils.ts` in the `getDashboardRoute` function:

```typescript
export const getDashboardRoute = (user: any): string => {
  // First, check if the user has a default role with loginDestination
  if (user?.defaultRole?.loginDestination) {
    return user.defaultRole.loginDestination;
  }

  // Check if any userRole has loginDestination (prioritize default ones)
  if (Array.isArray(user?.userRoles)) {
    const defaultUserRole = user.userRoles.find((ur: any) => ur.isDefault && ur.loginDestination);
    if (defaultUserRole?.loginDestination) {
      return defaultUserRole.loginDestination;
    }

    // Check any userRole with loginDestination
    const userRoleWithDestination = user.userRoles.find((ur: any) => ur.loginDestination);
    if (userRoleWithDestination?.loginDestination) {
      return userRoleWithDestination.loginDestination;
    }
  }

  // Check if any userDepartmentRole has loginDestination (prioritize default ones)
  if (Array.isArray(user?.userDepartmentRoles)) {
    const defaultDeptRole = user.userDepartmentRoles.find((udr: any) => udr.isDefault && udr.role?.loginDestination);
    if (defaultDeptRole?.role?.loginDestination) {
      return defaultDeptRole.role.loginDestination;
    }

    // Check any department role with loginDestination
    const deptRoleWithDestination = user.userDepartmentRoles.find((udr: any) => udr.role?.loginDestination);
    if (deptRoleWithDestination?.role?.loginDestination) {
      return deptRoleWithDestination.role.loginDestination;
    }
  }

  // Fallback to the existing role-based routing logic
  // ... existing fallback logic
};
```

## Backend Integration

### 1. Database Schema

The `Role` model includes a `loginDestination` field:

```prisma
model Role {
  id                  String   @id @default(uuid())
  name                String
  loginDestination    String   @default("/dashboard")
  // ... other fields
}
```

### 2. Authentication Service

The backend includes `loginDestination` in the user data during login:

```javascript
// In authService.js
const userRoles = user.userRoles.map(ur => ({
  id: ur.role.id,
  name: ur.role.name,
  loginDestination: ur.role.loginDestination, // ← Included here
  isDefault: ur.isDefault,
}));
```

### 3. Default Role Mapping

The system uses these default login destinations:

```javascript
const ROLE_LOGIN_DESTINATIONS = {
  'SUPER_ADMIN': '/admin',
  'SYSTEM_ADMIN': '/system_admin',
  'ADMIN': '/dashboard',
  'PRINCIPAL': '/system_admin',
  'HOD': '/system_admin',
  'HOD_AUDITOR': '/system_admin',
  'AUDITOR': '/auditors',
  'MR': '/mr',
  'STAFF': '/dashboard',
  'USER': '/dashboard'
};
```

## Usage Examples

### Example 1: User with Default Role loginDestination

```javascript
const user = {
  email: 'admin@example.com',
  defaultRole: {
    name: 'ADMIN',
    loginDestination: '/custom-admin-dashboard'
  }
};

// Result: '/custom-admin-dashboard'
const route = getDashboardRoute(user);
```

### Example 2: User with UserRole loginDestination

```javascript
const user = {
  email: 'auditor@example.com',
  userRoles: [
    {
      name: 'AUDITOR',
      isDefault: true,
      loginDestination: '/audit-dashboard'
    }
  ]
};

// Result: '/audit-dashboard'
const route = getDashboardRoute(user);
```

### Example 3: User without loginDestination (Fallback)

```javascript
const user = {
  email: 'mr@example.com',
  defaultRole: {
    name: 'MR'
  }
};

// Result: '/mr' (from fallback logic)
const route = getDashboardRoute(user);
```

## Testing

### 1. Test Function

Use the built-in test function to verify routing logic:

```javascript
import { testDashboardRouting } from '@/utils/institutionUtils';

// Run in browser console
testDashboardRouting();
```

### 2. Manual Testing

Test different user scenarios:

1. **Login with role that has loginDestination**
2. **Login with role that doesn't have loginDestination**
3. **Switch between different roles**
4. **Test with users having multiple roles**

## Migration Scripts

### 1. Check Current Status

```bash
cd dualdauth
node scripts/ensure-login-destinations.js check
```

### 2. Update All Roles

```bash
cd dualdauth
node scripts/ensure-login-destinations.js
```

### 3. Fix System Admin Roles

```bash
cd dualdauth
node scripts/fix-system-admin-login-destinations.js
```

## Benefits

1. **Flexible Routing**: Roles can have custom login destinations
2. **Backward Compatibility**: Falls back to existing logic if no loginDestination
3. **Consistent Experience**: Users are always routed to appropriate dashboards
4. **Easy Configuration**: Simple to set loginDestination for new roles
5. **Debugging**: Comprehensive logging for troubleshooting

## Troubleshooting

### Common Issues

1. **User not being routed correctly**
   - Check if role has `loginDestination` set
   - Verify user has the correct default role
   - Check browser console for routing logs

2. **Fallback to dashboard**
   - Ensure role exists in the fallback mapping
   - Check if user has any roles assigned

3. **Role switching not working**
   - Verify the role switching API updates the default role
   - Check if the new role has a `loginDestination`

### Debug Logs

The routing function includes comprehensive logging:

```javascript
console.log('getDashboardRoute: Using defaultRole loginDestination:', user.defaultRole.loginDestination);
console.log('getDashboardRoute: Final routing decision:', { role, route });
```

## Future Enhancements

1. **Dynamic Routing**: Allow runtime configuration of login destinations
2. **Conditional Routing**: Route based on user preferences or system state
3. **Multi-tenant Routing**: Different destinations for different tenants
4. **A/B Testing**: Route users to different dashboards for testing

## Related Files

- `src/utils/institutionUtils.ts` - Main routing logic
- `src/context/auth-context.js` - Authentication and routing integration
- `dualdauth/src/services/authService.js` - Backend user data preparation
- `dualdauth/scripts/ensure-login-destinations.js` - Migration scripts
- `dualdauth/prisma/schema.prisma` - Database schema 
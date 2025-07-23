-- Fix SYSTEM_ADMIN permissions
-- First, let's see what permissions exist
SELECT id, name, module, action FROM Permission;

-- Grant essential permissions to SYSTEM_ADMIN role
-- Replace 'SYSTEM_ADMIN_ROLE_ID' with: 38906a44-2632-4607-9e92-8661dba48b8f

-- Tenant permissions
INSERT INTO RolePermission (id, roleId, permissionId, createdAt, updatedAt)
SELECT 
  uuid_generate_v4() as id,
  '38906a44-2632-4607-9e92-8661dba48b8f' as roleId,
  p.id as permissionId,
  NOW() as createdAt,
  NOW() as updatedAt
FROM Permission p 
WHERE p.module = 'tenant' 
  AND p.action IN ('read', 'create', 'update', 'delete')
  AND NOT EXISTS (
    SELECT 1 FROM RolePermission rp 
    WHERE rp.roleId = '38906a44-2632-4607-9e92-8661dba48b8f' 
    AND rp.permissionId = p.id
  );

-- User permissions
INSERT INTO RolePermission (id, roleId, permissionId, createdAt, updatedAt)
SELECT 
  uuid_generate_v4() as id,
  '38906a44-2632-4607-9e92-8661dba48b8f' as roleId,
  p.id as permissionId,
  NOW() as createdAt,
  NOW() as updatedAt
FROM Permission p 
WHERE p.module = 'user' 
  AND p.action IN ('read', 'create', 'update', 'delete')
  AND NOT EXISTS (
    SELECT 1 FROM RolePermission rp 
    WHERE rp.roleId = '38906a44-2632-4607-9e92-8661dba48b8f' 
    AND rp.permissionId = p.id
  );

-- Role permissions
INSERT INTO RolePermission (id, roleId, permissionId, createdAt, updatedAt)
SELECT 
  uuid_generate_v4() as id,
  '38906a44-2632-4607-9e92-8661dba48b8f' as roleId,
  p.id as permissionId,
  NOW() as createdAt,
  NOW() as updatedAt
FROM Permission p 
WHERE p.module = 'role' 
  AND p.action IN ('read', 'create', 'update', 'delete')
  AND NOT EXISTS (
    SELECT 1 FROM RolePermission rp 
    WHERE rp.roleId = '38906a44-2632-4607-9e92-8661dba48b8f' 
    AND rp.permissionId = p.id
  );

-- Department permissions
INSERT INTO RolePermission (id, roleId, permissionId, createdAt, updatedAt)
SELECT 
  uuid_generate_v4() as id,
  '38906a44-2632-4607-9e92-8661dba48b8f' as roleId,
  p.id as permissionId,
  NOW() as createdAt,
  NOW() as updatedAt
FROM Permission p 
WHERE p.module = 'department' 
  AND p.action IN ('read', 'create', 'update', 'delete')
  AND NOT EXISTS (
    SELECT 1 FROM RolePermission rp 
    WHERE rp.roleId = '38906a44-2632-4607-9e92-8661dba48b8f' 
    AND rp.permissionId = p.id
  );

-- Verify the permissions were added
SELECT 
  r.name as role_name,
  p.module,
  p.action,
  p.name as permission_name
FROM RolePermission rp
JOIN Role r ON r.id = rp.roleId
JOIN Permission p ON p.id = rp.permissionId
WHERE rp.roleId = '38906a44-2632-4607-9e92-8661dba48b8f'
ORDER BY p.module, p.action;

const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function verifyMRRoleCreation() {
  try {
    console.log('🔍 Verifying MR Role Creation and Permissions...\n');
    
    // Get all tenants with MR roles
    const tenantsWithMRRoles = await prisma.tenant.findMany({
      include: {
        roles: {
          where: {
            name: 'MR'
          },
          include: {
            rolePermissions: {
              include: {
                permission: true
              }
            }
          }
        }
      }
    });

    console.log(`📊 Found ${tenantsWithMRRoles.length} tenant(s) with MR roles:\n`);

    for (const tenant of tenantsWithMRRoles) {
      if (tenant.roles.length > 0) {
        console.log(`🏢 Tenant: ${tenant.name} (ID: ${tenant.id})`);
        console.log(`   Domain: ${tenant.domain}`);
        
        for (const role of tenant.roles) {
          console.log(`   🎭 Role: ${role.name} (ID: ${role.id})`);
          console.log(`      - Description: ${role.description || 'No description'}`);
          console.log(`      - Created: ${role.createdAt}`);
          console.log(`      - Permissions (${role.rolePermissions.length}):`);
          
          if (role.rolePermissions.length === 0) {
            console.log(`        ⚠️  NO PERMISSIONS ASSIGNED!`);
          } else {
            // Group permissions by resource
            const permissionsByResource = {};
            role.rolePermissions.forEach(rp => {
              const resource = rp.permission.resource;
              if (!permissionsByResource[resource]) {
                permissionsByResource[resource] = [];
              }
              permissionsByResource[resource].push(rp.permission.action);
            });

            Object.keys(permissionsByResource).sort().forEach(resource => {
              const actions = permissionsByResource[resource].sort();
              console.log(`        📋 ${resource}: [${actions.join(', ')}]`);
            });
          }
        }
        console.log(''); // Empty line between tenants
      }
    }

    // Check for predefined MR role template permissions
    console.log('🧬 Expected MR Role Permissions (Medical Records):');
    const expectedPermissions = [
      'MEDICAL_RECORDS:CREATE',
      'MEDICAL_RECORDS:READ', 
      'MEDICAL_RECORDS:UPDATE',
      'MEDICAL_RECORDS:DELETE',
      'PATIENTS:READ',
      'PATIENTS:UPDATE',
      'APPOINTMENTS:READ',
      'APPOINTMENTS:CREATE',
      'APPOINTMENTS:UPDATE',
      'REPORTS:CREATE',
      'REPORTS:READ'
    ];
    
    expectedPermissions.forEach(perm => {
      console.log(`   ✓ ${perm}`);
    });

    // Verify no duplicate MR roles across tenants
    const allMRRoles = await prisma.role.findMany({
      where: {
        name: 'MR'
      },
      include: {
        tenant: {
          select: {
            id: true,
            name: true,
            domain: true
          }
        }
      }
    });

    console.log(`\n🔒 Tenant Isolation Check:`);
    console.log(`   Total MR roles in system: ${allMRRoles.length}`);
    
    const tenantGroups = {};
    allMRRoles.forEach(role => {
      const tenantId = role.tenantId;
      if (!tenantGroups[tenantId]) {
        tenantGroups[tenantId] = [];
      }
      tenantGroups[tenantId].push(role);
    });

    Object.keys(tenantGroups).forEach(tenantId => {
      const roles = tenantGroups[tenantId];
      const tenant = roles[0].tenant;
      if (roles.length > 1) {
        console.log(`   ⚠️  DUPLICATE: Tenant "${tenant.name}" has ${roles.length} MR roles`);
      } else {
        console.log(`   ✅ Tenant "${tenant.name}" has exactly 1 MR role`);
      }
    });

    // Check if permissions match expected template
    console.log(`\n🎯 Permission Accuracy Check:`);
    for (const tenant of tenantsWithMRRoles) {
      if (tenant.roles.length > 0) {
        const role = tenant.roles[0];
        const actualPermissions = role.rolePermissions.map(rp => 
          `${rp.permission.resource}:${rp.permission.action}`
        ).sort();
        
        console.log(`\n   🏢 ${tenant.name}:`);
        console.log(`      Expected: ${expectedPermissions.length} permissions`);
        console.log(`      Actual: ${actualPermissions.length} permissions`);
        
        const missing = expectedPermissions.filter(p => !actualPermissions.includes(p));
        const extra = actualPermissions.filter(p => !expectedPermissions.includes(p));
        
        if (missing.length > 0) {
          console.log(`      ❌ Missing: ${missing.join(', ')}`);
        }
        if (extra.length > 0) {
          console.log(`      ➕ Extra: ${extra.join(', ')}`);
        }
        if (missing.length === 0 && extra.length === 0) {
          console.log(`      ✅ Perfect match!`);
        }
      }
    }

  } catch (error) {
    console.error('❌ Error verifying MR role:', error);
  } finally {
    await prisma.$disconnect();
  }
}

verifyMRRoleCreation();

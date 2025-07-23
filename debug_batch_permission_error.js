// Debug script to test the batch permission endpoint
const api = require('./src/services/api').default;

async function testBatchPermissionEndpoint() {
  console.log('🔧 Testing batch permission endpoint...\n');
  
  try {
    // First, let's get the current role permissions to see the state
    console.log('1. Getting current role permissions...');
    const rolePermissionsResponse = await api.get('/roles/role-permissions?tenantId=40bbcd5e-2eb9-4c18-ad83-55a96db87003');
    console.log('   Success! Got roles:', rolePermissionsResponse.data.roles?.length || 0);
    console.log('   Permissions:', rolePermissionsResponse.data.permissions?.length || 0);
    console.log('   Role permissions:', rolePermissionsResponse.data.rolePermissions?.length || 0);
    
    // Get the first role and permission for testing
    const roles = rolePermissionsResponse.data.roles || [];
    const permissions = rolePermissionsResponse.data.permissions || [];
    
    if (roles.length === 0 || permissions.length === 0) {
      console.log('❌ No roles or permissions found for testing');
      return;
    }
    
    const testRole = roles[0];
    const testPermission = permissions[0];
    
    console.log(`\n2. Testing with role: ${testRole.name} (${testRole.id})`);
    console.log(`   Permission: ${testPermission.module}:${testPermission.action} (${testPermission.id})`);
    
    // Test the batch endpoint with a simple change
    const testChange = {
      changes: [{
        roleId: testRole.id,
        permissionId: testPermission.id,
        allowed: true
      }]
    };
    
    console.log('\n3. Sending batch update request...');
    console.log('   Payload:', JSON.stringify(testChange, null, 2));
    
    const response = await api.post('/roles/role-permissions/batch', testChange);
    console.log('   Success!', response.data);
    
  } catch (error) {
    console.error('❌ Error occurred:');
    console.error('   Status:', error.response?.status);
    console.error('   Message:', error.response?.data?.message);
    console.error('   Error:', error.response?.data?.error);
    console.error('   Full response data:', error.response?.data);
    
    if (error.response?.status === 500) {
      console.error('\n🚨 This is a 500 server error - likely a backend issue');
      console.error('   Common causes:');
      console.error('   - Database constraint violation');
      console.error('   - Missing foreign key references');
      console.error('   - Invalid data types');
      console.error('   - Prisma transaction failure');
    }
  }
}

// Run the test
testBatchPermissionEndpoint().catch(console.error);

// Test script to verify permission extraction logic
const testUserData = {
  "id": "841a63f2-60c6-4aab-8f1f-13b961a79ee6",
  "email": "roy@aurora.ac.ke",
  "userRoles": [
    {
      "userId": "841a63f2-60c6-4aab-8f1f-13b961a79ee6",
      "roleId": "db8ff64b-660d-40b3-9916-ca7c7777daac",
      "createdAt": "2025-08-15T15:30:36.798Z",
      "id": "310d733b-03ea-4fd2-8b89-fce1ab16a5cf",
      "updatedAt": "2025-08-15T15:30:36.798Z",
      "isDefault": true,
      "role": {
        "id": "db8ff64b-660d-40b3-9916-ca7c7777daac",
        "name": "PRINCIPAL",
        "description": "Overall Manager",
        "tenantId": "782ddc64-29b7-4ab4-9cb8-0f6a64a06082",
        "roleScope": "tenant",
        "createdAt": "2025-08-15T14:08:13.570Z",
        "updatedAt": "2025-08-16T08:52:17.095Z",
        "defaultContext": "dashboard",
        "isDefault": false,
        "isRemovable": true,
        "loginDestination": "/system_admin"
      }
    }
  ],
  "userDepartmentRoles": [
    {
      "id": "e517316e-b07a-41b7-b6b6-236ebe5c8ac2",
      "userId": "841a63f2-60c6-4aab-8f1f-13b961a79ee6",
      "departmentId": "8a2f0bb8-4833-4782-9e41-10e1d462f57e",
      "roleId": "0f7e9745-7d06-4dfd-90db-d2fab43191b5",
      "isPrimaryDepartment": false,
      "isPrimaryRole": false,
      "createdAt": "2025-08-15T15:30:37.727Z",
      "updatedAt": "2025-08-15T15:30:37.727Z",
      "isDefault": false,
      "role": {
        "id": "0f7e9745-7d06-4dfd-90db-d2fab43191b5",
        "name": "STAFF",
        "description": "STAFF",
        "tenantId": "782ddc64-29b7-4ab4-9cb8-0f6a64a06082",
        "roleScope": "department",
        "createdAt": "2025-08-15T15:28:42.514Z",
        "updatedAt": "2025-08-15T15:28:42.514Z",
        "defaultContext": "dashboard",
        "isDefault": true,
        "isRemovable": false,
        "loginDestination": "/dashboard"
      },
      "department": {
        "id": "8a2f0bb8-4833-4782-9e41-10e1d462f57e",
        "name": "Administration",
        "code": "ADMIN",
        "tenantId": "782ddc64-29b7-4ab4-9cb8-0f6a64a06082",
        "createdAt": "2025-08-15T08:57:33.107Z",
        "updatedAt": "2025-08-15T17:27:56.498Z",
        "campusId": "4fe4305b-d911-4ee3-961d-1c8e7f672cbd",
        "hodId": "5916478a-3f06-48be-99d2-9c73ec7fd46e"
      }
    }
  ]
};

function extractRoleIds(user) {
  const roleIds = [];
  
  console.log('🔍 Extracting role IDs from user data...');
  
  // From userRoles
  if (user.userRoles && Array.isArray(user.userRoles)) {
    user.userRoles.forEach((userRole, index) => {
      console.log(`Processing userRole[${index}]:`, userRole);
      if (userRole.roleId) {
        roleIds.push(userRole.roleId);
        console.log(`✅ Added userRole.roleId: ${userRole.roleId} (${userRole.role?.name})`);
      } else {
        console.log(`❌ userRole[${index}] missing roleId:`, userRole);
      }
    });
  }
  
  // From userDepartmentRoles
  if (user.userDepartmentRoles && Array.isArray(user.userDepartmentRoles)) {
    user.userDepartmentRoles.forEach((userDeptRole, index) => {
      console.log(`Processing userDepartmentRole[${index}]:`, userDeptRole);
      if (userDeptRole.roleId) {
        roleIds.push(userDeptRole.roleId);
        console.log(`✅ Added userDepartmentRole.roleId: ${userDeptRole.roleId} (${userDeptRole.role?.name})`);
      } else {
        console.log(`❌ userDepartmentRole[${index}] missing roleId:`, userDeptRole);
      }
    });
  }
  
  // Remove duplicates
  const uniqueRoleIds = [...new Set(roleIds)];
  console.log('📋 Final unique roleIds:', uniqueRoleIds);
  
  // Log the roles for debugging
  const roles = uniqueRoleIds.map(roleId => {
    const userRole = user.userRoles?.find(ur => ur.roleId === roleId);
    const userDeptRole = user.userDepartmentRoles?.find(udr => udr.roleId === roleId);
    return {
      roleId,
      name: userRole?.role?.name || userDeptRole?.role?.name,
      scope: userRole?.role?.roleScope || userDeptRole?.role?.roleScope
    };
  });
  
  console.log('🎯 Extracted roles:', roles);
  
  return uniqueRoleIds;
}

// Test the extraction
console.log('🧪 Testing permission extraction logic...\n');
const extractedRoleIds = extractRoleIds(testUserData);

console.log('\n📊 Summary:');
console.log(`User: ${testUserData.email}`);
console.log(`Extracted Role IDs: ${extractedRoleIds.join(', ')}`);
console.log(`Expected Role IDs: db8ff64b-660d-40b3-9916-ca7c7777daac, 0f7e9745-7d06-4dfd-90db-d2fab43191b5`);
console.log(`Match: ${extractedRoleIds.length === 2 ? '✅ PASS' : '❌ FAIL'}`);

// Expected roles based on the data
const expectedRoles = [
  { roleId: 'db8ff64b-660d-40b3-9916-ca7c7777daac', name: 'PRINCIPAL', scope: 'tenant' },
  { roleId: '0f7e9745-7d06-4dfd-90db-d2fab43191b5', name: 'STAFF', scope: 'department' }
];

console.log('\n🎯 Expected vs Actual:');
expectedRoles.forEach(expected => {
  const found = extractedRoleIds.includes(expected.roleId);
  console.log(`${found ? '✅' : '❌'} ${expected.name} (${expected.roleId}) - ${expected.scope}`);
}); 
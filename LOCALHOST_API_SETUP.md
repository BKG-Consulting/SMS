# Localhost API Setup for Testing

## Overview
All API requests have been updated to point to `http://localhost:4000/api` for local testing.

## Files Updated

### 1. `src/api/authService.ts`
- **Base URL**: `http://localhost:4000/api`
- **Status**: ✅ Updated
- **Used by**: All services that import the `api` instance

### 2. `src/api/dashboardService.ts`
- **Base URL**: Uses `api` from authService (automatically localhost:4000)
- **Status**: ✅ No changes needed (uses shared instance)

### 3. `src/api/tenantService.ts`
- **Base URL**: `http://localhost:4000/api`
- **Status**: ✅ Updated
- **Changes**: Added `API_BASE_URL` constant and updated all fetch calls

### 4. `src/api/authOtp.ts`
- **Base URL**: `http://localhost:4000/api`
- **Status**: ✅ Updated
- **Changes**: Updated `API_URL` constant

### 5. `src/api/auditService.ts`
- **Base URL**: `http://localhost:4000/api`
- **Status**: ✅ Updated
- **Changes**: Added `API_BASE_URL` constant and updated all fetch calls

### 6. `src/api/charts.services.ts`
- **Base URL**: N/A (uses mock data)
- **Status**: ✅ No changes needed

## Testing Setup

### 1. Start Backend Server
```bash
# In your backend directory
node src/index.js
# or whatever command starts your server on port 4000
```

### 2. Start Frontend
```bash
# In your frontend directory
npm run dev
# or
yarn dev
```

### 3. Test System Admin Dashboard
1. **Open browser** to `http://localhost:3000`
2. **Login** as system admin user
3. **Navigate** to system admin dashboard
4. **Check console** for API logs

## Expected Console Logs
```
API Base URL: http://localhost:4000/api
Testing API call...
API Test Response: {success: true, data: {...}}
OverviewCardsGroup - Starting to fetch data...
Fetching system admin dashboard data...
API Response: {success: true, data: {...}}
Dashboard data: {totalUsers: 3, activeUsers: 2, ...}
Processed overview data: {totalUsers: {value: 3, growthRate: 0}, ...}
OverviewCardsGroup - Data received: {totalUsers: {...}, activeUsers: {...}, ...}
```

## Expected Results
- **API Test Component**: Green box with raw API response
- **Overview Cards**: Display correct numbers (3, 2, 2, 1)
- **Recent Users**: Show list of users with verification status

## Switching Back to Production
When ready to test production again, update the base URLs:

### Option 1: Update authService.ts
```typescript
baseURL: "https://auth-mfby.onrender.com/api"
```

### Option 2: Use Environment Variable
Create `.env.local` file:
```
NEXT_PUBLIC_API_URL=https://auth-mfby.onrender.com/api
```

### Option 3: Update All Files
Change all `API_BASE_URL` constants back to:
```typescript
const API_BASE_URL = "https://auth-mfby.onrender.com/api";
```

## Debugging
If issues persist:
1. **Check backend logs** for any errors
2. **Check browser console** for API errors
3. **Verify backend is running** on port 4000
4. **Check CORS settings** in backend
5. **Verify authentication** tokens are valid

## API Endpoints Being Tested
- `GET /dashboard/system-admin` - System admin dashboard metrics
- `GET /users/me` - Current user details
- `POST /auth/login` - User authentication
- All other tenant and audit endpoints

## Notes
- All API calls now use localhost:4000
- Authentication tokens should work the same
- CORS should be configured for localhost:3000
- Database should be accessible from localhost:4000 
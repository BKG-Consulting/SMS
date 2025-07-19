# Multi-Tenant Branding System

This document describes the multi-tenant branding system implemented for Dual Dimension Consulting.

## Overview

The system now supports custom branding for each tenant based on their subdomain. When a user visits `client1.dualdimension.org`, they see a custom landing page with client1's branding, logo, and information.

## How It Works

### 1. Subdomain Detection
- The system detects the subdomain from the URL (e.g., `client1` from `client1.dualdimension.org`)
- Uses `getSubdomain()` function in `src/utils/tenantUtils.ts`

### 2. Tenant Information Fetching
- Frontend calls the backend API: `GET /api/tenants/by-domain/{subdomain}`
- Backend returns tenant information including name, logo, type, etc.
- If no tenant is found, falls back to default Dual Dimension Consulting branding

### 3. Branding Context
- `TenantProvider` manages tenant information globally
- `useTenant()` hook provides access to tenant data and branding
- Eliminates the logo loading issue by providing branding immediately

### 4. Custom Landing Pages
- Each tenant gets a custom landing page with their branding
- Different color schemes based on institution type
- Custom taglines and descriptions for different institution types

## File Structure

```
src/
├── context/
│   └── tenant-context.tsx          # Tenant context provider
├── utils/
│   └── tenantUtils.ts              # Tenant detection and branding utilities
├── components/
│   └── TenantLandingPage.tsx       # Custom landing page component
└── app/
    └── page.tsx                    # Updated to show tenant landing page
```

## Backend API

### GET /api/tenants/by-domain/:domain
Returns tenant information for frontend branding:

```json
{
  "id": "tenant-id",
  "name": "Client University",
  "domain": "client1",
  "logoUrl": "https://example.com/logo.png",
  "type": "UNIVERSITY",
  "status": "ACTIVE",
  "email": "contact@client1.edu",
  "phone": "+1234567890"
}
```

## Institution Types and Branding

### University
- **Primary Color**: Blue (#1E40AF)
- **Secondary Color**: Amber (#F59E0B)
- **Tagline**: "Excellence in Higher Education & Quality Management"

### College
- **Primary Color**: Green (#059669)
- **Secondary Color**: Red (#EF4444)
- **Tagline**: "Advancing Education Through Quality Standards"

### School
- **Primary Color**: Red (#DC2626)
- **Secondary Color**: Green (#10B981)
- **Tagline**: "Building Future Leaders with Quality Education"

### Institute
- **Primary Color**: Purple (#7C3AED)
- **Secondary Color**: Orange (#F97316)
- **Tagline**: "Professional Excellence Through Quality Management"

## Usage

### In Components
```tsx
import { useTenant } from '@/context/tenant-context';

function MyComponent() {
  const { tenant, branding, loading } = useTenant();
  
  if (loading) return <div>Loading...</div>;
  
  return (
    <div style={{ color: branding.primaryColor }}>
      <h1>{branding.name}</h1>
      <p>{branding.tagline}</p>
    </div>
  );
}
```

### Logo Component
The logo component now uses tenant branding:
```tsx
<Logo logoUrl={branding.logoUrl} tenantName={branding.name} />
```

## Benefits

1. **No More Logo Loading Issues**: Branding is available immediately through context
2. **Custom User Experience**: Each tenant gets their own branded experience
3. **Scalable**: Easy to add new tenants and customize branding
4. **Fallback Support**: Graceful fallback to default branding if tenant not found
5. **Type-Specific Branding**: Different colors and messaging for different institution types

## Setup

1. Create a tenant in the database with the appropriate domain
2. Upload the tenant's logo to S3 and update the `logoUrl` field
3. The system will automatically detect and apply branding

## Testing

- Visit `client1.dualdimension.org` to see client1's branding
- Visit `dualdimension.org` to see default branding
- Check browser console for any tenant detection errors 
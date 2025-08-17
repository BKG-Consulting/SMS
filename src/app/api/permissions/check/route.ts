import { NextRequest, NextResponse } from 'next/server';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'https://dualdauth.onrender.com/api';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { permission } = body;
    
    if (!permission) {
      return NextResponse.json(
        { error: 'Permission parameter is required' },
        { status: 400 }
      );
    }

    // Parse permission string (e.g., "auditProgram:create")
    const [module, action] = permission.split(':');
    
    if (!module || !action) {
      return NextResponse.json(
        { error: 'Invalid permission format. Expected "module:action"' },
        { status: 400 }
      );
    }

    // Make a request to the backend to check permission
    const response = await fetch(`${API_BASE_URL}/permissions/check`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': request.headers.get('Authorization') || '',
      },
      body: JSON.stringify({ module, action }),
    });

    if (response.ok) {
      const data = await response.json();
      return NextResponse.json({
        hasPermission: data.hasPermission || false,
        message: data.message || 'Permission check completed'
      });
    } else if (response.status === 403) {
      return NextResponse.json({
        hasPermission: false,
        message: 'Permission denied'
      }, { status: 403 });
    } else {
      const errorData = await response.json().catch(() => ({}));
      return NextResponse.json({
        hasPermission: false,
        message: errorData.message || 'Failed to check permission'
      }, { status: response.status });
    }
  } catch (error) {
    console.error('Error checking permission:', error);
    return NextResponse.json(
      { 
        hasPermission: false,
        error: 'Failed to check permission',
        message: 'Internal server error'
      },
      { status: 500 }
    );
  }
} 
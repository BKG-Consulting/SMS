import { NextRequest, NextResponse } from 'next/server';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'https://dualdauth.onrender.com/api';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const authHeader = request.headers.get('Authorization') || '';
    
    console.log('Permissions API Route - Request body:', body);
    console.log('Permissions API Route - Auth header present:', !!authHeader);
    
    const response = await fetch(`${API_BASE_URL}/role-permissions/permissions-for-roles`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': authHeader,
      },
      body: JSON.stringify(body),
    });

    console.log('Permissions API Route - Backend response status:', response.status);

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Permissions API Route - Backend error response:', errorText);
      throw new Error(`Backend responded with status: ${response.status} - ${errorText}`);
    }

    const data = await response.json();
    console.log('Permissions API Route - Backend response data:', data);
    return NextResponse.json(data);
  } catch (error) {
    console.error('Error proxying permissions-for-roles request:', error);
    return NextResponse.json(
      { error: 'Failed to fetch permissions for roles', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
} 
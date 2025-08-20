import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const meetingType = searchParams.get('meetingType');
    const auditId = searchParams.get('auditId');
    const token = request.headers.get('authorization')?.replace('Bearer ', '');

    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (!meetingType || !auditId) {
      return NextResponse.json({ error: 'Missing required parameters' }, { status: 400 });
    }

    // Call the backend API to get eligible attendees
    const backendUrl = process.env.BACKEND_URL || 'http://localhost:3001';
    const response = await fetch(`${backendUrl}/api/users/eligible-attendees?meetingType=${meetingType}&auditId=${auditId}`, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`Backend API error: ${response.status}`);
    }

    const data = await response.json();
    return NextResponse.json(data);

  } catch (error) {
    console.error('Error fetching eligible attendees:', error);
    return NextResponse.json(
      { error: 'Failed to fetch eligible attendees' },
      { status: 500 }
    );
  }
} 
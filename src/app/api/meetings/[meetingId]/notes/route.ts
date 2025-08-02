import { NextRequest, NextResponse } from 'next/server';

const API_BASE_URL = "https://dualdauth.onrender.com/api";

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ meetingId: string }> }
) {
  const authHeader = req.headers.get('authorization');
  const token = authHeader?.replace('Bearer ', '');
  
  if (!token) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const resolvedParams = await params;
    const { meetingId } = resolvedParams;
    const body = await req.json();

    const response = await fetch(`${API_BASE_URL}/meetings/${meetingId}/notes`, {
      method: 'PUT',
      headers: { 
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.message || 'Failed to update meeting notes');
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error: any) {
    console.error('Error updating meeting notes:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to update meeting notes' }, 
      { status: 500 }
    );
  }
} 
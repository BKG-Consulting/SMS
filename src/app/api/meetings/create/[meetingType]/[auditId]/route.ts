import { NextRequest, NextResponse } from 'next/server';

const API_BASE_URL = "https://dualdauth.onrender.com/api";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ meetingType: string; auditId: string }> }
) {
  const authHeader = req.headers.get('authorization');
  const token = authHeader?.replace('Bearer ', '');
  
  if (!token) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const resolvedParams = await params;
    const { meetingType, auditId } = resolvedParams;
    const body = await req.json();

    // Validate meeting type
    const validTypes = ['PLANNING', 'OPENING', 'CLOSING', 'MANAGEMENT_REVIEW'];
    if (!validTypes.includes(meetingType)) {
      return NextResponse.json({ 
        error: 'Invalid meeting type. Must be one of: PLANNING, OPENING, CLOSING, MANAGEMENT_REVIEW' 
      }, { status: 400 });
    }

    const response = await fetch(`${API_BASE_URL}/meetings/create/${meetingType}/${auditId}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.message || 'Failed to create meeting');
    }

    const data = await response.json();
    return NextResponse.json(data, { status: 201 });
  } catch (error: any) {
    console.error('Error creating meeting:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to create meeting' }, 
      { status: 500 }
    );
  }
} 
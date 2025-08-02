import { NextRequest, NextResponse } from 'next/server';

const API_BASE_URL = "https://dualdauth.onrender.com/api";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ meetingType: string }> }
) {
  const authHeader = req.headers.get('authorization');
  const token = authHeader?.replace('Bearer ', '');
  
  if (!token) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const resolvedParams = await params;
    const { meetingType } = resolvedParams;
    console.log('API: Fetching available audits for meeting type:', meetingType);

    // Validate meeting type
    const validTypes = ['PLANNING', 'OPENING', 'CLOSING', 'MANAGEMENT_REVIEW'];
    if (!validTypes.includes(meetingType)) {
      return NextResponse.json({ 
        error: 'Invalid meeting type. Must be one of: PLANNING, OPENING, CLOSING, MANAGEMENT_REVIEW' 
      }, { status: 400 });
    }

    const url = `${API_BASE_URL}/meetings/create/${meetingType}/available-audits`;
    console.log('API: Calling backend URL:', url);

    const response = await fetch(url, {
      headers: { 
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
    });

    console.log('API: Backend response status:', response.status);

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      console.error('API: Backend error:', error);
      throw new Error(error.message || 'Failed to fetch available audits');
    }

    const data = await response.json();
    console.log('API: Backend response data:', data);
    return NextResponse.json(data);
  } catch (error: any) {
    console.error('Error fetching available audits:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch available audits' }, 
      { status: 500 }
    );
  }
} 
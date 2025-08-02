import { NextRequest, NextResponse } from 'next/server';

const API_BASE_URL = "https://dualdauth.onrender.com/api";

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ agendaId: string }> }
) {
  const authHeader = req.headers.get('authorization');
  const token = authHeader?.replace('Bearer ', '');
  
  if (!token) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const resolvedParams = await params;
    const { agendaId } = resolvedParams;
    const body = await req.json();

    const response = await fetch(`${API_BASE_URL}/meetings/agenda/${agendaId}/notes`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.message || 'Failed to update agenda notes');
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error: any) {
    console.error('Error updating agenda notes:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to update agenda notes' }, 
      { status: 500 }
    );
  }
} 
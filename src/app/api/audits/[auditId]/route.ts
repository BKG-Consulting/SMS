import { NextRequest, NextResponse } from 'next/server';

const API_BASE_URL = "https://dualdauth.onrender.com/api";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ auditId: string }> }
) {
  const authHeader = req.headers.get('authorization');
  const token = authHeader?.replace('Bearer ', '');
  
  if (!token) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const resolvedParams = await params;
    const { auditId } = resolvedParams;

    const response = await fetch(`${API_BASE_URL}/audits/${auditId}`, {
      headers: { 
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.message || 'Failed to fetch audit details');
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error: any) {
    console.error('Error fetching audit details:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch audit details' }, 
      { status: 500 }
    );
  }
} 
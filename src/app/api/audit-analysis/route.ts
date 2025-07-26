import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const auditId = searchParams.get('auditId');
    const department = searchParams.get('department');
    
    if (!auditId) {
      return NextResponse.json(
        { message: "Audit ID is required" },
        { status: 400 }
      );
    }

    // Mock legacy audit analysis data
    // TODO: Replace with actual database queries
    const mockAnalysisData = {
      auditId,
      department: department || null,
      metrics: [
        {
          category: "COMPLIANCE",
          count: 20,
          percentage: 55.6,
          details: "Strong compliance performance across all areas"
        },
        {
          category: "IMPROVEMENT", 
          count: 11,
          percentage: 30.6,
          details: "Several opportunities for improvement identified"
        },
        {
          category: "NON_CONFORMITY",
          count: 5,
          percentage: 13.8,
          details: "Minor non-conformities requiring corrective action"
        }
      ],
      remarks: "Overall audit shows good compliance with areas for improvement",
      finished: true,
      generatedAt: new Date().toISOString()
    };

    return NextResponse.json(mockAnalysisData, { status: 200 });

  } catch (error) {
    console.error('Error fetching legacy audit analysis:', error);
    return NextResponse.json(
      { 
        message: "Failed to fetch audit analysis",
        error: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const analysisData = await request.json();
    
    // Extract analysis details
    const {
      auditId,
      department,
      metrics,
      remarks,
      finished
    } = analysisData;

    // Validate required fields
    if (!auditId) {
      return NextResponse.json(
        { message: "Audit ID is required" },
        { status: 400 }
      );
    }

    // Mock saving legacy analysis data
    // TODO: Replace with actual database operations
    const savedAnalysis = {
      id: `legacy-analysis-${Date.now()}`,
      auditId,
      department: department || null,
      metrics: metrics || [],
      remarks: remarks || '',
      finished: finished || false,
      savedAt: new Date().toISOString(),
      status: 'SAVED'
    };

    console.log('Saving legacy audit analysis:', savedAnalysis);

    // Mock response showing successful save
    const response = {
      success: true,
      analysisId: savedAnalysis.id,
      savedAt: savedAnalysis.savedAt,
      message: finished 
        ? 'Legacy audit analysis completed and saved successfully'
        : 'Legacy audit analysis saved successfully'
    };

    return NextResponse.json(response, { status: 200 });

  } catch (error) {
    console.error('Error saving legacy audit analysis:', error);
    return NextResponse.json(
      { 
        message: "Failed to save audit analysis",
        error: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}

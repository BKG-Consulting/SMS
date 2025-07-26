import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const auditId = searchParams.get('auditId');
    const departmentId = searchParams.get('departmentId');
    
    if (!auditId) {
      return NextResponse.json(
        { message: "Audit ID is required" },
        { status: 400 }
      );
    }

    // Mock comprehensive analysis data for now
    // TODO: Replace with actual database queries
    const mockComprehensiveData = {
      auditId: auditId,
      auditTitle: "Quality Management System Audit 2025",
      auditType: "INTERNAL_AUDIT",
      departmentId: departmentId || null,
      departmentName: departmentId ? getDepartmentName(departmentId) : null,
      totalFindings: 36,
      completionPercentage: 85.5,
      analyzedBy: "John Smith",
      generatedAt: new Date().toISOString(),
      remarks: departmentId 
        ? `Comprehensive analysis completed for ${getDepartmentName(departmentId)} department. The department shows strong compliance performance with areas for improvement identified.`
        : "Overall audit analysis shows good compliance with some areas requiring corrective and preventive actions.",
      isCompleted: true,
      analysisData: [
        {
          category: "COMPLIANCE",
          count: departmentId ? 8 : 20,
          percentage: departmentId ? 50.0 : 55.6,
          closed: 0,
          pending: 0
        },
        {
          category: "IMPROVEMENT", 
          count: departmentId ? 5 : 11,
          percentage: departmentId ? 31.25 : 30.6,
          closed: departmentId ? 2 : 7,
          pending: departmentId ? 3 : 4
        },
        {
          category: "NON_CONFORMITY",
          count: departmentId ? 3 : 5,
          percentage: departmentId ? 18.75 : 13.8,
          closed: departmentId ? 1 : 3,
          pending: departmentId ? 2 : 2
        }
      ]
    };

    return NextResponse.json(mockComprehensiveData);
  } catch (error) {
    console.error('Error fetching comprehensive analysis:', error);
    return NextResponse.json(
      { message: "Internal server error" },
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
      departmentId,
      remarks,
      isCompleted,
      analyzedBy,
      analysisData: analysisResults
    } = analysisData;

    // Validate required fields
    if (!auditId) {
      return NextResponse.json(
        { message: "Audit ID is required" },
        { status: 400 }
      );
    }

    // Mock saving analysis data
    // TODO: Replace with actual database operations
    const savedAnalysis = {
      id: `analysis-${Date.now()}`,
      auditId,
      departmentId: departmentId || null,
      remarks: remarks || '',
      isCompleted: isCompleted || false,
      analyzedBy: analyzedBy || 'Unknown',
      analysisData: analysisResults || [],
      savedAt: new Date().toISOString(),
      status: 'SAVED'
    };

    console.log('Saving comprehensive analysis:', savedAnalysis);

    // Mock response showing successful save
    const response = {
      success: true,
      analysisId: savedAnalysis.id,
      savedAt: savedAnalysis.savedAt,
      message: isCompleted 
        ? 'Audit analysis completed and saved successfully'
        : 'Audit analysis saved successfully'
    };

    return NextResponse.json(response, { status: 200 });

  } catch (error) {
    console.error('Error saving comprehensive analysis:', error);
    return NextResponse.json(
      { 
        message: "Failed to save analysis",
        error: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}

function getDepartmentName(departmentId: string): string {
  const departments: Record<string, string> = {
    'dept-1': 'Information Technology',
    'dept-2': 'Finance',
    'dept-3': 'Human Resources',
    'dept-4': 'Operations',
    'dept-5': 'Quality Assurance'
  };
  
  return departments[departmentId] || 'Unknown Department';
}

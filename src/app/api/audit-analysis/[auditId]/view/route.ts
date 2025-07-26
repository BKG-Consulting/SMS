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

    // Helper function to get department name
    const getDepartmentName = (deptId: string) => {
      const departments: Record<string, string> = {
        'dept-1': 'Information Technology',
        'dept-2': 'Finance',
        'dept-3': 'Human Resources',
        'dept-4': 'Operations',
        'dept-5': 'Quality Assurance'
      };
      return departments[deptId] || 'Unknown Department';
    };

    // Mock comprehensive analysis data for public viewing
    // TODO: Replace with actual database queries
    const analysisData = {
      auditId: auditId,
      auditTitle: "Quality Management System Audit 2025",
      auditType: "INTERNAL_AUDIT",
      departmentId: departmentId || null,
      departmentName: departmentId ? getDepartmentName(departmentId) : null,
      totalFindings: departmentId ? 16 : 36,
      completionPercentage: departmentId ? 82.5 : 85.5,
      analyzedBy: "John Smith",
      generatedAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(), // Yesterday
      remarks: departmentId 
        ? `Comprehensive analysis completed for ${getDepartmentName(departmentId)} department. The department shows strong compliance performance with some areas requiring attention. Key findings include excellent documentation practices and effective process controls, with opportunities for improvement in training protocols and equipment maintenance schedules.`
        : "Overall audit analysis shows good compliance across all departments with some areas requiring corrective and preventive actions. The organization demonstrates strong commitment to quality management principles with effective implementation of controls and procedures.",
      isCompleted: true,
      analysisData: departmentId ? [
        {
          category: "COMPLIANCE",
          count: 8,
          percentage: 50.0,
          closed: 0,
          pending: 0
        },
        {
          category: "IMPROVEMENT", 
          count: 5,
          percentage: 31.25,
          closed: 3,
          pending: 2
        },
        {
          category: "NON_CONFORMITY",
          count: 3,
          percentage: 18.75,
          closed: 2,
          pending: 1
        }
      ] : [
        {
          category: "COMPLIANCE",
          count: 20,
          percentage: 55.6,
          closed: 0,
          pending: 0
        },
        {
          category: "IMPROVEMENT", 
          count: 11,
          percentage: 30.6,
          closed: 7,
          pending: 4
        },
        {
          category: "NON_CONFORMITY",
          count: 5,
          percentage: 13.8,
          closed: 3,
          pending: 2
        }
      ]
    };

    return NextResponse.json(analysisData, { status: 200 });

  } catch (error) {
    console.error('Error fetching audit analysis for viewing:', error);
    return NextResponse.json(
      { 
        message: "Failed to fetch audit analysis",
        error: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}

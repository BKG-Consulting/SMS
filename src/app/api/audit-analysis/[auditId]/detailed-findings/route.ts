import { NextRequest, NextResponse } from "next/server";

export async function GET(
  request: NextRequest, 
  { params }: { params: Promise<{ auditId: string }> }
) {
  try {
    const { searchParams } = new URL(request.url);
    const { auditId } = await params;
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

    // Mock detailed findings with workflow data
    // TODO: Replace with actual database queries
    const mockFindings = departmentId ? {
      findings: [
        {
          id: "finding-dept-1",
          title: "Documentation Management Excellence",
          department: getDepartmentName(departmentId),
          category: "COMPLIANCE",
          description: "Excellent documentation practices observed in department",
          isWorkflowCompleted: true,
          correctiveActions: [],
          preventiveActions: []
        },
        {
          id: "finding-dept-2", 
          title: "Training Protocol Enhancement",
          department: getDepartmentName(departmentId),
          category: "IMPROVEMENT",
          description: "Department training protocols need enhancement",
          isWorkflowCompleted: true,
          correctiveActions: [],
          preventiveActions: [
            {
              id: "pa-dept-1",
              improvementOpportunityId: "finding-dept-2",
              status: "CLOSED",
              workflow: {
                correctionRequirement: { status: "COMPLETED", completedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString() },
                proposedAction: { status: "COMPLETED", completedAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString() },
                appropriatenessReview: { response: "YES", status: "COMPLETED", completedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString() },
                followUpAction: { action: "ACTION_FULLY_COMPLETED", status: "CLOSED", completedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString() },
                actionEffectiveness: { response: "YES", status: "CLOSED", completedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString() }
              },
              isCompleted: true
            }
          ]
        },
        {
          id: "finding-dept-3",
          title: "Equipment Maintenance Schedule", 
          department: getDepartmentName(departmentId),
          category: "NON_CONFORMITY",
          description: "Equipment maintenance schedule requires attention",
          isWorkflowCompleted: true,
          correctiveActions: [
            {
              id: "ca-dept-1",
              nonConformityId: "finding-dept-3",
              status: "CLOSED",
              workflow: {
                correctionRequirement: { status: "COMPLETED", completedAt: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000).toISOString() },
                proposedAction: { status: "COMPLETED", completedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString() },
                appropriatenessReview: { response: "YES", status: "COMPLETED", completedAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString() },
                followUpAction: { action: "ACTION_FULLY_COMPLETED", status: "CLOSED", completedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString() },
                actionEffectiveness: { response: "YES", status: "CLOSED", completedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString() }
              },
              isCompleted: true
            }
          ],
          preventiveActions: []
        }
      ]
    } : {
      findings: [
        {
          id: "finding-1",
          title: "Documentation Management",
          department: "Information Technology",
          category: "COMPLIANCE",
          description: "Excellent documentation practices observed",
          isWorkflowCompleted: true,
          correctiveActions: [],
          preventiveActions: []
        },
        {
          id: "finding-2", 
          title: "Training Protocol Gaps",
          department: "Information Technology",
          category: "IMPROVEMENT",
          description: "Training protocols need enhancement",
          isWorkflowCompleted: true,
          correctiveActions: [],
          preventiveActions: [
            {
              id: "pa-1",
              improvementOpportunityId: "finding-2",
              status: "CLOSED",
              workflow: {
                correctionRequirement: { status: "COMPLETED", completedAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString() },
                proposedAction: { status: "COMPLETED", completedAt: new Date(Date.now() - 9 * 24 * 60 * 60 * 1000).toISOString() },
                appropriatenessReview: { response: "YES", status: "COMPLETED", completedAt: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000).toISOString() },
                followUpAction: { action: "ACTION_FULLY_COMPLETED", status: "CLOSED", completedAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString() },
                actionEffectiveness: { response: "YES", status: "CLOSED", completedAt: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000).toISOString() }
              },
              isCompleted: true
            }
          ]
        },
        {
          id: "finding-3",
          title: "Equipment Maintenance Issue", 
          department: "Information Technology",
          category: "NON_CONFORMITY",
          description: "Equipment maintenance schedule not followed",
          isWorkflowCompleted: true,
          correctiveActions: [
            {
              id: "ca-1",
              nonConformityId: "finding-3",
              status: "CLOSED",
              workflow: {
                correctionRequirement: { status: "COMPLETED", completedAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString() },
                proposedAction: { status: "COMPLETED", completedAt: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString() },
                appropriatenessReview: { response: "YES", status: "COMPLETED", completedAt: new Date(Date.now() - 13 * 24 * 60 * 60 * 1000).toISOString() },
                followUpAction: { action: "ACTION_FULLY_COMPLETED", status: "CLOSED", completedAt: new Date(Date.now() - 12 * 24 * 60 * 60 * 1000).toISOString() },
                actionEffectiveness: { response: "YES", status: "CLOSED", completedAt: new Date(Date.now() - 11 * 24 * 60 * 60 * 1000).toISOString() }
              },
              isCompleted: true
            }
          ],
          preventiveActions: []
        },
        // Add more findings for different departments
        {
          id: "finding-4",
          title: "Financial Controls Excellence",
          department: "Finance",
          category: "COMPLIANCE",
          description: "Excellent financial control procedures",
          isWorkflowCompleted: true,
          correctiveActions: [],
          preventiveActions: []
        },
        {
          id: "finding-5",
          title: "Reporting Process Enhancement",
          department: "Finance", 
          category: "IMPROVEMENT",
          description: "Monthly reporting process can be improved",
          isWorkflowCompleted: true,
          correctiveActions: [],
          preventiveActions: [
            {
              id: "pa-2",
              improvementOpportunityId: "finding-5",
              status: "OPEN",
              workflow: {
                correctionRequirement: { status: "COMPLETED", completedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString() },
                proposedAction: { status: "COMPLETED", completedAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString() },
                appropriatenessReview: { response: "YES", status: "COMPLETED", completedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString() },
                followUpAction: { action: "ACTION_PARTIALLY_COMPLETED", status: "OPEN" },
                actionEffectiveness: { response: "NO", status: "OPEN" }
              },
              isCompleted: false
            }
          ]
        }
      ]
    };

    return NextResponse.json(mockFindings, { status: 200 });

  } catch (error) {
    console.error('Error fetching detailed findings:', error);
    return NextResponse.json(
      { 
        message: "Failed to fetch detailed findings",
        error: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}

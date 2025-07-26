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

    // Mock workflow status check
    // TODO: Replace with actual database queries to check:
    // 1. All findings are categorized
    // 2. All non-conformities have completed corrective actions
    // 3. All observations have completed preventive actions
    
    const mockWorkflowStatus = {
      auditId,
      departmentId: departmentId || null,
      isAnalysisAvailable: true, // Mock: analysis is available
      workflowCompletion: {
        findingsCategorized: true,
        correctiveActionsCompleted: true,
        preventiveActionsCompleted: true,
        totalFindings: departmentId ? 16 : 36,
        categorizedFindings: departmentId ? 16 : 36,
        totalCorrectiveActions: departmentId ? 3 : 5,
        completedCorrectiveActions: departmentId ? 2 : 3,
        totalPreventiveActions: departmentId ? 5 : 11,
        completedPreventiveActions: departmentId ? 3 : 7,
        completionPercentage: departmentId ? 82.5 : 85.5
      },
      blockers: [], // List any incomplete workflows that block analysis
      readyForAnalysis: true
    };

    return NextResponse.json(mockWorkflowStatus, { status: 200 });

  } catch (error) {
    console.error('Error checking workflow status:', error);
    return NextResponse.json(
      { 
        message: "Failed to check workflow status",
        error: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}

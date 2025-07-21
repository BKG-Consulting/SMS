import { NextRequest, NextResponse } from 'next/server';
import { dashboardService } from '@/api/dashboardService';
import { getPlanningMeetingsByAudit } from '@/api/auditService';
import * as findingService from '@/api/findingService';
import * as notificationApi from '@/api/notificationService';

export async function GET(req: NextRequest) {
  const authHeader = req.headers.get('authorization');
  const token = authHeader?.replace('Bearer ', '');
  if (!token) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  try {
    // Fetch assignments (use system admin dashboard as a placeholder)
    let assignments: any[] = [];
    try {
      const sysAdminData = await dashboardService.getSystemAdminDashboard();
      assignments = sysAdminData?.assignments || [];
    } catch (e) {}

    // Fetch meetings (mock or use a default auditId if needed)
    let meetings: any[] = [];
    try {
      const meetingsRes = await getPlanningMeetingsByAudit('some-audit-id', token); // Replace with real auditId logic
      meetings = meetingsRes?.meetings || [];
    } catch (e) {}

    // Fetch findings (global for now)
    let findings: any[] = [];
    try {
      const findingsRes = await findingService.getGlobalFindings({}, token);
      findings = findingsRes?.data || findingsRes || [];
    } catch (e) {}

    // Fetch notifications
    let notifications: any[] = [];
    try {
      const notifRes = await notificationApi.notificationService.getNotifications(token);
      notifications = notifRes?.notifications || [];
    } catch (e) {}

    // Corrective actions: mock for now
    const correctiveActions: any[] = [];

    return NextResponse.json({
      assignments,
      meetings,
      findings,
      correctiveActions,
      notifications,
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || 'Failed to fetch dashboard data' }, { status: 500 });
  }
} 
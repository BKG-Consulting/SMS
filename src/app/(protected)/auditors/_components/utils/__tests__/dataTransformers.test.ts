import { transformDashboardData, transformers } from '../dataTransformers';

describe('Data Transformers', () => {
  describe('transformDashboardData', () => {
    it('should handle null/undefined input gracefully', () => {
      expect(transformDashboardData(null)).toBeNull();
      expect(transformDashboardData(undefined)).toBeNull();
    });

    it('should transform audit assignments correctly', () => {
      const mockData = {
        auditAssignments: [
          {
            id: '1',
            role: 'TEAM_LEADER',
            status: 'ACCEPTED',
            audit: {
              auditNo: 'AUD-001',
              type: 'INTERNAL_AUDIT',
              auditDateFrom: '2024-01-01',
              auditDateTo: '2024-01-31',
              status: 'IN_PROGRESS',
              auditProgram: {
                id: 'prog-1',
                title: 'Test Program',
                status: 'APPROVED'
              }
            }
          }
        ],
        auditPlans: []
      };

      const result = transformDashboardData(mockData);
      
      expect(result?.auditAssignments).toHaveLength(1);
      expect(result?.auditAssignments[0]).toMatchObject({
        id: '1',
        role: 'TEAM_LEADER',
        status: 'ACCEPTED',
        auditNo: 'AUD-001',
        type: 'INTERNAL_AUDIT',
        programTitle: 'Test Program',
        programStatus: 'APPROVED',
        auditStatus: 'IN_PROGRESS'
      });
    });

    it('should transform planning meetings correctly', () => {
      const mockData = {
        planningMeetings: [
          {
            id: 'meeting-1',
            title: 'Planning Meeting 1',
            description: 'Test meeting',
            scheduledAt: '2024-01-15T10:00:00Z',
            duration: 60,
            status: 'SCHEDULED',
            meetingType: 'VIRTUAL',
            audit: {
              auditNo: 'AUD-001',
              auditProgram: {
                title: 'Test Program'
              }
            }
          }
        ]
      };

      const result = transformDashboardData(mockData);
      
      expect(result?.planningMeetings).toHaveLength(1);
      expect(result?.planningMeetings[0]).toMatchObject({
        id: 'meeting-1',
        title: 'Planning Meeting 1',
        description: 'Test meeting',
        scheduledAt: '2024-01-15T10:00:00Z',
        duration: 60,
        status: 'SCHEDULED',
        meetingType: 'VIRTUAL',
        auditNo: 'AUD-001',
        programTitle: 'Test Program'
      });
    });

    it('should transform findings correctly', () => {
      const mockData = {
        findings: [
          {
            id: 'finding-1',
            title: 'Test Finding',
            description: 'Test description',
            severity: 'HIGH',
            status: 'OPEN',
            category: 'COMPLIANCE',
            auditPlan: {
              audit: {
                auditNo: 'AUD-001',
                auditProgram: {
                  title: 'Test Program'
                }
              }
            }
          }
        ]
      };

      const result = transformDashboardData(mockData);
      
      expect(result?.findings).toHaveLength(1);
      expect(result?.findings[0]).toMatchObject({
        id: 'finding-1',
        title: 'Test Finding',
        description: 'Test description',
        severity: 'HIGH',
        status: 'OPEN',
        category: 'COMPLIANCE',
        auditNo: 'AUD-001',
        programTitle: 'Test Program'
      });
    });

    it('should transform corrective actions correctly', () => {
      const mockData = {
        correctiveActions: [
          {
            id: 'action-1',
            title: 'Test Action',
            actionType: 'CORRECTIVE',
            priority: 'HIGH',
            status: 'OPEN',
            progress: 50,
            dueDate: '2024-02-01',
            assignedTo: {
              firstName: 'John',
              lastName: 'Doe'
            },
            auditPlan: {
              audit: {
                auditNo: 'AUD-001'
              }
            },
            nonConformity: {
              title: 'Test Non-Conformity'
            }
          }
        ]
      };

      const result = transformDashboardData(mockData);
      
      expect(result?.correctiveActions).toHaveLength(1);
      expect(result?.correctiveActions[0]).toMatchObject({
        id: 'action-1',
        title: 'Test Action',
        actionType: 'CORRECTIVE',
        priority: 'HIGH',
        status: 'OPEN',
        progress: 50,
        dueDate: '2024-02-01',
        assignedTo: 'John Doe',
        auditNo: 'AUD-001',
        nonConformity: 'Test Non-Conformity'
      });
    });

    it('should transform checklists correctly', () => {
      const mockData = {
        checklists: [
          {
            id: 'checklist-1',
            title: 'Test Checklist',
            type: 'AUDIT',
            status: 'IN_PROGRESS',
            items: [
              { id: 'item-1', completed: true },
              { id: 'item-2', completed: false },
              { id: 'item-3', completed: true }
            ],
            auditPlan: {
              audit: {
                auditNo: 'AUD-001'
              }
            }
          }
        ]
      };

      const result = transformDashboardData(mockData);
      
      expect(result?.checklists).toHaveLength(1);
      expect(result?.checklists[0]).toMatchObject({
        id: 'checklist-1',
        title: 'Test Checklist',
        type: 'AUDIT',
        status: 'IN_PROGRESS',
        auditNo: 'AUD-001',
        totalItems: 3,
        completedItems: 2,
        progress: 67 // (2/3) * 100 rounded
      });
    });

    it('should preserve overview metrics', () => {
      const mockData = {
        totalAssignments: { value: 5, growthRate: 10 },
        activeAssignments: { value: 3, growthRate: 5 },
        totalFindings: { value: 10, growthRate: 0 },
        openFindings: { value: 7, growthRate: -2 },
        criticalFindings: { value: 2, growthRate: 1 },
        totalCorrectiveActions: { value: 8, growthRate: 3 },
        openActions: { value: 4, growthRate: -1 },
        overdueActions: { value: 1, growthRate: 0 },
        totalChecklists: { value: 6, growthRate: 2 },
        completedChecklists: { value: 4, growthRate: 1 },
        upcomingMeetings: { value: 2, growthRate: 0 },
        unreadNotifications: { value: 3, growthRate: 0 }
      };

      const result = transformDashboardData(mockData);
      
      expect(result?.totalAssignments).toEqual({ value: 5, growthRate: 10 });
      expect(result?.activeAssignments).toEqual({ value: 3, growthRate: 5 });
      expect(result?.totalFindings).toEqual({ value: 10, growthRate: 0 });
      expect(result?.openFindings).toEqual({ value: 7, growthRate: -2 });
      expect(result?.criticalFindings).toEqual({ value: 2, growthRate: 1 });
      expect(result?.totalCorrectiveActions).toEqual({ value: 8, growthRate: 3 });
      expect(result?.openActions).toEqual({ value: 4, growthRate: -1 });
      expect(result?.overdueActions).toEqual({ value: 1, growthRate: 0 });
      expect(result?.totalChecklists).toEqual({ value: 6, growthRate: 2 });
      expect(result?.completedChecklists).toEqual({ value: 4, growthRate: 1 });
      expect(result?.upcomingMeetings).toEqual({ value: 2, growthRate: 0 });
      expect(result?.unreadNotifications).toEqual({ value: 3, growthRate: 0 });
    });
  });

  describe('Individual Transformers', () => {
    it('should handle empty arrays', () => {
      expect(transformers.auditAssignments([])).toEqual([]);
      expect(transformers.planningMeetings([])).toEqual([]);
      expect(transformers.findings([])).toEqual([]);
      expect(transformers.correctiveActions([])).toEqual([]);
      expect(transformers.checklists([])).toEqual([]);
    });

    it('should handle null/undefined arrays', () => {
      expect(transformers.auditAssignments(null as any)).toEqual([]);
      expect(transformers.planningMeetings(undefined as any)).toEqual([]);
      expect(transformers.findings(null as any)).toEqual([]);
      expect(transformers.correctiveActions(undefined as any)).toEqual([]);
      expect(transformers.checklists(null as any)).toEqual([]);
    });

    it('should provide default values for missing properties', () => {
      const result = transformers.auditAssignments([{}]);
      
      expect(result[0]).toMatchObject({
        id: '',
        auditId: '',
        programId: '',
        role: 'TEAM_MEMBER',
        status: '',
        auditNo: '',
        type: '',
        programTitle: '',
        programStatus: '',
        auditStatus: '',
        startDate: '',
        endDate: '',
        progress: 0
      });
    });
  });
}); 
import { api } from '@/api/authService';

export interface UserChecklistScope {
  checklistId: string;
  departments: string[];
  canCreate: boolean;
  canView: boolean;
  canEdit: boolean;
}

export interface FindingScopeValidation {
  isValid: boolean;
  allowedDepartments: string[];
  assignedChecklists: string[];
  error?: string;
}

class FindingsSecurityService {
  private userScopeCache: Map<string, UserChecklistScope[]> = new Map();
  private cacheExpiry: Map<string, number> = new Map();
  private readonly CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

  /**
   * Get user's assigned checklists and departments for an audit
   * This is the source of truth for findings access control
   */
  async getUserChecklistScope(auditId: string, userId: string): Promise<UserChecklistScope[]> {
    const cacheKey = `${auditId}-${userId}`;
    const now = Date.now();
    
    // Check cache
    if (this.userScopeCache.has(cacheKey)) {
      const expiry = this.cacheExpiry.get(cacheKey) || 0;
      if (now < expiry) {
        console.log('🔒 Using cached checklist scope for user:', userId);
        return this.userScopeCache.get(cacheKey) || [];
      }
    }

    try {
      console.log('🔒 Fetching checklist scope for user:', userId, 'audit:', auditId);
      
      const response = await api.get(`/audits/${auditId}/checklists/user-scope/${userId}`);
      console.log('🔒 Raw API response:', response.data);
      
      // The backend returns: { status: "success", data: { scopes: [...] } }
      const scopes: UserChecklistScope[] = response.data.data?.scopes || [];
      
      // Cache the result
      this.userScopeCache.set(cacheKey, scopes);
      this.cacheExpiry.set(cacheKey, now + this.CACHE_DURATION);
      
      console.log('🔒 User checklist scope:', scopes);
      return scopes;
    } catch (error) {
      console.error('❌ Error fetching user checklist scope:', error);
      return [];
    }
  }

  /**
   * Validate if user can access a specific finding
   */
  async validateFindingAccess(findingId: string, userId: string): Promise<FindingScopeValidation> {
    try {
      const response = await api.get(`/findings/${findingId}/validate-access/${userId}`);
      return response.data;
    } catch (error) {
      console.error('❌ Error validating finding access:', error);
      return {
        isValid: false,
        allowedDepartments: [],
        assignedChecklists: [],
        error: 'Failed to validate access'
      };
    }
  }

  /**
   * Get all departments user can create findings for
   */
  async getUserAllowedDepartments(auditId: string, userId: string): Promise<string[]> {
    const scopes = await this.getUserChecklistScope(auditId, userId);
    const departments = new Set<string>();
    
    scopes.forEach(scope => {
      if (scope.canCreate) {
        scope.departments.forEach(dept => departments.add(dept));
      }
    });
    
    return Array.from(departments);
  }

  /**
   * Get all checklists user is assigned to
   */
  async getUserAssignedChecklists(auditId: string, userId: string): Promise<string[]> {
    const scopes = await this.getUserChecklistScope(auditId, userId);
    return scopes.map(scope => scope.checklistId);
  }

  /**
   * Check if user can create findings for a specific department
   */
  async canCreateFindingsForDepartment(auditId: string, userId: string, department: string): Promise<boolean> {
    console.log('🔒 Checking if user can create findings:', { auditId, userId, department });
    
    if (!userId) {
      console.error('❌ User ID is undefined or null');
      return false;
    }
    
    const scopes = await this.getUserChecklistScope(auditId, userId);
    
    const canCreate = scopes.some(scope => 
      scope.canCreate && scope.departments.includes(department)
    );
    
    console.log('🔒 Can create findings result:', { canCreate, scopes });
    
    return canCreate;
  }

  /**
   * Check if user can view findings for a specific department
   */
  async canViewFindingsForDepartment(auditId: string, userId: string, department: string): Promise<boolean> {
    const scopes = await this.getUserChecklistScope(auditId, userId);
    
    return scopes.some(scope => 
      scope.canView && scope.departments.includes(department)
    );
  }

  /**
   * Clear cache for a specific user/audit combination
   */
  clearCache(auditId: string, userId: string): void {
    const cacheKey = `${auditId}-${userId}`;
    this.userScopeCache.delete(cacheKey);
    this.cacheExpiry.delete(cacheKey);
    console.log('🔒 Cleared cache for:', cacheKey);
  }

  /**
   * Clear all cache
   */
  clearAllCache(): void {
    this.userScopeCache.clear();
    this.cacheExpiry.clear();
    console.log('🔒 Cleared all findings security cache');
  }
}

export const findingsSecurityService = new FindingsSecurityService(); 
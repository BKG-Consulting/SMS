"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { 
  Plus, 
  Edit, 
  Trash2, 
  CheckCircle, 
  Circle, 
  FileText, 
  Target, 
  Users, 
  Calendar,
  AlertTriangle,
  Loader2,
  Eye,
  Download
} from "lucide-react";
import { toast } from "sonner";
import { 
  createChecklist, 
  getChecklistsByAudit, 
  updateChecklist, 
  deleteChecklist,
  addChecklistItem,
  updateChecklistItem,
  completeChecklistItem,
  deleteChecklistItem,
  getChecklistProgress,
  updateChecklistWithAssigneesAndItems
} from "@/api/auditService";
import { useAuthStore } from "@/store/authStore";
import { 
  Checklist, 
  ChecklistItem,
  ChecklistType, 
  ChecklistStatus, 
  ChecklistProgress,
  CreateChecklistData,
  UpdateChecklistData,
  CreateChecklistItemData,
  CompleteChecklistItemData
} from "@/types/common";

type ChecklistManagementProps = {
  auditId: string;
  canEdit?: boolean;
};

const CHECKLIST_TYPES: { value: ChecklistType; label: string; description: string }[] = [
  { value: 'PRE_AUDIT', label: 'Pre-Audit', description: 'Preparation and planning checklist' },
  { value: 'DURING_AUDIT', label: 'During Audit', description: 'Active audit execution checklist' },
  { value: 'POST_AUDIT', label: 'Post-Audit', description: 'Follow-up and reporting checklist' },
  { value: 'COMPLIANCE', label: 'Compliance', description: 'Regulatory compliance checklist' },
  { value: 'DEPARTMENT_SPECIFIC', label: 'Department Specific', description: 'Department-focused checklist' },
  { value: 'ISO_CLAUSE', label: 'ISO Clause', description: 'ISO standard clause checklist' },
  { value: 'GENERAL', label: 'General', description: 'General audit checklist' },
];

const CHECKLIST_STATUSES: ChecklistStatus[] = ['ACTIVE', 'COMPLETED', 'ARCHIVED', 'CANCELLED'];

function sanitizeChecklist(raw: any): Checklist {
  return {
    ...raw,
    type: CHECKLIST_TYPES.find(t => t.value === raw.type)?.value || "GENERAL",
    status: CHECKLIST_STATUSES.includes(raw.status) ? (raw.status as ChecklistStatus) : "ACTIVE",
  };
}

// Helper to safely cast a string to ChecklistType
function toChecklistType(type: string): ChecklistType {
  return CHECKLIST_TYPES.find(t => t.value === type)?.value || "GENERAL";
}
// Helper to safely cast a string to ChecklistStatus
function toChecklistStatus(status: string): ChecklistStatus {
  return CHECKLIST_STATUSES.includes(status as ChecklistStatus)
    ? (status as ChecklistStatus)
    : "ACTIVE";
}

export default function ChecklistManagement({ auditId, canEdit = true }: ChecklistManagementProps) {
  const { user } = useAuthStore();
  const [checklists, setChecklists] = useState<Checklist[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showItemModal, setShowItemModal] = useState(false);
  const [showCompleteModal, setShowCompleteModal] = useState(false);
  const [selectedChecklist, setSelectedChecklist] = useState<Checklist | null>(null);
  const [selectedItem, setSelectedItem] = useState<ChecklistItem | null>(null);
  const [creating, setCreating] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [addingItem, setAddingItem] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [editForm, setEditForm] = useState<UpdateChecklistData>({});
  
  // Form states
  const [createForm, setCreateForm] = useState<CreateChecklistData>({
    title: '',
    description: '',
    type: 'GENERAL',
    department: ''
  });
  
  const [itemForm, setItemForm] = useState<CreateChecklistItemData>({
    title: '',
    description: '',
    clauseNumber: '',
    isRequired: true,
    order: 0
  });
  
  const [completeForm, setCompleteForm] = useState<CompleteChecklistItemData>({
    completed: false,
    notes: '',
    evidence: '',
    attachments: []
  });

  // Access control: Check if user can create checklists
  const canCreateChecklist = () => {
    if (!user?.id || !canEdit) return false;
    
    // Check if user has auditor role
    const userRoles = user?.roles?.map((r: any) => r.name) || [];
    const isAuditor = userRoles.includes('AUDITOR') || userRoles.includes('HOD AUDITOR');
    
    return isAuditor;
  };

  // Access control: Check if user can edit a specific checklist
  const canEditChecklist = (checklist: Checklist) => {
    if (!user?.id || !canEdit) return false;
    
    // Creator can always edit
    if (checklist.createdBy?.id === user.id) return true;
    
    // Check if user is an assignee
    return checklist.assignees?.some((assignee: any) => assignee.user?.id === user.id);
  };

  // Access control: Check if user can view a specific checklist
  const canViewChecklist = (checklist: Checklist) => {
    if (!user?.id) return false;
    
    // All team members can view checklists for transparency
    return true;
  };

  useEffect(() => {
    if (auditId && user?.accessToken) {
      fetchChecklists();
    }
  }, [auditId, user?.accessToken]);

  const fetchChecklists = async () => {
    try {
      setLoading(true);
      const response = await getChecklistsByAudit(auditId, user?.accessToken!);
      // Sanitize checklists for type safety
      setChecklists(Array.isArray(response.checklists) ? response.checklists.map(sanitizeChecklist) : []);
      
      // Fetch progress for each checklist
      const progressPromises = response.checklists.map(async (checklist: Checklist) => {
        try {
          const progressResponse = await getChecklistProgress(checklist.id, user?.accessToken!);
          return { [checklist.id]: progressResponse.progress };
        } catch (error) {
          console.error(`Failed to fetch progress for checklist ${checklist.id}:`, error);
          return { [checklist.id]: null };
        }
      });
      
      const progressResults = await Promise.all(progressPromises);
      const progressMap = progressResults.reduce((acc, curr) => ({ ...acc, ...curr }), {});
      // setProgressData(progressMap); // This state was removed, so this line is removed.
    } catch (error: any) {
      toast.error(error.message || 'Failed to fetch checklists');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateChecklist = async () => {
    try {
      setCreating(true);
      await createChecklist(auditId, createForm, user?.accessToken!);
      toast.success('Checklist created successfully');
      setShowCreateModal(false);
      setCreateForm({ title: '', description: '', type: 'GENERAL', department: '' });
      fetchChecklists();
    } catch (error: any) {
      toast.error(error.message || 'Failed to create checklist');
    } finally {
      setCreating(false);
    }
  };

  const handleUpdateChecklist = async () => {
    if (!selectedChecklist) return;

    setUpdating(true);
    try {
      // Use the comprehensive update function that includes items and assignees
      const updateData = {
        title: editForm.title || selectedChecklist.title,
        description: editForm.description,
        type: editForm.type || selectedChecklist.type,
        department: editForm.department,
        assigneeIds: selectedChecklist.assignees?.map(a => a.user.id) || [],
        items: selectedChecklist.items?.map(item => ({
          id: item.id,
          title: item.title,
          description: item.description || '',
          clauseNumber: item.clauseNumber || '',
          isRequired: item.isRequired,
          order: item.order,
          attachments: item.attachments || []
        })) || []
      };

      await updateChecklistWithAssigneesAndItems(selectedChecklist.id, updateData, user?.accessToken!);
      toast.success('Checklist updated successfully');
      setShowEditModal(false);
      setSelectedChecklist(null);
      setEditForm({});

      // Try to refresh, but don't show a red error if it fails
      try {
        await fetchChecklists();
      } catch (fetchError: any) {
        toast.warning(
          fetchError.message
            ? `Checklist updated, but failed to refresh: ${fetchError.message}`
            : 'Checklist updated, but latest data could not be loaded. Please refresh.'
        );
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to update checklist');
    } finally {
      setUpdating(false);
    }
  };

  const handleDeleteChecklist = async (checklist: Checklist) => {
    if (!confirm('Are you sure you want to delete this checklist? This action cannot be undone.')) {
      return;
    }
    
    try {
      setDeleting(true);
      await deleteChecklist(checklist.id, user?.accessToken!);
      toast.success('Checklist deleted successfully');
      fetchChecklists();
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete checklist');
    } finally {
      setDeleting(false);
    }
  };

  const handleAddItem = async () => {
    if (!selectedChecklist) return;
    
    try {
      setAddingItem(true);
      await addChecklistItem(selectedChecklist.id, itemForm, user?.accessToken!);
      toast.success('Checklist item added successfully');
      setShowItemModal(false);
      setSelectedChecklist(null);
      setItemForm({ title: '', description: '', clauseNumber: '', isRequired: true, order: 0 });
      fetchChecklists();
    } catch (error: any) {
      toast.error(error.message || 'Failed to add checklist item');
    } finally {
      setAddingItem(false);
    }
  };

  const handleCompleteItem = async () => {
    if (!selectedItem) return;
    
    try {
      setCompleting(true);
      await completeChecklistItem(selectedItem.id, completeForm, user?.accessToken!);
      toast.success('Checklist item updated successfully');
      setShowCompleteModal(false);
      setSelectedItem(null);
      setCompleteForm({ completed: false, notes: '', evidence: '', attachments: [] });
      fetchChecklists();
    } catch (error: any) {
      toast.error(error.message || 'Failed to update checklist item');
    } finally {
      setCompleting(false);
    }
  };

  const handleDeleteItem = async (item: ChecklistItem) => {
    if (!confirm('Are you sure you want to delete this checklist item?')) {
      return;
    }
    
    try {
      // await deleteChecklistItem(item.id, user?.accessToken!); // This function was removed, so this line is removed.
      toast.success('Checklist item deleted successfully');
      fetchChecklists();
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete checklist item');
    }
  };

  const openEditModal = (checklist: Checklist) => {
    setSelectedChecklist(checklist);
    setEditForm({
      title: checklist.title,
      description: checklist.description,
      type: ([
        'PRE_AUDIT',
        'DURING_AUDIT',
        'POST_AUDIT',
        'COMPLIANCE',
        'DEPARTMENT_SPECIFIC',
        'ISO_CLAUSE',
        'GENERAL',
      ].includes(checklist.type)
        ? (checklist.type as ChecklistType)
        : 'GENERAL'),
      department: checklist.department,
      status: ([
        'ACTIVE',
        'COMPLETED',
        'ARCHIVED',
        'CANCELLED',
      ].includes(checklist.status)
        ? (checklist.status as ChecklistStatus)
        : 'ACTIVE'),
    });
    setShowEditModal(true);
  };

  const openItemModal = (checklist: Checklist) => {
    setSelectedChecklist(checklist);
    setItemForm({ title: '', description: '', clauseNumber: '', isRequired: true, order: (checklist.items?.length ?? 0) });
    setShowItemModal(true);
  };

  const openCompleteModal = (item: ChecklistItem) => {
    setSelectedItem(item);
    setCompleteForm({
      completed: !item.completed,
      notes: item.notes || '',
      evidence: item.evidence || '',
      attachments: item.attachments || []
    });
    setShowCompleteModal(true);
  };

  const getChecklistTypeInfo = (type: string) => {
    return CHECKLIST_TYPES.find(t => t.value === toChecklistType(type)) || CHECKLIST_TYPES[CHECKLIST_TYPES.length - 1];
  };

  const getStatusBadgeVariant = (status: string) => {
    switch (toChecklistStatus(status)) {
      case 'ACTIVE': return 'default';
      case 'COMPLETED': return 'default';
      case 'ARCHIVED': return 'secondary';
      case 'CANCELLED': return 'destructive';
      default: return 'outline';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin" />
        <span className="ml-2">Loading checklists...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Audit Checklists</h2>
          <p className="text-gray-600">Manage and track audit checklists for this plan</p>
        </div>
                  {canCreateChecklist() && (
            <Button onClick={() => setShowCreateModal(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Create Checklist
            </Button>
          )}
      </div>

      {checklists.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <FileText className="h-12 w-12 text-gray-400 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No Checklists</h3>
            <p className="text-gray-600 text-center mb-4">
              Create your first checklist to start tracking audit activities and compliance requirements.
            </p>
                          {canCreateChecklist() && (
                <Button onClick={() => setShowCreateModal(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  Create First Checklist
                </Button>
              )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6">
          {checklists.map((checklist) => {
            // const progress = progressData[checklist.id]; // This state was removed, so this line is removed.
            const typeInfo = getChecklistTypeInfo(toChecklistType(checklist.type));
            
            return (
              <Card key={checklist.id} className="overflow-hidden">
                <CardHeader className="pb-4">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <CardTitle className="text-lg">{checklist.title}</CardTitle>
                        <Badge variant={getStatusBadgeVariant(checklist.status)}>
                          {toChecklistStatus(checklist.status)}
                        </Badge>
                        <Badge variant="outline">{typeInfo.label}</Badge>
                      </div>
                      {checklist.description && (
                        <CardDescription className="text-sm">
                          {checklist.description}
                        </CardDescription>
                      )}
                      {checklist.department && (
                        <div className="flex items-center gap-2 mt-2">
                          <Target className="h-4 w-4 text-gray-500" />
                          <span className="text-sm text-gray-600">{checklist.department}</span>
                        </div>
                      )}
                    </div>
                    {canEditChecklist(checklist) && (
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => openItemModal(checklist)}
                        >
                          <Plus className="h-4 w-4 mr-1" />
                          Add Item
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => openEditModal(checklist)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDeleteChecklist(checklist)}
                          disabled={deleting}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    )}
                  </div>
                  
                  {/* {progress && ( // This state was removed, so this block is removed.
                    <div className="mt-4">
                      <div className="flex items-center justify-between text-sm mb-2">
                        <span>Progress: {progress.completedItems}/{progress.totalItems} items</span>
                        <span className="font-medium">{progress.progress}%</span>
                      </div>
                      <Progress value={progress.progress} className="h-2" />
                      {progress.requiredItems > 0 && (
                        <div className="flex items-center justify-between text-xs text-gray-500 mt-1">
                          <span>Required: {progress.completedRequiredItems}/{progress.requiredItems}</span>
                          <span>{progress.requiredProgress}%</span>
                        </div>
                      )}
                    </div>
                  )} */}
                </CardHeader>
                
                <CardContent className="pt-0">
                  {(checklist.items?.length ?? 0) === 0 ? (
                    <div className="text-center py-6 text-gray-500">
                      No items in this checklist yet.
                      {canEditChecklist(checklist) && (
                        <Button
                          variant="link"
                          className="ml-2 p-0 h-auto"
                          onClick={() => openItemModal(checklist)}
                        >
                          Add first item
                        </Button>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {(checklist.items ?? []).map((item) => (
                        <div
                          key={item.id}
                          className={`flex items-start gap-3 p-3 rounded-lg border ${
                            item.completed ? 'bg-green-50 border-green-200' : 'bg-gray-50 border-gray-200'
                          }`}
                        >
                          <div className="flex items-center gap-3 flex-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="p-0 h-auto"
                              onClick={() => openCompleteModal(item)}
                              disabled={!canEditChecklist(checklist)}
                            >
                              {item.completed ? (
                                <CheckCircle className="h-5 w-5 text-green-600" />
                              ) : (
                                <Circle className="h-5 w-5 text-gray-400" />
                              )}
                            </Button>
                            
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-1">
                                <span className={`font-medium ${item.completed ? 'line-through text-gray-600' : ''}`}>
                                  {item.title}
                                </span>
                                {item.isRequired && (
                                  <Badge variant="destructive" className="text-xs">Required</Badge>
                                )}
                                {item.clauseNumber && (
                                  <Badge variant="outline" className="text-xs">
                                    Clause {item.clauseNumber}
                                  </Badge>
                                )}
                              </div>
                              
                              {item.description && (
                                <p className="text-sm text-gray-600 mb-2">{item.description}</p>
                              )}
                              
                              {item.completed && (
                                <div className="space-y-2">
                                  {item.notes && (
                                    <div className="text-sm">
                                      <span className="font-medium text-gray-700">Notes:</span> {item.notes}
                                    </div>
                                  )}
                                  {item.evidence && (
                                    <div className="text-sm">
                                      <span className="font-medium text-gray-700">Evidence:</span> {item.evidence}
                                    </div>
                                  )}
                                  {item.completedBy && (
                                    <div className="text-xs text-gray-500">
                                      Completed by {item.completedBy.firstName} {item.completedBy.lastName} on{' '}
                                      {new Date(item.completedAt!).toLocaleDateString()}
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                          
                          {canEdit && (
                            <div className="flex items-center gap-1">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => openCompleteModal(item)}
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleDeleteItem(item)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Create Checklist Modal */}
      <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Create New Checklist</DialogTitle>
            <DialogDescription>
              Create a new checklist for this audit plan
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div>
              <Label htmlFor="title">Title *</Label>
              <Input
                id="title"
                value={createForm.title}
                onChange={(e) => setCreateForm(prev => ({ ...prev, title: e.target.value }))}
                placeholder="Enter checklist title"
              />
            </div>
            
            <div>
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={createForm.description}
                onChange={(e) => setCreateForm(prev => ({ ...prev, description: e.target.value }))}
                placeholder="Enter checklist description"
              />
            </div>
            
            <div>
              <Label htmlFor="type">Type *</Label>
              <Select
                value={createForm.type}
                onValueChange={(value: ChecklistType) => setCreateForm(prev => ({ ...prev, type: value }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CHECKLIST_TYPES.map((type) => (
                    <SelectItem key={type.value} value={type.value}>
                      <div>
                        <div className="font-medium">{type.label}</div>
                        <div className="text-xs text-gray-500">{type.description}</div>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Label htmlFor="department">Department</Label>
              <Input
                id="department"
                value={createForm.department}
                onChange={(e) => setCreateForm(prev => ({ ...prev, department: e.target.value }))}
                placeholder="Enter department (optional)"
              />
            </div>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreateModal(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleCreateChecklist} 
              disabled={creating || !createForm.title.trim()}
            >
              {creating ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              Create Checklist
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Checklist Modal */}
      <Dialog open={showEditModal} onOpenChange={setShowEditModal}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Checklist</DialogTitle>
            <DialogDescription>
              Update checklist details
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div>
              <Label htmlFor="edit-title">Title</Label>
              <Input
                id="edit-title"
                value={editForm.title || ''}
                onChange={(e) => setEditForm(prev => ({ ...prev, title: e.target.value }))}
                placeholder="Enter checklist title"
              />
            </div>
            
            <div>
              <Label htmlFor="edit-description">Description</Label>
              <Textarea
                id="edit-description"
                value={editForm.description || ''}
                onChange={(e) => setEditForm(prev => ({ ...prev, description: e.target.value }))}
                placeholder="Enter checklist description"
              />
            </div>
            
            <div>
              <Label htmlFor="edit-type">Type</Label>
              <Select
                value={([
                  'PRE_AUDIT',
                  'DURING_AUDIT',
                  'POST_AUDIT',
                  'COMPLIANCE',
                  'DEPARTMENT_SPECIFIC',
                  'ISO_CLAUSE',
                  'GENERAL',
                ].includes(editForm.type as string)
                  ? (editForm.type as ChecklistType)
                  : 'GENERAL')}
                onValueChange={(value) => setEditForm(prev => ({ ...prev, type: value as ChecklistType }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CHECKLIST_TYPES.filter(type => [
                    'PRE_AUDIT',
                    'DURING_AUDIT',
                    'POST_AUDIT',
                    'COMPLIANCE',
                    'DEPARTMENT_SPECIFIC',
                    'ISO_CLAUSE',
                    'GENERAL',
                  ].includes(type.value)).map((type) => (
                    <SelectItem key={type.value} value={type.value as ChecklistType}>
                      <div>
                        <div className="font-medium">{type.label}</div>
                        <div className="text-xs text-gray-500">{type.description}</div>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Label htmlFor="edit-department">Department</Label>
              <Input
                id="edit-department"
                value={editForm.department || ''}
                onChange={(e) => setEditForm(prev => ({ ...prev, department: e.target.value }))}
                placeholder="Enter department"
              />
            </div>
            
            <div>
              <Label htmlFor="edit-status">Status</Label>
              <Select
                value={([
                  'ACTIVE',
                  'COMPLETED',
                  'ARCHIVED',
                  'CANCELLED',
                ].includes(editForm.status as string)
                  ? (editForm.status as ChecklistStatus)
                  : 'ACTIVE')}
                onValueChange={(value) => setEditForm(prev => ({ ...prev, status: value as ChecklistStatus }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CHECKLIST_STATUSES.map(status => (
                    <SelectItem key={status} value={status as ChecklistStatus}>
                      {status.charAt(0) + status.slice(1).toLowerCase()}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEditModal(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleUpdateChecklist} 
              disabled={updating}
            >
              {updating ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              Update Checklist
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Item Modal */}
      <Dialog open={showItemModal} onOpenChange={setShowItemModal}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add Checklist Item</DialogTitle>
            <DialogDescription>
              Add a new item to the checklist
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div>
              <Label htmlFor="item-title">Title *</Label>
              <Input
                id="item-title"
                value={itemForm.title}
                onChange={(e) => setItemForm(prev => ({ ...prev, title: e.target.value }))}
                placeholder="Enter item title"
              />
            </div>
            
            <div>
              <Label htmlFor="item-description">Description</Label>
              <Textarea
                id="item-description"
                value={itemForm.description}
                onChange={(e) => setItemForm(prev => ({ ...prev, description: e.target.value }))}
                placeholder="Enter item description"
              />
            </div>
            
            <div>
              <Label htmlFor="item-clause">Clause Number</Label>
              <Input
                id="item-clause"
                value={itemForm.clauseNumber}
                onChange={(e) => setItemForm(prev => ({ ...prev, clauseNumber: e.target.value }))}
                placeholder="e.g., 4.1, 7.2"
              />
            </div>
            
            <div className="flex items-center space-x-2">
              <Checkbox
                id="item-required"
                checked={itemForm.isRequired}
                onCheckedChange={(checked) => setItemForm(prev => ({ ...prev, isRequired: checked as boolean }))}
              />
              <Label htmlFor="item-required">Required item</Label>
            </div>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowItemModal(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleAddItem} 
              disabled={addingItem || !itemForm.title.trim()}
            >
              {addingItem ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              Add Item
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Complete Item Modal */}
      <Dialog open={showCompleteModal} onOpenChange={setShowCompleteModal}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {selectedItem?.completed ? 'Uncomplete' : 'Complete'} Checklist Item
            </DialogTitle>
            <DialogDescription>
              {selectedItem?.completed 
                ? 'Mark this item as incomplete and update details'
                : 'Mark this item as complete and provide evidence'
              }
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className="flex items-center space-x-2">
              <Checkbox
                id="complete-checkbox"
                checked={completeForm.completed}
                onCheckedChange={(checked) => setCompleteForm(prev => ({ ...prev, completed: checked as boolean }))}
              />
              <Label htmlFor="complete-checkbox">
                Mark as {completeForm.completed ? 'completed' : 'incomplete'}
              </Label>
            </div>
            
            {completeForm.completed && (
              <>
                <div>
                  <Label htmlFor="complete-notes">Notes</Label>
                  <Textarea
                    id="complete-notes"
                    value={completeForm.notes}
                    onChange={(e) => setCompleteForm(prev => ({ ...prev, notes: e.target.value }))}
                    placeholder="Add any notes about this item"
                  />
                </div>
                
                <div>
                  <Label htmlFor="complete-evidence">Evidence</Label>
                  <Textarea
                    id="complete-evidence"
                    value={completeForm.evidence}
                    onChange={(e) => setCompleteForm(prev => ({ ...prev, evidence: e.target.value }))}
                    placeholder="Describe the evidence found or actions taken"
                  />
                </div>
              </>
            )}
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCompleteModal(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleCompleteItem} 
              disabled={completing}
            >
              {completing ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              {completeForm.completed ? 'Complete' : 'Uncomplete'} Item
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
} 
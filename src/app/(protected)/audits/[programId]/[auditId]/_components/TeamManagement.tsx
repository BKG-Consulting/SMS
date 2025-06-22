"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { auditProgramService } from "@/api/auditProgramService";
import { Users, UserPlus, Trash2, Crown, Loader2 } from "lucide-react";
import { Combobox } from "@/components/ui/combobox";
import { userService, User } from "@/api/userService";

interface TeamManagementProps {
  audit: any;
  onUpdate: () => Promise<void>;
  canEdit: boolean;
}

export default function TeamManagement({ audit, onUpdate, canEdit }: TeamManagementProps) {
  const [teamLeader, setTeamLeader] = useState<User | null>(null);
  const [teamMembers, setTeamMembers] = useState<User[]>([]);
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [isLoadingUsers, setIsLoadingUsers] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);

  useEffect(() => {
    const fetchUsersAndTeam = async () => {
      try {
        setIsLoadingUsers(true);
        const usersResponse = await userService.getUsers();
        setAllUsers(usersResponse.users);

        if (audit.teamLeader) {
          setTeamLeader(audit.teamLeader);
        }
        if (audit.teamMembers) {
          setTeamMembers(audit.teamMembers.map((tm: any) => tm.user));
        }
      } catch (error) {
        console.error("Error fetching users:", error);
        toast.error("Failed to load user data.");
      } finally {
        setIsLoadingUsers(false);
      }
    };

    fetchUsersAndTeam();
  }, [audit]);
  
  const availableUsersForAdding = allUsers.filter(
    u => u.id !== teamLeader?.id && !teamMembers.some(tm => tm.id === u.id)
  );

  const handleAssignTeamLeader = async (userId: string) => {
    try {
      setIsUpdating(true);
      await auditProgramService.assignTeamLeader(audit.id, userId);
      toast.success("Team leader assigned successfully.");
      await onUpdate();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to assign team leader.");
    } finally {
      setIsUpdating(false);
    }
  };
  
  const handleAddTeamMember = async (userId: string) => {
    try {
        setIsUpdating(true);
        await auditProgramService.addTeamMember(audit.id, userId);
        toast.success("Team member added successfully.");
        await onUpdate();
    } catch (error: any)        {
        toast.error(error.response?.data?.message || "Failed to add team member.");
    } finally {
        setIsUpdating(false);
    }
  };
  
  const handleRemoveTeamMember = async (userId: string) => {
    try {
        setIsUpdating(true);
        await auditProgramService.removeTeamMember(audit.id, userId);
        toast.success("Team member removed successfully.");
        await onUpdate();
    } catch (error: any) {
        toast.error(error.response?.data?.message || "Failed to remove team member.");
    } finally {
        setIsUpdating(false);
    }
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {/* Team Leader Management */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Crown className="h-5 w-5 text-yellow-500" />Team Leader</CardTitle>
          <CardDescription>Assign a single team leader for this audit.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {isLoadingUsers ? (
            <Loader2 className="h-6 w-6 animate-spin" />
          ) : (
            <>
              {teamLeader ? (
                <div className="flex items-center justify-between p-2 border rounded-md">
                  <span>{teamLeader.firstName} {teamLeader.lastName}</span>
                  {canEdit && <Button variant="ghost" size="sm" onClick={() => setTeamLeader(null)}><Trash2 className="h-4 w-4" /></Button>}
                </div>
              ) : (
                 canEdit && (
                    <Combobox
                        options={allUsers.map(u => ({ value: u.id, label: `${u.firstName} ${u.lastName}` }))}
                        onSelect={handleAssignTeamLeader}
                        placeholder="Select a Team Leader..."
                        searchPlaceholder="Search users..."
                        disabled={isUpdating}
                    />
                 )
              )}
            </>
          )}
        </CardContent>
      </Card>

      {/* Team Members Management */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Users className="h-5 w-5" />Team Members</CardTitle>
          <CardDescription>Add or remove team members.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {isLoadingUsers ? (
             <Loader2 className="h-6 w-6 animate-spin" />
          ) : (
            <div className="space-y-2">
                {teamMembers.map(member => (
                    <div key={member.id} className="flex items-center justify-between p-2 border rounded-md">
                        <span>{member.firstName} {member.lastName}</span>
                        {canEdit && (
                            <Button variant="ghost" size="sm" onClick={() => handleRemoveTeamMember(member.id)} disabled={isUpdating}>
                                <Trash2 className="h-4 w-4" />
                            </Button>
                        )}
                    </div>
                ))}
                
                {canEdit && (
                    <div className="pt-2">
                        <Combobox
                            options={availableUsersForAdding.map(u => ({ value: u.id, label: `${u.firstName} ${u.lastName}` }))}
                            onSelect={handleAddTeamMember}
                            placeholder="Add a team member..."
                            searchPlaceholder="Search users..."
                            disabled={isUpdating}
                        />
                    </div>
                )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
} 
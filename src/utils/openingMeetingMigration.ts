/**
 * Opening Meeting Migration Utility
 * Helps migrate existing opening meetings from old system to new system
 */

export interface OldOpeningMeeting {
  id: string;
  auditId: string;
  scheduledAt: string;
  createdById: string;
  notes?: string;
  status: 'UPCOMING' | 'ACTIVE' | 'COMPLETED';
  archived: boolean;
  type: 'OPENING';
  venue?: string;
  agendas: Array<{
    id: string;
    agendaText: string;
    order: number;
    discussed: boolean;
    notes?: string;
  }>;
  attendances: Array<{
    id: string;
    userId: string;
    present: boolean;
    remarks?: string;
  }>;
  audit: {
    id: string;
    auditNo: number;
    type: string;
    auditProgram: {
      id: string;
      title: string;
    };
  };
  createdBy: {
    id: string;
    firstName: string;
    lastName: string;
  };
}

/**
 * Migrate an existing opening meeting to the new system
 */
export async function migrateOpeningMeeting(
  oldMeeting: OldOpeningMeeting,
  accessToken: string
): Promise<{ success: boolean; newMeetingId?: string; error?: string }> {
  try {
    // Check if opening meeting already exists in new system
    const checkResponse = await fetch(`/api/audits/${oldMeeting.auditId}/opening-meeting`, {
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
    });

    if (checkResponse.ok) {
      return { 
        success: false, 
        error: 'Opening meeting already exists in new system' 
      };
    }

    // Create new opening meeting with existing data
    const migrationData = {
      scheduledAtLocal: new Date(oldMeeting.scheduledAt).toISOString().slice(0, 16),
      timeZone: 'Africa/Nairobi', // Default timezone
      venue: oldMeeting.venue || null,
      notes: oldMeeting.notes || null,
      attendance: oldMeeting.attendances.map(att => ({
        userId: att.userId,
        present: att.present,
        remarks: att.remarks
      }))
    };

    const createResponse = await fetch(`/api/audits/${oldMeeting.auditId}/opening-meetings`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(migrationData),
    });

    if (!createResponse.ok) {
      const errorData = await createResponse.json();
      throw new Error(errorData.message || 'Failed to create new opening meeting');
    }

    const result = await createResponse.json();
    const newMeetingId = result.meeting.id;

    // Update agenda items to match the old meeting's discussion status
    if (oldMeeting.agendas.length > 0) {
      const agendaUpdates = oldMeeting.agendas.map(agenda => ({
        agendaId: agenda.id,
        discussed: agenda.discussed,
        notes: agenda.notes
      }));

      // Update each agenda item
      for (const agendaUpdate of agendaUpdates) {
        await fetch(`/api/opening-meetings/agenda/${agendaUpdate.agendaId}`, {
          method: 'PUT',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            discussed: agendaUpdate.discussed,
            notes: agendaUpdate.notes
          }),
        });
      }
    }

    // Update meeting status if needed
    if (oldMeeting.status !== 'UPCOMING') {
      const statusEndpoint = oldMeeting.status === 'COMPLETED' 
        ? `/api/opening-meetings/${newMeetingId}/complete`
        : `/api/opening-meetings/${newMeetingId}/start`;

      await fetch(statusEndpoint, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
      });
    }

    return { 
      success: true, 
      newMeetingId 
    };

  } catch (error: any) {
    console.error('Migration error:', error);
    return { 
      success: false, 
      error: error.message || 'Migration failed' 
    };
  }
}

/**
 * Check if an opening meeting should be migrated
 */
export function shouldMigrateOpeningMeeting(meeting: any): boolean {
  return (
    meeting.type === 'OPENING' &&
    !meeting.archived &&
    meeting.status !== 'COMPLETED'
  );
}

/**
 * Get migration status for an opening meeting
 */
export async function getMigrationStatus(
  auditId: string,
  accessToken: string
): Promise<{ 
  existsInNewSystem: boolean; 
  existsInOldSystem: boolean; 
  needsMigration: boolean;
  oldMeetingId?: string;
  newMeetingId?: string;
}> {
  try {
    // Check new system
    const newSystemResponse = await fetch(`/api/audits/${auditId}/opening-meeting`, {
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
    });

    const existsInNewSystem = newSystemResponse.ok;
    let newMeetingId: string | undefined;

    if (existsInNewSystem) {
      const newMeetingData = await newSystemResponse.json();
      newMeetingId = newMeetingData.meeting.id;
    }

    // Check old system (this would need to be implemented in the backend)
    // For now, we'll assume it exists if we can't find it in the new system
    const existsInOldSystem = !existsInNewSystem;
    const needsMigration = existsInOldSystem && !existsInNewSystem;

    return {
      existsInNewSystem,
      existsInOldSystem,
      needsMigration,
      newMeetingId
    };

  } catch (error) {
    console.error('Error checking migration status:', error);
    return {
      existsInNewSystem: false,
      existsInOldSystem: true,
      needsMigration: true
    };
  }
} 
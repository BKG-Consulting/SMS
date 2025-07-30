# Unified Meeting Management System

## Overview

The Unified Meeting Management System is a complete redesign that treats each meeting as an independent entity, eliminating state bleeding issues and complex state management concerns. This system provides a clean, robust, and scalable approach to handling all types of audit meetings with their specific requirements.

## Meeting Types and Their Specific Logic

### 1. **Planning Meeting**
- **Attendees**: All audit team members (auto-selected)
- **Agendas**: Custom agendas created by team leader
- **Logic**: Straightforward team planning with custom agenda items

### 2. **Opening Meeting**
- **Attendees**: Auditors only (filtered from tenant users)
- **Agendas**: Predefined list of 13 standard opening meeting agendas
- **Logic**: Mark attendance and mark predefined agendas as discussed/not discussed

### 3. **Closing Meeting**
- **Attendees**: Auditors only (filtered from tenant users)
- **Agendas**: Predefined list of 10 standard closing meeting agendas
- **Logic**: Mark attendance and mark predefined agendas as discussed/not discussed

### 4. **Management Review Meeting**
- **Attendees**: Management representatives (filtered by role)
- **Agendas**: Predefined list of 10 management review minutes
- **Logic**: Unique UI with rich text editor for each agenda item, invitation phase

## Predefined Agendas

### Opening Meeting Agendas
1. Introduction and registration
2. Confirmation of Audit Objectives, Scope & Criteria
3. Confirmation of the Audit plan
4. Methods and procedures to be used to conduct the audit
5. Confirmation of the formal Communication channels
6. Confirmation of language to be used during the audit
7. Confirmation that during the audit, the auditee shall be kept informed of Progress
8. Confirmation of Resources required
9. Confirmation of matters relating to Confidentiality
10. Confirmation of the relevant work safety, emergency and Safety of the Auditors
11. Confirmation of the Availability of guides, including stating their roles and responsibilities
12. Method of Reporting of the findings including grading of non conformities
13. Conditions under which an audit may be terminated

### Closing Meeting Agendas
1. Introduction and Registration
2. Thanking the Auditee
3. Reconfirmation audit Objectives and scope and criteria
4. Mention of principles of sampling followed in auditing
5. Presentation of the findings - summary Positives, Observation and nonconformities in detail
6. Presentation of conclusion and opinion
7. Discussion on the findings
8. Corrective action dates
9. Follow up dates
10. Reconfirmation of confidentiality

### Management Review Minutes
1. MIN 1: PRELIMINARIES
2. MIN 2: READING AND CONFIRMATION OF PREVIOUS MINUTES
3. MIN 3: MATTERS ARISING - FOLLOWUP ACTIONS FROM PREVIOUS MANAGEMENT REVIEW MEETING
4. MIN 4: REVIEW OF QUALITY POLICY AND OBJECTIVES
5. MIN 5: REVIEW OF ORGANIZATIONAL STRUCTURE AND RESOURCES
6. MIN 6: CUSTOMER FEEDBACK
7. MIN 7: STATUS OF RISK AND CORRECTIVE ACTION
8. MIN 8: CHANGES THAT COULD AFFECT THE MANAGEMENT SYSTEM
9. MIN 9: RECOMMENDATIONS FOR IMPROVEMENT
10. MIN 10: AOB

## Key Benefits

### 1. **Independent Entity Management**
- Each meeting is completely self-contained
- No shared state between different meeting types
- Eliminates state bleeding and synchronization issues

### 2. **Unified Data Structure**
- Single `Meeting` model handles all meeting types
- Consistent API endpoints for all operations
- Simplified database schema

### 3. **Clean State Management**
- Each meeting manages its own state independently
- No complex prop drilling or shared state
- Optimistic UI updates with proper error handling

### 4. **Scalable Architecture**
- Easy to add new meeting types
- Consistent patterns across all meeting operations
- Modular component structure

## Data Structure

### Core Models

#### Meeting
```typescript
interface Meeting {
  id: string;
  type: 'PLANNING' | 'OPENING' | 'CLOSING' | 'MANAGEMENT_REVIEW';
  title: string;
  description?: string;
  scheduledAt: string;
  duration?: number;
  venue?: string;
  status: 'SCHEDULED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED' | 'POSTPONED';
  notes?: string;
  createdBy: User;
  audit: Audit;
  attendances: MeetingAttendance[];
  agendas: MeetingAgenda[];
  actions: MeetingAction[];
  documents: MeetingDocument[];
}
```

#### MeetingAttendance
```typescript
interface MeetingAttendance {
  id: string;
  meetingId: string;
  userId: string;
  present: boolean;
  joinedAt?: string;
  leftAt?: string;
  remarks?: string;
  user: User;
}
```

#### MeetingAgenda
```typescript
interface MeetingAgenda {
  id: string;
  meetingId: string;
  title: string;
  description?: string;
  order: number;
  discussed: boolean;
  timeSpent?: number;
  notes?: string;
}
```

#### MeetingAction
```typescript
interface MeetingAction {
  id: string;
  meetingId: string;
  title: string;
  description?: string;
  assignedToId?: string;
  dueDate?: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  status: 'OPEN' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED' | 'OVERDUE';
  completedAt?: string;
  notes?: string;
  assignedTo?: User;
  createdBy: User;
}
```

## API Endpoints

### Base URL: `/api/meetings`

#### Meeting Management
- `POST /` - Create a new meeting
- `GET /audit/:auditId` - Get meetings by audit (with optional type filter)
- `GET /:meetingId` - Get specific meeting by ID
- `PUT /:meetingId` - Update meeting
- `DELETE /:meetingId` - Delete meeting

#### Meeting Status
- `PATCH /:meetingId/start` - Start meeting
- `PATCH /:meetingId/complete` - Complete meeting

#### Batch Operations
- `PUT /:meetingId/batch` - Batch update (attendance, agenda, notes, status)

#### Attendance Management
- `POST /:meetingId/attendance` - Add or update attendance

#### Agenda Management
- `POST /:meetingId/agenda` - Add agenda item
- `PUT /agenda/:agendaId` - Update agenda item
- `DELETE /agenda/:agendaId` - Delete agenda item

#### Action Management
- `POST /:meetingId/actions` - Add action
- `PUT /actions/:actionId` - Update action

## Frontend Components

### 1. UnifiedMeetingManager
**Location**: `src/components/meetings/UnifiedMeetingManager.tsx`

The main component that handles all meeting types independently. Features:
- 5-tab interface: Overview, Attendance, Agenda, Actions, Notes
- Real-time analytics and progress tracking
- Optimistic UI updates
- Independent state management per meeting
- Type-specific logic for different meeting types

### 2. CreateMeetingForm
**Location**: `src/components/meetings/CreateMeetingForm.tsx`

Form component for creating meetings with type-specific logic:
- Meeting type selection with descriptions
- Attendee filtering based on meeting type
- Predefined agenda preview
- Validation and error handling

### 3. MeetingPage
**Location**: `src/app/(protected)/audits/[programId]/[auditId]/meetings/[meetingId]/page.tsx`

Individual meeting page that loads and displays a specific meeting using the UnifiedMeetingManager.

### 4. MeetingsListPage
**Location**: `src/app/(protected)/audits/[programId]/[auditId]/meetings/page.tsx`

List view of all meetings for an audit, with filtering and creation capabilities.

### 5. CreateMeetingPage
**Location**: `src/app/(protected)/audits/[programId]/[auditId]/meetings/create/page.tsx`

Page for creating new meetings using the CreateMeetingForm component.

## State Management

### Independent State Per Meeting
Each meeting manages its own state independently:

```typescript
// Local state for optimistic updates
const [localAttendance, setLocalAttendance] = useState<Record<string, boolean>>({});
const [localAgendas, setLocalAgendas] = useState<any[]>([]);
const [localNotes, setLocalNotes] = useState("");
const [localActions, setLocalActions] = useState<any[]>([]);
```

### Optimistic Updates
- Immediate UI feedback for user actions
- Proper error handling with state rollback
- Batch operations for efficient updates

### No Shared State
- Each meeting component is completely isolated
- No state bleeding between different meetings
- Clean component boundaries

## Migration Strategy

### Database Migration
1. Create new unified meeting tables
2. Migrate existing planning meeting data
3. Drop old planning meeting tables
4. Update foreign key relationships

### API Migration
1. Deploy new unified meeting endpoints
2. Update frontend to use new endpoints
3. Deprecate old planning meeting endpoints
4. Remove old endpoints after migration period

### Frontend Migration
1. Replace old meeting components with UnifiedMeetingManager
2. Update routing to use new meeting structure
3. Test all meeting types thoroughly
4. Remove old meeting components

## Usage Examples

### Creating a Meeting
```typescript
const createMeeting = async () => {
  const response = await fetch('/api/meetings', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      auditId: 'audit-id',
      type: 'PLANNING',
      title: 'Planning Meeting',
      description: 'Initial planning meeting',
      scheduledAt: '2024-01-15T10:00:00Z',
      duration: 120,
      venue: 'Conference Room A'
    })
  });
};
```

### Loading a Meeting
```typescript
const loadMeeting = async (meetingId: string) => {
  const response = await fetch(`/api/meetings/${meetingId}`, {
    headers: {
      'Authorization': `Bearer ${accessToken}`
    }
  });
  const data = await response.json();
  return data.data;
};
```

### Batch Update
```typescript
const batchUpdate = async (meetingId: string, updates: any) => {
  const response = await fetch(`/api/meetings/${meetingId}/batch`, {
    method: 'PUT',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(updates)
  });
};
```

## Benefits Over Previous System

### 1. **Eliminated State Bleeding**
- No more shared state between tabs
- Each meeting is completely independent
- Clean component boundaries

### 2. **Simplified State Management**
- No complex prop drilling
- Independent state per meeting
- Optimistic updates with proper error handling

### 3. **Better Performance**
- Lazy loading of meeting data
- Efficient batch operations
- Reduced unnecessary re-renders

### 4. **Improved Maintainability**
- Consistent patterns across all meeting types
- Modular component structure
- Clear separation of concerns

### 5. **Enhanced User Experience**
- Immediate UI feedback
- Better error handling
- Consistent interface across meeting types

## Future Enhancements

### 1. **Meeting Templates**
- Pre-defined templates for different meeting types
- Quick meeting creation with standard agendas

### 2. **Advanced Analytics**
- Meeting effectiveness metrics
- Attendance trends
- Action completion rates

### 3. **Integration Features**
- Calendar integration
- Email notifications
- Document attachments

### 4. **Mobile Support**
- Responsive design
- Mobile-optimized interface
- Offline capabilities

## Conclusion

The Unified Meeting Management System provides a robust, scalable, and maintainable solution for handling all types of audit meetings. By treating each meeting as an independent entity, we've eliminated the complex state management issues that plagued the previous system while providing a better user experience and cleaner codebase.

This system is designed to grow with your needs and can easily accommodate new meeting types and features in the future. 
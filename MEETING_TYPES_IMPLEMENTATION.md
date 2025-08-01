# Meeting Types Implementation Guide

## Overview

This document outlines the four different types of audit meetings and their specific implementation requirements. Each meeting type has unique characteristics in terms of attendees, agendas, and functionality.

## Meeting Types Breakdown

### 1. **Planning Meeting** 📋

**Purpose**: Initial audit planning and scope definition

**Characteristics**:
- **Attendees**: All audit team members (auto-selected from audit team)
- **Agendas**: Custom agendas created by team leader using rich text editor
- **Logic**: Simple team planning with custom agenda items
- **Permissions**: Team leaders can create and manage

**Implementation Features**:
- Rich text editor for creating custom agenda items
- Add/Edit/Delete agenda items
- Team member attendance tracking
- Meeting notes management

**Agenda Management**:
```typescript
// Custom agenda creation
const handleAddAgendaLocal = () => {
  if (!newAgendaContent.trim()) return;
  setLocalAgendas(prev => [
    ...prev,
    { 
      id: `local-${Date.now()}`, 
      agendaText: newAgendaContent, 
      order: prev.length + 1, 
      isLocal: true 
    }
  ]);
};
```

### 2. **Opening Meeting** 🚀

**Purpose**: Kick-off meeting with auditee

**Characteristics**:
- **Attendees**: Auditors only (filtered from tenant users)
- **Agendas**: Predefined list of 13 standard opening meeting agendas
- **Logic**: Mark attendance and mark predefined agendas as discussed/not discussed
- **Permissions**: Team leaders can manage attendance and agenda status

**Predefined Agendas**:
```typescript
const openingMeetingAgendas = [
  "Introduction and registration",
  "Confirmation of Audit Objectives, Scope & Criteria",
  "Confirmation of the Audit plan",
  "Methods and procedures to be used to conduct the audit",
  "Confirmation of the formal Communication channels",
  "Confirmation of language to be used during the audit",
  "Confirmation that during the audit, the auditee shall be kept informed of Progress",
  "Confirmation of Resources required",
  "Confirmation of matters relating to Confidentiality",
  "Confirmation of the relevant work safety, emergency and Safety of the Auditors",
  "Confirmation of the Availability of guides, including stating their roles and responsibilities",
  "Method of Reporting of the findings including grading of non conformities",
  "Conditions under which an audit may be terminated"
];
```

**Implementation Features**:
- Predefined agenda list (read-only)
- Toggle discussed/not discussed for each agenda item
- Auditor attendance tracking
- Meeting notes

### 3. **Closing Meeting** ✅

**Purpose**: Final meeting to present findings

**Characteristics**:
- **Attendees**: Auditors only (filtered from tenant users)
- **Agendas**: Predefined list of 10 standard closing meeting agendas
- **Logic**: Mark attendance and mark predefined agendas as discussed/not discussed
- **Permissions**: Team leaders can manage attendance and agenda status

**Predefined Agendas**:
```typescript
const closingMeetingAgendas = [
  "Introduction and Registration",
  "Thanking the Auditee",
  "Reconfirmation audit Objectives and scope and criteria",
  "Mention of principles of sampling followed in auditing",
  "Presentation of the findings - summary Positives, Observation and nonconformities in detail",
  "Presentation of conclusion and opinion",
  "Discussion on the findings",
  "Corrective action dates",
  "Follow up dates",
  "Reconfirmation of confidentiality"
];
```

**Implementation Features**:
- Predefined agenda list (read-only)
- Toggle discussed/not discussed for each agenda item
- Auditor attendance tracking
- Meeting notes

### 4. **Management Review Meeting** 👥

**Purpose**: Management review of audit results

**Characteristics**:
- **Attendees**: Management representatives (filtered by role)
- **Agendas**: Predefined list of 10 management review minutes
- **Logic**: Unique UI with rich text editor for each agenda item
- **Permissions**: Team leaders can manage attendance and agenda notes

**Predefined Agendas**:
```typescript
const MANAGEMENT_REVIEW_AGENDAS = [
  { key: 'min1', label: 'MIN 1: PRELIMINARIES', order: 1, isRequired: true },
  { key: 'min2', label: 'MIN 2: READING AND CONFIRMATION OF PREVIOUS MINUTES', order: 2, isRequired: true },
  { key: 'min3', label: 'MIN 3: MATTERS ARISING - FOLLOWUP ACTIONS FROM PREVIOUS MANAGEMENT REVIEW MEETING', order: 3, isRequired: true },
  { key: 'min4', label: 'MIN 4: REVIEW OF QUALITY POLICY AND OBJECTIVES', order: 4, isRequired: true },
  { key: 'min5', label: 'MIN 5: REVIEW OF ORGANIZATIONAL STRUCTURE AND RESOURCES', order: 5, isRequired: true },
  { key: 'min6', label: 'MIN 6: CUSTOMER FEEDBACK', order: 6, isRequired: true },
  { key: 'min7', label: 'MIN 7: STATUS OF RISK AND CORRECTIVE ACTION', order: 7, isRequired: true },
  { key: 'min8', label: 'MIN 8: CHANGES THAT COULD AFFECT THE MANAGEMENT SYSTEM', order: 8, isRequired: true },
  { key: 'min9', label: 'MIN 9: RECOMMENDATIONS FOR IMPROVEMENT', order: 9, isRequired: true },
  { key: 'min10', label: 'MIN 10: AOB', order: 10, isRequired: false }
];
```

**Implementation Features**:
- Predefined agenda list (read-only)
- Rich text editor for each agenda item notes
- Toggle discussed/not discussed for each agenda item
- Management representative attendance tracking
- Meeting notes

## Implementation Architecture

### Unified Interface Structure

All meeting types share a common interface with tabs:
1. **Overview**: Meeting status, attendance summary, team members
2. **Attendance**: Mark attendance for participants
3. **Agenda**: Meeting-specific agenda management
4. **Notes**: General meeting notes

### Role-Based Permissions

**Team Leader**:
- Can create meetings for audits they lead
- Can edit meeting notes
- Can manage attendance for all participants
- Can manage agenda items (Planning) or agenda status (Opening/Closing/Management Review)
- Can add/edit agenda notes (Management Review)

**Team Member**:
- Can view meeting details
- Can mark their own attendance
- Can view meeting notes (read-only)
- Can view agenda items

### API Endpoints

```typescript
// Meeting Management
GET    /api/meetings                    // Get all meetings
GET    /api/meetings/[meetingId]        // Get specific meeting
POST   /api/meetings                    // Create meeting
PUT    /api/meetings/[meetingId]/notes  // Update meeting notes

// Attendance Management
POST   /api/meetings/[meetingId]/attendance  // Update attendance

// Agenda Management
PUT    /api/meetings/agenda/[agendaId]       // Update agenda status
PUT    /api/meetings/agenda/[agendaId]/notes // Update agenda notes

// Meeting Creation
GET    /api/meetings/create/[meetingType]/available-audits
GET    /api/meetings/create/[meetingType]/[auditId]/eligibility
POST   /api/meetings/create/[meetingType]/[auditId]
```

### Component Structure

```typescript
// Main Meeting Page
/audit-management/meetings/[meetingId]/page.tsx

// Meeting Type Specific Logic
const getPredefinedAgendas = () => {
  switch (meeting?.type) {
    case 'OPENING':
      return openingMeetingAgendas;
    case 'CLOSING':
      return closingMeetingAgendas;
    case 'MANAGEMENT_REVIEW':
      return MANAGEMENT_REVIEW_AGENDAS;
    default:
      return [];
  }
};
```

## Step-by-Step Implementation

### Step 1: Meeting Creation
1. User selects meeting type
2. System validates eligibility
3. Creates meeting with appropriate agenda structure
4. Redirects to meeting page

### Step 2: Attendance Management
1. Load participants based on meeting type
2. Allow attendance marking with role-based permissions
3. Real-time updates

### Step 3: Agenda Management
1. **Planning**: Custom agenda creation with rich text editor
2. **Opening/Closing**: Predefined agendas with discussed status
3. **Management Review**: Predefined agendas with rich text notes

### Step 4: Meeting Notes
1. General meeting notes for all types
2. Role-based editing permissions
3. Real-time saving

## Key Differences Summary

| Feature | Planning | Opening | Closing | Management Review |
|---------|----------|---------|---------|-------------------|
| **Attendees** | Audit Team | Auditors | Auditors | Management |
| **Agendas** | Custom | Predefined | Predefined | Predefined |
| **Agenda Editing** | Rich Text | Status Only | Status Only | Rich Text Notes |
| **Agenda Count** | Variable | 13 | 10 | 10 |
| **Special Features** | Add/Delete | Discussed Toggle | Discussed Toggle | Notes per Agenda |

## Benefits of This Approach

1. **Consistency**: All meeting types use the same interface structure
2. **Flexibility**: Each meeting type has its specific requirements
3. **Scalability**: Easy to add new meeting types
4. **User Experience**: Intuitive interface for all meeting types
5. **Maintainability**: Clear separation of concerns

## Future Enhancements

1. **Meeting Templates**: Pre-defined templates for each meeting type
2. **Meeting Reminders**: Email/SMS notifications
3. **Meeting Recording**: Integration with video conferencing
4. **Action Item Tracking**: Follow-up on meeting action items
5. **Meeting Analytics**: Insights into meeting effectiveness 
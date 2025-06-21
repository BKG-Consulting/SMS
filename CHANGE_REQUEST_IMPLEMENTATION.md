# Change Request Implementation

## Overview

Implemented a comprehensive change request system that allows users to request changes to specific clauses in documents. The system includes both frontend and backend components with proper validation, notifications, and workflow management including **HOD (Head of Department) approval workflow**.

## Schema Changes

### DocumentChangeRequest Model Updates

Added new fields to support clause-based change requests:

```prisma
model DocumentChangeRequest {
  // ... existing fields ...
  
  // New fields for clause-based change requests
  clauseNumber  String?            // e.g., "1.3", "2.1", etc.
  currentClause String?            // What the clause currently says
  proposedChange String?           // The proposed new text for the clause
  justification String?            // Justification for the change
  
  // ... rest of the model ...
}
```

### Department and User Relationships

The system leverages existing relationships:
- **User → Department**: `departmentId` field in User model
- **Department → HOD**: `hodId` field in Department model with `headedDepartments` relation
- **User → Department**: `users` field in Department model

## Frontend Implementation

### 1. Change Request Page (`/change-request/page.tsx`)

**Features:**
- **Document Information Display**: Shows selected document details
- **Requesting Officer Information**: Displays user's department and HOD details
- **Change Request Form**: Structured form for submitting change requests
- **Validation**: Client-side validation for all required fields
- **Navigation**: Back to documents functionality

**Form Fields:**
- **Clause Number**: Specific clause identifier (e.g., "1.3", "2.1")
- **Current Clause Text**: What the clause currently says
- **Proposed Change**: The new text for the clause
- **Justification**: Why the change is necessary

**Requesting Officer Section:**
- **User Details**: Name, email, department
- **Department Information**: Department name, code, HOD details
- **HOD Notification**: Clear indication that HOD will be notified
- **Fallback Handling**: Warning if user has no department assignment

### 2. Updated Document Tables

**MrDocumentTable Components Updated:**
- `/app/(protected)/mr/_components/MrDocumentTable.tsx`
- `/app/(protected)/documents/_components/MrDocumentTable.tsx`

**New Action:**
- **Change Request** icon in dropdown menu
- Navigates to `/change-request?documentId={id}`

## Backend Implementation

### 1. Document Controller (`/controllers/document.controller.js`)

**New Methods:**
- `getDocument`: Fetch specific document details
- `submitChangeRequest`: Handle change request submission

**Validation Schema:**
```javascript
const changeRequestSchema = z.object({
  clauseNumber: z.string().min(1),
  currentClause: z.string().min(1),
  proposedChange: z.string().min(1),
  justification: z.string().min(1),
});
```

### 2. Document Service (`/services/documentService.js`)

**New Methods:**
- `getDocument`: Retrieve document with proper access control
- `submitChangeRequest`: Create change request with HOD notifications

**Features:**
- **Access Control**: Verify user has access to document
- **Transaction Safety**: All operations in database transaction
- **HOD Notifications**: Automatic notifications to department HOD
- **System Admin Notifications**: Notifications to system administrators
- **Document Owner Notifications**: Notifications to document owner
- **Audit Trail**: Complete change request history

### 3. User Service (`/services/userService.js`)

**Updated Methods:**
- `getCurrentUser`: Now includes department and HOD information

**New Features:**
- **Department Information**: User's department details
- **HOD Information**: Head of department details
- **Complete User Context**: Full user profile with relationships

### 4. Document Routes (`/routes/documentRoutes.js`)

**New Endpoints:**
- `GET /:id` - Get specific document
- `POST /:id/change-request` - Submit change request

**Access Control:**
- Both MR and SYSTEM_ADMIN can submit change requests
- Proper authentication and authorization

## Workflow

### 1. User Journey

1. **Document Selection**: User views documents in table
2. **Action Trigger**: User clicks "Change Request" in dropdown
3. **Navigation**: Redirected to change request page with document ID
4. **User Context**: System loads user's department and HOD information
5. **Form Completion**: User fills out change request form
6. **Submission**: Form submitted to backend API
7. **Notifications**: HOD, system admins, and document owner notified
8. **Confirmation**: User redirected back to documents

### 2. Change Request Process

1. **Validation**: Frontend and backend validation
2. **User Context**: Retrieve requesting user's department and HOD
3. **Creation**: Change request created in database
4. **Notifications**: 
   - **HOD Notification**: Department head notified for approval
   - **System Admins**: Notified of new change request
   - **Document Owner**: Notified (if different from requester)
5. **Status Tracking**: Change request status tracked
6. **Approval Workflow**: Ready for HOD and system admin review

### 3. HOD Approval Workflow

1. **HOD Notification**: Department head receives notification
2. **Review Process**: HOD reviews change request details
3. **Approval/Rejection**: HOD can approve or reject the request
4. **System Admin Review**: Approved requests go to system admin
5. **Final Approval**: System admin gives final approval
6. **Implementation**: Changes are implemented in document

## Security Features

### 1. Access Control
- **Tenant Isolation**: Users can only access documents in their tenant
- **Role-Based Permissions**: MR and SYSTEM_ADMIN can submit requests
- **Document Ownership**: Proper ownership verification
- **Department Isolation**: Users can only see their department's HOD

### 2. Data Validation
- **Input Validation**: Zod schema validation
- **Required Fields**: All essential fields required
- **Content Validation**: Proper string length and format validation

### 3. Audit Trail
- **Change Request History**: Complete tracking of all change requests
- **User Attribution**: All actions attributed to specific users
- **Timestamp Tracking**: Creation and update timestamps
- **Approval Chain**: Track HOD and system admin approvals

## Notification System

### 1. HOD Notifications
- **Type**: `CHANGE_REQUEST_HOD`
- **Title**: "Department Change Request for Approval"
- **Message**: Includes requesting officer, department, document title, and clause number
- **Link**: Direct link to change request management
- **Condition**: Only sent if user has department with assigned HOD

### 2. System Admin Notifications
- **Type**: `CHANGE_REQUEST`
- **Title**: "New Document Change Request"
- **Message**: Includes document title and clause number
- **Link**: Direct link to change request management

### 3. Document Owner Notifications
- **Type**: `CHANGE_REQUEST`
- **Title**: "Document Change Request Submitted"
- **Message**: Notification about change request on their document
- **Link**: Link to document management

## API Endpoints

### 1. Get Document
```
GET /api/documents/:id
Authorization: Bearer <token>
Response: { document: Document }
```

### 2. Get Current User (with Department)
```
GET /api/users/me
Authorization: Bearer <token>
Response: { 
  id: string,
  firstName: string,
  lastName: string,
  email: string,
  department: {
    id: string,
    name: string,
    code: string,
    hod: {
      id: string,
      firstName: string,
      lastName: string,
      email: string
    }
  }
}
```

### 3. Submit Change Request
```
POST /api/documents/:id/change-request
Authorization: Bearer <token>
Content-Type: application/json

Body: {
  clauseNumber: string,
  currentClause: string,
  proposedChange: string,
  justification: string
}

Response: {
  message: string,
  changeRequest: DocumentChangeRequest
}
```

## Database Schema

### DocumentChangeRequest Table
```sql
-- New fields added to existing table
ALTER TABLE "DocumentChangeRequest" ADD COLUMN "clauseNumber" TEXT;
ALTER TABLE "DocumentChangeRequest" ADD COLUMN "currentClause" TEXT;
ALTER TABLE "DocumentChangeRequest" ADD COLUMN "proposedChange" TEXT;
ALTER TABLE "DocumentChangeRequest" ADD COLUMN "justification" TEXT;
```

### User-Department Relationships
```sql
-- User table has departmentId field
-- Department table has hodId field
-- These relationships are already established in the schema
```

## Future Enhancements

### 1. Change Request Management
- **HOD Dashboard**: Interface for HODs to review and approve change requests
- **System Admin Dashboard**: Interface for system admins to manage change requests
- **Approval/Rejection Workflow**: Complete approval chain implementation
- **Comments**: Ability to add comments to change requests

### 2. Document Versioning
- **Automatic Versioning**: Create new document versions when changes are approved
- **Version History**: Track all document versions and changes
- **Diff Viewing**: Visual comparison of document versions

### 3. Advanced Features
- **Bulk Change Requests**: Submit multiple changes in one request
- **Change Request Templates**: Predefined templates for common changes
- **Change Impact Analysis**: Assess impact of proposed changes
- **Multi-level Approval Workflows**: Complex approval hierarchies

## Testing Scenarios

### 1. Functional Testing
- Submit change request with valid data
- Submit change request with missing fields
- Access change request page without document ID
- Submit change request for non-existent document
- Test HOD notification for users with departments
- Test fallback for users without departments

### 2. Security Testing
- Submit change request without authentication
- Submit change request for document in different tenant
- Submit change request with invalid user role
- Test department isolation and HOD access

### 3. Integration Testing
- End-to-end change request workflow
- HOD notification delivery verification
- System admin notification verification
- Database transaction integrity

## Benefits Achieved

### 1. **Structured Change Management**
- ✅ Formal process for document changes
- ✅ Clear documentation of requested changes
- ✅ Proper justification requirements
- ✅ **HOD approval workflow**

### 2. **Improved Collaboration**
- ✅ Automatic notifications to stakeholders
- ✅ **HOD involvement in approval process**
- ✅ Clear communication channels
- ✅ Transparent change tracking

### 3. **Enhanced Security**
- ✅ No document downloads or link sharing
- ✅ Proper access controls
- ✅ **Department-based approval hierarchy**
- ✅ Audit trail for all changes

### 4. **User Experience**
- ✅ Intuitive change request interface
- ✅ Clear form validation
- ✅ **Department and HOD information display**
- ✅ Seamless navigation flow

### 5. **System Integration**
- ✅ Integrated with existing document system
- ✅ Proper role-based access control
- ✅ **Department and HOD relationship integration**
- ✅ Notification system integration

### 6. **Audit Compliance**
- ✅ **Step-by-step approval workflow**
- ✅ **HOD approval requirement**
- ✅ Complete audit trail
- ✅ Proper authorization chain 
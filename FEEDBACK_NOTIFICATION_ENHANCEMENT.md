# Feedback Notification Enhancement

## Overview

This document describes the enhancement of the feedback module with a comprehensive notification system that targets users with appropriate permissions and department access, similar to the findings notification system.

## Key Features

### 1. Department-Specific Notifications
- When feedback is submitted, notifications are sent only to users with `feedback:respond` permission
- Notifications are filtered by department - only users assigned to the feedback's department receive notifications
- Supports both tenant-wide and department-specific role assignments

### 2. Permission-Based Targeting
- Uses the existing `feedback:respond` permission to identify eligible users
- Leverages the notification service pattern established in the findings system
- Ensures only authorized users receive feedback notifications

### 3. Real-Time Notifications
- Integrates with the existing socket.io system for real-time notifications
- Provides immediate feedback to users when new feedback is submitted
- Includes detailed metadata for context and action

## Implementation Details

### Backend Changes

#### 1. Enhanced Feedback Service (`dualdauth/src/services/feedbackService.js`)

**New Function: `findFeedbackRespondersForDepartment`**
```javascript
async function findFeedbackRespondersForDepartment(tenantId, departmentId) {
  // Finds users with feedback:respond permission for specific department
  // Filters by both tenant-wide and department-specific roles
  // Returns array of responder objects with userId, roleName, and departmentName
}
```

**Enhanced `createFeedback` Method**
- Creates feedback record
- Automatically sends notifications to eligible users
- Includes department-specific filtering
- Provides detailed notification metadata

#### 2. Notification Constants (`dualdauth/constants/notification.constants.js`)
```javascript
const NOTIFICATION_TYPES = {
  // ... existing types
  FEEDBACK_SUBMITTED: 'FEEDBACK_SUBMITTED',
};
```

#### 3. Permission Management

**Database Permissions**
- `feedback:respond` - Allows users to respond to feedback submissions
- Assigned to roles: HOD, PRINCIPAL, ADMIN, MR

**Role Assignments**
- HOD: Can respond to feedback for their departments
- PRINCIPAL: Can respond to feedback across the institution
- ADMIN: Full feedback management capabilities
- MR: Management representative feedback oversight

### Frontend Changes

#### 1. Enhanced Feedback Service (`src/api/feedbackService.ts`)
```typescript
async getFeedbackById(token: string, id: string): Promise<Feedback>
```

#### 2. New Feedback Detail Page (`src/app/(protected)/feedback/[id]/page.tsx`)
- Comprehensive feedback viewing interface
- Department and user information display
- Action buttons for response and resolution
- Responsive design with sidebar layout

#### 3. Updated Feedback Table (`src/app/(protected)/feedback/FeedbackTable.tsx`)
- Added "Details" link to navigate to feedback detail page
- Maintains existing modal view functionality

#### 4. Permission Updates (`src/utils/permissionUtils.ts`)
- Added `feedback:respond` permission to role definitions
- Updated HOD, PRINCIPAL, and other relevant roles

## Database Schema

### Existing Feedback Model
```prisma
model Feedback {
  id           String         @id @default(uuid())
  tenantId     String
  origin       FeedbackOrigin
  category     String
  subject      String
  source       FeedbackSource
  sourceDetail String?
  departmentId String?
  rating       Int?
  message      String
  createdById  String?
  createdAt    DateTime       @default(now())
  createdBy    User?          @relation(fields: [createdById], references: [id])
  department   Department?    @relation(fields: [departmentId], references: [id])
  tenant       Tenant         @relation(fields: [tenantId], references: [id], onDelete: Cascade)
}
```

### Notification Integration
- Uses existing `Notification` model
- Stores feedback-specific metadata in JSON format
- Links to feedback detail page via `link` field

## Notification Flow

### 1. Feedback Submission
```
User submits feedback → Feedback service creates record → 
Notification service finds eligible users → 
Notifications sent to department-specific responders
```

### 2. User Targeting Logic
```
1. Get all users with feedback:respond permission in tenant
2. Filter by department assignment (departmentId match)
3. Check both tenant-wide and department-specific roles
4. Send notifications only to eligible users
```

### 3. Notification Content
```javascript
{
  type: 'FEEDBACK_SUBMITTED',
  title: `New Feedback for ${departmentName}`,
  message: `New ${origin} feedback has been submitted for ${departmentName}. Category: ${category}, Subject: ${subject}`,
  link: `/feedback/${feedbackId}`,
  metadata: {
    feedbackId: feedback.id,
    departmentId: data.departmentId,
    departmentName,
    category: data.category,
    origin: data.origin,
    submittedBy: data.createdById,
    responderRole: responder.roleName,
    responderDepartment: responder.departmentName
  }
}
```

## Setup Instructions

### 1. Database Setup
```bash
# Run the permission assignment script
cd dualdauth
node scripts/assignFeedbackRespondPermission.js
```

### 2. Permission Verification
```bash
# Check if feedback:respond permission exists
node scripts/addMissingPermissions.js
```

### 3. Testing the System
1. Create a user with HOD role assigned to a specific department
2. Submit feedback for that department
3. Verify the HOD receives a notification
4. Test with different roles and departments

## Similarities with Findings System

### Permission-Based Targeting
- **Findings**: Uses `auditFinding:read` permission
- **Feedback**: Uses `feedback:respond` permission

### Department Filtering
- **Findings**: Filters by department for HOD review
- **Feedback**: Filters by department for response

### Notification Pattern
- **Findings**: `FINDINGS_COMMITTED` notification type
- **Feedback**: `FEEDBACK_SUBMITTED` notification type

### User Assignment Logic
- **Findings**: Checks user department roles and permissions
- **Feedback**: Same logic applied for feedback responders

## Benefits

### 1. Improved User Experience
- Immediate notification of new feedback
- Clear action items with direct links
- Department-specific targeting reduces noise

### 2. Enhanced Accountability
- Clear assignment of feedback response responsibility
- Audit trail through notification metadata
- Role-based access control

### 3. Scalability
- Reuses existing notification infrastructure
- Leverages established permission system
- Maintains consistency with other modules

## Future Enhancements

### 1. Feedback Response Tracking
- Add response status to feedback model
- Track response time and quality
- Implement escalation for unresponded feedback

### 2. Advanced Filtering
- Category-based notification routing
- Priority-based notification handling
- Custom notification preferences

### 3. Analytics Integration
- Feedback response time metrics
- Department performance tracking
- User engagement analytics

## Troubleshooting

### Common Issues

1. **No notifications received**
   - Check user has `feedback:respond` permission
   - Verify user is assigned to the feedback department
   - Ensure notification service is running

2. **Wrong users receiving notifications**
   - Review department assignments
   - Check role permission assignments
   - Verify tenant isolation

3. **Notification links not working**
   - Ensure feedback detail page exists
   - Check routing configuration
   - Verify feedback ID format

### Debug Logging
The system includes comprehensive logging:
- User permission checks
- Department filtering results
- Notification creation status
- Real-time notification emission

## Conclusion

This enhancement provides a robust, scalable feedback notification system that follows established patterns in the application. It ensures that feedback reaches the right people at the right time while maintaining security and performance standards. 
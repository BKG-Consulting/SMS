# Audit Reports - Document Management Integration

## Overview

The audit reports system has been refactored to fully integrate with the existing document management workflow. This ensures consistency, proper approval processes, and leverages the robust document infrastructure already in place.

## Integration Architecture

### 1. Document-Based Workflow

**Audit Reports are now stored as documents** with type `AUDIT_REPORT` in the documents table, following the same workflow as other documents:

```
Generate Report → DRAFT → Submit for Approval → UNDER_REVIEW → MR Approval → PUBLISHED
```

### 2. Key Integration Points

#### **Frontend Integration**
- **Reports Page**: Lists all audit report documents with status indicators
- **Document Details Page**: Full workflow management for audit reports
- **Secure PDF Viewer**: Inline viewing of audit report PDFs
- **Navigation Flow**: Reports page → Document details → Workflow management

#### **Backend Integration**
- **Document Service**: Handles audit report CRUD operations
- **Approval Workflow**: MR approval process for audit reports
- **S3 Storage**: Secure PDF storage and retrieval
- **Notifications**: Real-time workflow notifications

## Workflow Details

### 1. Report Generation Process

**Step 1: Generate Report**
- User selects audit program and specific audit
- Backend generates comprehensive PDF report
- Creates document record with type `AUDIT_REPORT`
- Document status: `DRAFT`
- User redirected to document details page

**Step 2: Submit for Approval**
- Team leader reviews report in document details page
- Clicks "Submit for Approval" button
- Document status changes to `UNDER_REVIEW`
- MR receives notification

**Step 3: MR Review**
- MR reviews report in document details page
- Can approve (publishes) or reject (returns to draft)
- All users notified of published report

### 2. Status Workflow

| Status | Description | Actions Available |
|--------|-------------|-------------------|
| `DRAFT` | Initial state after generation | Team leader can submit for approval |
| `UNDER_REVIEW` | Submitted to MR for review | MR can approve or reject |
| `PUBLISHED` | Approved and available to all | All users can view/download |
| `REJECTED` | Rejected by MR | Team leader can resubmit |

## User Experience Flow

### For Team Leaders

1. **Navigate to Reports**: Audit Management → Audits → Reports
2. **Generate Report**: Click "Generate Report" → Select audit → Generate
3. **Manage Document**: Automatically redirected to document details page
4. **Submit for Approval**: Review report → Click "Submit for Approval"
5. **Track Status**: Monitor approval status through document details

### For MR (Management Representative)

1. **Receive Notification**: Real-time notification when report submitted
2. **Review Report**: Navigate to document details page
3. **Approve/Reject**: Use approval workflow buttons
4. **Publish**: Approved reports automatically published to all users

### For All Users

1. **View Published Reports**: Available in documents library
2. **Download Reports**: Direct download from document details
3. **Search Reports**: Use document search functionality
4. **Track Changes**: View version history and change requests

## Technical Implementation

### 1. Document Creation

When an audit report is generated:

```javascript
// Backend creates document record
const document = await prisma.document.create({
  data: {
    title: `Audit Report - ${auditTitle} (Audit #${auditNo})`,
    type: 'AUDIT_REPORT',
    status: 'DRAFT',
    tenantId,
    ownerId: teamLeaderId,
    auditId: auditId
  }
});

// Creates document version with PDF
const version = await prisma.documentVersion.create({
  data: {
    documentId: document.id,
    version: 1,
    fileUrl: s3Url,
    s3Key: fileName,
    createdById: teamLeaderId
  }
});
```

### 2. Approval Workflow

The approval workflow leverages existing document service methods:

```javascript
// Submit for approval
await documentService.submitForApproval({
  documentId,
  userId: teamLeaderId,
  tenantId,
  userRole: 'TEAM_LEADER'
});

// MR approves
await documentService.approveDocument({
  documentId,
  userId: mrId,
  tenantId,
  userRole: 'MR',
  comment: 'Approved'
});
```

### 3. Frontend Integration

The reports page integrates with document management:

```typescript
// Generate report and redirect to document details
const document = await generateReport(auditId);
if (document) {
  router.push(`/documents/${document.id}`);
}

// View report management
const handleViewReport = (report: AuditReport) => {
  router.push(`/documents/${report.document.id}`);
};
```

## Benefits of Integration

### 1. Consistency
- **Unified Interface**: Same UI/UX for all document types
- **Standard Workflow**: Consistent approval process
- **Common Features**: Search, filtering, versioning

### 2. Security
- **Role-based Access**: Leverages existing permission system
- **Tenant Isolation**: Documents are tenant-specific
- **Audit Trail**: Complete activity tracking

### 3. Functionality
- **Version Control**: Track report changes over time
- **Change Requests**: Request modifications to reports
- **Notifications**: Real-time workflow updates
- **Search**: Find reports across the system

### 4. Maintainability
- **Single Codebase**: Reuse existing document infrastructure
- **Consistent API**: Same endpoints for all documents
- **Unified Testing**: Test once, works everywhere

## Migration from Previous System

### What Changed

1. **Report Storage**: Now stored as documents instead of separate entities
2. **Workflow Management**: Uses document approval workflow
3. **User Interface**: Reports page shows document status and actions
4. **Navigation**: Direct integration with document details page

### What Remains the Same

1. **Report Generation**: Same PDF generation process
2. **Content**: Same comprehensive report content
3. **Permissions**: Same role-based access control
4. **S3 Storage**: Same secure file storage

## Future Enhancements

### 1. Advanced Document Features
- **Report Templates**: Customizable report formats
- **Batch Operations**: Generate multiple reports
- **Scheduled Reports**: Automatic report generation

### 2. Enhanced Workflow
- **Multi-level Approval**: Department head → MR → Principal
- **Conditional Approval**: Automatic approval for certain criteria
- **Approval Delegation**: MR can delegate approval rights

### 3. Analytics Integration
- **Report Analytics**: Track report usage and effectiveness
- **Workflow Metrics**: Monitor approval times and bottlenecks
- **Compliance Tracking**: Ensure reports meet regulatory requirements

## Troubleshooting

### Common Issues

1. **Report Not Appearing**: Check document status and user permissions
2. **Approval Not Working**: Verify user has MR role and document is under review
3. **PDF Not Loading**: Check S3 configuration and file permissions
4. **Navigation Issues**: Ensure document ID is correctly passed

### Debug Steps

1. **Check Document Status**: Verify document exists and has correct status
2. **Verify Permissions**: Ensure user has appropriate role for action
3. **Check Notifications**: Verify notification system is working
4. **Review Logs**: Check backend logs for error details

## Conclusion

The integration of audit reports with the document management system provides a robust, scalable, and user-friendly solution. It leverages existing infrastructure while providing specialized functionality for audit reporting needs.

The workflow ensures proper approval processes, maintains security, and provides a consistent user experience across the entire system. 
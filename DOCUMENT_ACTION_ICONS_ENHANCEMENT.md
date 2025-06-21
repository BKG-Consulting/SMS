# Document Action Icons Enhancement

## Overview

Enhanced the MrDocumentTable components with additional action icons to provide better document management capabilities for both SYSTEM_ADMIN and MR roles.

## Components Updated

### 1. `/app/(protected)/mr/_components/MrDocumentTable.tsx`
### 2. `/app/(protected)/documents/_components/MrDocumentTable.tsx`

## New Action Icons Added

### **Primary Actions (Always Visible)**

#### 1. **View Document** 👁️
- **Icon**: `Eye`
- **Color**: Blue
- **Action**: Opens document in secure PDF viewer
- **Access**: All users
- **Status**: Always available

#### 2. **Download Document** ⬇️
- **Icon**: `Download`
- **Color**: Green
- **Action**: Downloads document as PDF file
- **Access**: All users
- **Status**: Always available

### **Status-Based Actions**

#### 3. **Submit for Approval** 📤
- **Icon**: `Send`
- **Color**: Yellow
- **Action**: Submits document for system admin approval
- **Access**: MR role
- **Status**: Only for DRAFT documents

#### 4. **Publish Document** ✅
- **Icon**: `CheckCircle`
- **Color**: Green
- **Action**: Publishes document (changes status to APPROVED)
- **Access**: SYSTEM_ADMIN role
- **Status**: For DRAFT or UNDER_REVIEW documents

### **Dropdown Menu Actions** (More Options)

#### 5. **Edit Document** ✏️
- **Icon**: `Edit`
- **Action**: Edit document metadata (placeholder for future implementation)
- **Access**: Document owner
- **Status**: Always available

#### 6. **Copy Link** 📋
- **Icon**: `Copy`
- **Action**: Copies document URL to clipboard
- **Access**: All users
- **Status**: Always available

#### 7. **Archive Document** 📦
- **Icon**: `Archive`
- **Color**: Red (in dropdown)
- **Action**: Archives document (changes status to OBSOLETE)
- **Access**: SYSTEM_ADMIN role
- **Status**: For all documents except OBSOLETE

## UI/UX Improvements

### **Icon Organization**
- **Primary actions** (View, Download) are always visible
- **Status-based actions** (Submit, Publish) appear conditionally
- **Additional actions** (Edit, Copy Link, Archive) are in a dropdown menu

### **Visual Design**
- **Smaller icons** (h-4 w-4) for better table density
- **Consistent spacing** (gap-2) between action buttons
- **Color-coded actions** for better visual hierarchy
- **Tooltips** for all action buttons
- **Dropdown menu** with proper separators

### **Responsive Design**
- **Compact layout** that works on different screen sizes
- **Hover effects** for better interactivity
- **Dark mode support** for all icons and tooltips

## Handler Functions Added

### **Download Handler**
```typescript
const handleDownload = async (id: string) => {
  try {
    const res = await fetch(`/api/documents/${id}/download`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) throw new Error('Failed to download document');
    
    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `document-${id}.pdf`;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
    toast.success('Document downloaded successfully');
  } catch (err: any) {
    toast.error(err.message || 'Failed to download document');
  }
};
```

### **Copy Link Handler**
```typescript
const handleCopyLink = async (id: string) => {
  try {
    const documentUrl = `${window.location.origin}/documents/${id}`;
    await navigator.clipboard.writeText(documentUrl);
    toast.success('Document link copied to clipboard');
  } catch (err: any) {
    toast.error('Failed to copy link');
  }
};
```

### **Edit Handler** (Placeholder)
```typescript
const handleEdit = (id: string) => {
  // TODO: Implement edit functionality
  toast.info('Edit functionality coming soon');
};
```

## Dependencies Added

### **New Icons**
```typescript
import { 
  Eye, Send, CheckCircle, Archive, 
  Edit, Download, Copy, MoreHorizontal 
} from "lucide-react";
```

### **Dropdown Menu Components**
```typescript
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
```

## Role-Based Access Control

### **SYSTEM_ADMIN**
- ✅ View all documents
- ✅ Download all documents
- ✅ Publish documents (DRAFT/UNDER_REVIEW)
- ✅ Archive documents
- ✅ Copy document links
- ✅ Edit documents (future)

### **MR (Management Representative)**
- ✅ View all documents
- ✅ Download all documents
- ✅ Submit documents for approval (DRAFT only)
- ✅ Copy document links
- ✅ Edit own documents (future)

## Status-Based Visibility

### **DRAFT Documents**
- View ✅
- Download ✅
- Submit for Approval ✅ (MR only)
- Publish ✅ (SYSTEM_ADMIN only)
- Edit ✅
- Copy Link ✅
- Archive ✅

### **UNDER_REVIEW Documents**
- View ✅
- Download ✅
- Publish ✅ (SYSTEM_ADMIN only)
- Edit ✅
- Copy Link ✅
- Archive ✅

### **APPROVED Documents**
- View ✅
- Download ✅
- Edit ✅
- Copy Link ✅
- Archive ✅

### **OBSOLETE Documents**
- View ✅
- Download ✅
- Edit ✅
- Copy Link ✅
- Archive ❌ (already archived)

## Future Enhancements

### **Edit Functionality**
- Modal for editing document metadata
- Title, description, type updates
- File replacement capability
- Version history tracking

### **Additional Actions**
- **Share** - Email document links
- **Duplicate** - Create document copies
- **History** - View version history
- **Comments** - Add/view document comments
- **Tags** - Add document tags/categories

### **Advanced Features**
- **Bulk actions** - Select multiple documents
- **Search/Filter** - Enhanced document filtering
- **Export** - Export document lists
- **Notifications** - Document status change alerts

## Testing Scenarios

### **Functionality Testing**
1. **View Action**: Click eye icon → PDF viewer opens
2. **Download Action**: Click download icon → File downloads
3. **Copy Link**: Click copy icon → URL copied to clipboard
4. **Dropdown Menu**: Click more icon → Menu opens with options
5. **Status-based Actions**: Verify correct actions show for each status

### **Role Testing**
1. **SYSTEM_ADMIN**: All actions available
2. **MR**: Limited actions based on document ownership/status
3. **Unauthorized**: No access to restricted actions

### **Error Handling**
1. **Network errors**: Proper error messages
2. **Permission errors**: Clear access denied messages
3. **File errors**: Download failure handling

## Benefits Achieved

### **User Experience**
- ✅ **Intuitive actions** with clear visual indicators
- ✅ **Organized interface** with logical action grouping
- ✅ **Responsive design** that works on all devices
- ✅ **Consistent behavior** across different document statuses

### **Functionality**
- ✅ **Quick access** to common document operations
- ✅ **Status-aware actions** that adapt to document state
- ✅ **Role-based permissions** for secure access control
- ✅ **Future-ready** structure for additional features

### **Maintainability**
- ✅ **Reusable components** across different table instances
- ✅ **Consistent patterns** for action implementation
- ✅ **Clear separation** of concerns between UI and logic
- ✅ **Extensible design** for new action types 
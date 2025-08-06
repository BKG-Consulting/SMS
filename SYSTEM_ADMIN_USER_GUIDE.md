# 🏛️ System Administrator User Guide
## Complete Guide to Managing Your Institution

---

## 📋 Table of Contents
1. [Getting Started](#getting-started)
2. [Institution Management Dashboard](#institution-management-dashboard)
3. [Managing Departments](#managing-departments)
4. [Managing Roles & Permissions](#managing-roles--permissions)
5. [Managing Users](#managing-users)
6. [Understanding Role Hierarchy](#understanding-role-hierarchy)
7. [Best Practices](#best-practices)
8. [Troubleshooting](#troubleshooting)

---

## 🚀 Getting Started

### **What is a System Administrator?**
As a System Administrator, you have complete control over your institution's digital environment. You can:
- Create and manage departments
- Define roles and permissions
- Add and manage users
- Control who can access what features

### **How to Access Institution Management**
1. **Log in** to your account
2. **Click on "Institution"** in the main navigation menu
3. You'll be taken to the **Institution Management Dashboard**

---

## 🏠 Institution Management Dashboard

### **Overview Tab**
The dashboard gives you a bird's-eye view of your institution:

#### **📊 Statistics Cards**
- **Departments**: Total number of departments in your institution
- **Roles**: Number of defined roles
- **Total Users**: All registered users
- **Active Users**: Currently active users

#### **📈 Recent Activity**
See what's happening in real-time:
- New user registrations
- Role updates
- Department changes
- Permission modifications

#### **⚡ Quick Actions**
Fast access to common tasks:
- **Add New User**: Create a new user account
- **Create Department**: Set up a new department
- **Manage Roles**: Configure roles and permissions
- **Assign HOD**: Assign Head of Department

---

## 🏢 Managing Departments

### **What are Departments?**
Departments are organizational units within your institution (e.g., IT Department, Finance Department, HR Department).

### **Creating a Department**
1. **Go to the "Departments" tab**
2. **Click "Create Department"**
3. **Fill in the details**:
   - **Name**: Department name (e.g., "Information Technology")
   - **Code**: Short code (e.g., "IT")
   - **Description**: Brief description of the department's purpose
4. **Click "Create"**

### **Managing Department HODs**
- **HOD** = Head of Department
- Each department can have only **one HOD**
- HODs have special permissions for their department

#### **Assigning an HOD**
1. **Find the department** in the list
2. **Click the "Assign HOD" button**
3. **Select a user** from the list
4. **Choose the HOD role** (HOD or HOD_AUDITOR)
5. **Confirm the assignment**

⚠️ **Important**: Assigning a new HOD will replace the current HOD if one exists.

---

## 🛡️ Managing Roles & Permissions

### **Understanding Roles**
Roles define what users can do in the system. Think of them as job titles with specific responsibilities.

### **Types of Roles**

#### **🏢 Institution-Level Roles**
- **PRINCIPAL**: Institution leader with full access
- **MR** (Management Representative): Senior management role
- **SYSTEM_ADMIN**: Technical administrator (you!)
- **HOD**: Head of Department (can be assigned to departments)
- **HOD_AUDITOR**: HOD who also has auditor permissions

#### **🏢 Department-Level Roles**
- **STAFF**: Default role for all department members
- **AUDITOR**: Can conduct audits within their department

### **Creating a New Role**
1. **Go to the "Roles & Permissions" tab**
2. **Click "Create Role"**
3. **Choose Role Type**:
   - **Custom Role**: Create from scratch
   - **Predefined Role**: Use a template (recommended)

#### **Using Predefined Roles (Recommended)**
1. **Select "Use Predefined Role Template"**
2. **Choose a template** (e.g., "HOD", "AUDITOR")
3. **Optionally customize permissions** if needed
4. **Click "Create Role"**

#### **Creating a Custom Role**
1. **Select "Custom Role"**
2. **Fill in basic information**:
   - **Name**: Role name (e.g., "Senior Auditor")
   - **Description**: What this role does
   - **Role Scope**: 
     - **Tenant-Wide**: Applies to entire institution
     - **Department-Specific**: Applies to specific department
     - **Hybrid**: Can be both
3. **Click "Next" to configure permissions**

### **Configuring Permissions**
After creating a role, you'll be taken to the **Permission Matrix** page:

#### **Permission Categories**
- **Core Operations**: Basic create, read, update, delete actions
- **User Management**: Manage users, roles, departments
- **Audit Program**: Complete audit lifecycle management
- **Documents**: Document control and management
- **Meetings**: Meeting scheduling and management
- **Institution Management**: Tenant-level operations

#### **Setting Permissions**
1. **Browse categories** or use search to find specific permissions
2. **Check the boxes** for permissions you want to grant
3. **Use bulk actions**:
   - **Select All**: Grant all permissions
   - **Clear All**: Remove all permissions
   - **Select Category**: Grant all permissions in a category
4. **Click "Save Permissions"**

---

## 👥 Managing Users

### **Understanding User Management**
Users are people who can access your institution's system. Each user can have multiple roles.

### **Creating a New User**
1. **Go to the "Users" tab**
2. **Click "Add User"**
3. **Fill in basic information**:
   - **First Name**: User's first name
   - **Last Name**: User's last name
   - **Email**: User's email address (will be their login)

### **Department Assignment**
1. **Select a department** from the dropdown
2. **Important**: User automatically gets the **STAFF role** for this department
3. **Note**: If the department already has an HOD, you'll see a warning

### **Role Assignment**
1. **Institution-Level Roles**: Select roles that apply across the entire institution
2. **Department-Level Roles**: These are specific to the selected department
3. **HOD Roles**: If you assign HOD or HOD_AUDITOR, the user becomes the department head

### **Setting Default Role**
1. **Choose one role as "Default"**
2. **This role determines**:
   - Where the user goes after login
   - Primary permissions for the interface
   - Default context for the user

### **Managing Existing Users**
- **View User**: See user details and current roles
- **Edit User**: Modify user information
- **Manage Roles**: Add/remove roles for the user
- **Delete User**: Remove user from the system

---

## 🏗️ Understanding Role Hierarchy

### **How Multiple Roles Work**
Users can have **multiple roles simultaneously**. For example:
- A user can be **STAFF** in IT Department
- **HOD** of Finance Department  
- **AUDITOR** for specific audits
- **MR** at the institution level

### **Permission Aggregation**
- **Users inherit permissions from ALL their roles**
- **No conflicts**: If one role has a permission, the user has it
- **Default role**: Determines the user's primary interface

### **Role Scopes Explained**

#### **🏢 Tenant-Wide Roles**
- Apply to the **entire institution**
- Examples: PRINCIPAL, MR, SYSTEM_ADMIN
- Users with these roles can access institution-level features

#### **🏢 Department-Specific Roles**
- Apply to **specific departments only**
- Examples: STAFF, AUDITOR
- Users can only access features for their assigned departments

#### **🏢 Hybrid Roles**
- Can be assigned in **both contexts**
- Examples: HOD, HOD_AUDITOR
- Flexible roles that work at both levels

### **Special Role: HOD_AUDITOR**
- **Combines HOD and AUDITOR permissions**
- **Automatically becomes department head** when assigned
- **Has all auditor capabilities** plus department management
- **Perfect for** department heads who also conduct audits

---

## ✅ Best Practices

### **Department Management**
1. **Start with core departments** (IT, Finance, HR)
2. **Use clear, descriptive names**
3. **Assign HODs carefully** - they have significant permissions
4. **Review department structure** regularly

### **Role Management**
1. **Use predefined roles** when possible
2. **Follow the principle of least privilege** - only grant necessary permissions
3. **Document custom roles** with clear descriptions
4. **Review role permissions** periodically

### **User Management**
1. **Always assign users to departments**
2. **Start with STAFF role** and add additional roles as needed
3. **Set appropriate default roles** for better user experience
4. **Regularly review user access** and remove unnecessary roles

### **Security Best Practices**
1. **Regular access reviews** - audit user permissions quarterly
2. **Remove unused roles** and permissions
3. **Monitor for unusual activity**
4. **Keep user information updated**

---

## 🔧 Troubleshooting

### **Common Issues and Solutions**

#### **"User can't access expected features"**
**Possible causes:**
- User doesn't have the required role
- Role doesn't have the necessary permissions
- User's default role is incorrect

**Solutions:**
1. Check user's assigned roles
2. Verify role permissions
3. Update user's default role if needed

#### **"Department already has an HOD"**
**What it means:** You're trying to assign an HOD to a department that already has one.

**Solutions:**
1. **Replace current HOD**: Confirm the replacement
2. **Remove current HOD first**: Go to department management and remove the current HOD
3. **Assign to different department**: Choose a department without an HOD

#### **"Role permissions not working"**
**Possible causes:**
- Permissions not saved properly
- Role not assigned to user
- User's default role doesn't include the permission

**Solutions:**
1. Check role permissions in the permission matrix
2. Verify the role is assigned to the user
3. Check if the user's default role has the permission

#### **"User can't log in"**
**Possible causes:**
- User account not created properly
- Email address incorrect
- User not assigned to any department

**Solutions:**
1. Verify user account exists
2. Check email address spelling
3. Ensure user is assigned to a department

### **Getting Help**
If you encounter issues not covered here:
1. **Check the system logs** for error messages
2. **Contact technical support** with specific error details
3. **Document the issue** with screenshots and steps to reproduce

---

## 📞 Support and Resources

### **Need Help?**
- **Technical Support**: Contact your IT department
- **System Documentation**: Available in the help section
- **Training Materials**: Check your institution's training portal

### **Quick Reference**
- **Institution Management**: `/manage-institutions`
- **Role Management**: `/role-management`
- **User Management**: Available in Institution Management dashboard

---

## 🎯 Summary

As a System Administrator, you have powerful tools to manage your institution's digital environment. Remember:

1. **Start simple** - Use predefined roles and basic departments
2. **Plan ahead** - Think about your institution's structure before creating roles
3. **Review regularly** - Keep user access and permissions up to date
4. **Document changes** - Keep records of role and permission modifications
5. **Test thoroughly** - Verify that roles and permissions work as expected

This system is designed to be flexible and powerful while remaining easy to use. Take your time to understand the features, and don't hesitate to experiment with different configurations to find what works best for your institution.

---

*Last updated: [Current Date]*
*Version: 1.0* 
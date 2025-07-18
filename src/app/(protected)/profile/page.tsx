"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/context/auth-context";
import { getMeApi } from "@/api/authService";
import { userService, UpdateProfileData } from "@/api/userService";
import { toast } from "react-toastify";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Loader2, User, Mail, Phone, Building, Shield } from "lucide-react";
import { PasswordChangeForm } from "@/components/Profile/PasswordChangeForm";

interface UserProfile {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  tenantId: string;
  tenantName?: string;
  department?: {
    id: string;
    name: string;
    code?: string;
  };
  verified: boolean;
  createdAt: string;
  updatedAt: string;
  // New fields from backend
  userRoles?: Array<{ id: string; name: string; isDefault?: boolean }>;
  departmentRoles?: Array<{
    id: string;
    department: { id: string; name: string };
    role: { id: string; name: string };
    isPrimaryDepartment?: boolean;
    isPrimaryRole?: boolean;
  }>;
  defaultRole?: { id: string; name: string };
}

export default function ProfilePage() {
  const { user } = useAuth();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    phone: "",
  });

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const response = await getMeApi();
      const userData = response.data;
      setProfile(userData);
      setFormData({
        firstName: userData.firstName || "",
        lastName: userData.lastName || "",
        phone: userData.phone || "",
      });
    } catch (error: any) {
      console.error("Failed to fetch profile:", error);
      toast.error("Failed to load profile information");
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSave = async () => {
    if (!profile) return;
    
    try {
      setUpdating(true);
      const updateData: UpdateProfileData = {
        firstName: formData.firstName,
        lastName: formData.lastName,
        phone: formData.phone,
      };
      
      const updatedUser = await userService.updateProfile(profile.id, updateData);
      toast.success("Profile updated successfully");
      setEditMode(false);
      await fetchProfile(); // Refresh profile data
    } catch (error: any) {
      console.error("Failed to update profile:", error);
      toast.error(error.response?.data?.message || "Failed to update profile");
    } finally {
      setUpdating(false);
    }
  };

  const handleCancel = () => {
    setFormData({
      firstName: profile?.firstName || "",
      lastName: profile?.lastName || "",
      phone: profile?.phone || "",
    });
    setEditMode(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
            Profile Not Found
          </h2>
          <p className="text-gray-600 dark:text-gray-400">
            Unable to load your profile information.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
          Profile Settings
        </h1>
        <p className="text-gray-600 dark:text-gray-400">
          Manage your account information and preferences
        </p>
      </div>

      <div className="grid gap-6">
        {/* Personal Information Card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="h-5 w-5" />
              Personal Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {editMode ? (
              <div className="grid gap-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="firstName">First Name</Label>
                    <Input
                      id="firstName"
                      value={formData.firstName}
                      onChange={(e) => handleInputChange("firstName", e.target.value)}
                      placeholder="Enter your first name"
                    />
                  </div>
                  <div>
                    <Label htmlFor="lastName">Last Name</Label>
                    <Input
                      id="lastName"
                      value={formData.lastName}
                      onChange={(e) => handleInputChange("lastName", e.target.value)}
                      placeholder="Enter your last name"
                    />
                  </div>
                </div>
                <div>
                  <Label htmlFor="phone">Phone Number</Label>
                  <Input
                    id="phone"
                    value={formData.phone}
                    onChange={(e) => handleInputChange("phone", e.target.value)}
                    placeholder="Enter your phone number"
                  />
                </div>
                <div className="flex gap-2">
                  <Button onClick={handleSave} disabled={updating}>
                    {updating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Save Changes
                  </Button>
                  <Button variant="outline" onClick={handleCancel}>
                    Cancel
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm font-medium text-gray-500">First Name</Label>
                    <p className="text-gray-900 dark:text-white">{profile.firstName}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-gray-500">Last Name</Label>
                    <p className="text-gray-900 dark:text-white">{profile.lastName}</p>
                  </div>
                </div>
                <div>
                  <Label className="text-sm font-medium text-gray-500">Phone Number</Label>
                  <p className="text-gray-900 dark:text-white">
                    {profile.phone || "Not provided"}
                  </p>
                </div>
                <Button onClick={() => setEditMode(true)}>
                  Edit Information
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Account Information Card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Mail className="h-5 w-5" />
              Account Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label className="text-sm font-medium text-gray-500">Email Address</Label>
                <p className="text-gray-900 dark:text-white">{profile.email}</p>
              </div>
              <div>
                <Label className="text-sm font-medium text-gray-500">Account Status</Label>
                <Badge variant={profile.verified ? "default" : "secondary"}>
                  {profile.verified ? "Verified" : "Unverified"}
                </Badge>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label className="text-sm font-medium text-gray-500">Member Since</Label>
                <p className="text-gray-900 dark:text-white">
                  {new Date(profile.createdAt).toLocaleDateString()}
                </p>
              </div>
              <div>
                <Label className="text-sm font-medium text-gray-500">Last Updated</Label>
                <p className="text-gray-900 dark:text-white">
                  {new Date(profile.updatedAt).toLocaleDateString()}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Organization Information Card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Building className="h-5 w-5" />
              Organization Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label className="text-sm font-medium text-gray-500">Institution</Label>
                <p className="text-gray-900 dark:text-white">
                  {profile.tenantName || "Not assigned"}
                </p>
              </div>
              <div>
                <Label className="text-sm font-medium text-gray-500">Department</Label>
                <p className="text-gray-900 dark:text-white">
                  {profile.department?.name || "Not assigned"}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Roles Information Card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5" />
              Roles & Permissions
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <Label className="text-sm font-medium text-gray-500">Your Roles</Label>
              <div className="flex flex-wrap gap-2">
                {/* Global roles */}
                {Array.isArray(profile.userRoles) && profile.userRoles.length > 0 ? (
                  profile.userRoles.map((role) => (
                    <Badge key={role.id} variant={profile.defaultRole?.id === role.id ? "default" : "outline"}>
                      {role.name}
                      {profile.defaultRole?.id === role.id && " (Default)"}
                    </Badge>
                  ))
                ) : (
                  <span>No global roles assigned</span>
                )}
              </div>
              <Label className="text-sm font-medium text-gray-500 mt-2">Department Roles</Label>
              <div className="flex flex-wrap gap-2">
                {Array.isArray(profile.departmentRoles) && profile.departmentRoles.length > 0 ? (
                  profile.departmentRoles.map((dr) => (
                    <Badge key={dr.id} variant={profile.defaultRole?.id === dr.role.id ? "default" : "outline"}>
                      {dr.role.name} ({dr.department.name})
                      {profile.defaultRole?.id === dr.role.id && " (Default)"}
                    </Badge>
                  ))
                ) : (
                  <span>No department roles assigned</span>
                )}
              </div>
              {/* Show default role summary */}
              {profile.defaultRole && (
                <div className="mt-2">
                  <Label className="text-sm font-medium text-gray-500">Default Role</Label>
                  <Badge variant="default">{profile.defaultRole.name}</Badge>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Password Change Form */}
        <PasswordChangeForm onSuccess={() => {
          // Optionally refresh profile data or show success message
          toast.success("Password updated successfully");
        }} />
      </div>
    </div>
  );
} 
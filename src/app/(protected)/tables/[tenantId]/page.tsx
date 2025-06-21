"use client";
import { useParams } from "next/navigation";
import { useTenantsStore } from "@/store/tenantsStore";
import { useState, useEffect } from "react";
import Image from "next/image";
import { useAuth } from "@/context/auth-context";
import { dashboardService } from "@/api/dashboardService";
import { Users, Building, Globe, Calendar, Mail, Phone, Award, MapPin, Clock, TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";

const TABS = ["Overview", "Analytics", "Users", "Departments"];

function EditProfileModal({ tenant, open, onClose }: { tenant: any, open: boolean, onClose: () => void }) {
  const [form, setForm] = useState({ ...tenant });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const updateTenantInStore = useTenantsStore((state) => state.updateTenantInStore);
  const { token } = useAuth();

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      // Call the backend API to update the tenant
      const res = await fetch(`https://auth-mfby.onrender.com/api/tenants/${form.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(form),
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message || "Failed to update profile.");
      }
      const data = await res.json();
      updateTenantInStore(data.tenant);
      setMessage("Profile updated!");
      setTimeout(() => {
        setMessage(null);
        onClose();
      }, 1000);
    } catch (err: any) {
      setMessage(err.message || "Failed to update profile.");
    } finally {
      setSaving(false);
    }
  };

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white dark:bg-gray-900 rounded-xl shadow-lg p-8 w-full max-w-lg">
        <h2 className="text-xl font-bold mb-4">Edit Profile</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Name</label>
            <input name="name" value={form.name} onChange={handleChange} className="w-full border rounded px-3 py-2" required />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Domain</label>
            <input name="domain" value={form.domain} onChange={handleChange} className="w-full border rounded px-3 py-2" required />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Email</label>
            <input name="email" value={form.email} onChange={handleChange} className="w-full border rounded px-3 py-2" required />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Phone</label>
            <input name="phone" value={form.phone || ""} onChange={handleChange} className="w-full border rounded px-3 py-2" />
          </div>
          <div className="flex gap-2 mt-4">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded bg-gray-200 dark:bg-gray-700">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded bg-blue-600 text-white" disabled={saving}>
              {saving ? "Saving..." : "Save"}
            </button>
          </div>
          {message && <div className="text-green-600 text-sm mt-2">{message}</div>}
        </form>
      </div>
    </div>
  );
}

export default function TenantProfilePage() {
  const { tenantId } = useParams();
  const tenant = useTenantsStore((state) => state.getTenantById(tenantId as string));
  const [activeTab, setActiveTab] = useState("Overview");
  const [editOpen, setEditOpen] = useState(false);
  const [analytics, setAnalytics] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const { token } = useAuth();

  useEffect(() => {
    if (tenantId && token) {
      setLoading(true);
      dashboardService.getTenantAnalytics(tenantId as string)
        .then((data) => {
          setAnalytics(data);
        })
        .catch((error) => {
          console.error("Error fetching analytics:", error);
        })
        .finally(() => {
          setLoading(false);
        });
    }
  }, [tenantId, token]);

  if (!tenant) return <div className="p-8 text-center">Loading...</div>;

  const formatDate = (dateString: string | undefined) => {
    if (!dateString) return "Unknown";
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
    } catch {
      return "Unknown";
    }
  };

  return (
    <div className="max-w-7xl mx-auto mt-10 px-4">
      {/* Header */}
      <div className="flex items-center gap-6 mb-8 bg-white dark:bg-gray-900 rounded-xl shadow p-6">
        <Image
          src={tenant.logoUrl || "/default-logo.png"}
          alt={tenant.name}
          width={80}
          height={80}
          className="rounded-full border"
        />
        <div className="flex-1">
          <h1 className="text-3xl font-bold">{tenant.name}</h1>
          <div className="flex gap-2 mt-2">
            <span className="text-sm text-gray-500">{tenant.domain}</span>
            <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${
              tenant.status === "ACTIVE"
                ? "bg-green-100 text-green-800"
                : tenant.status === "PENDING"
                ? "bg-yellow-100 text-yellow-800"
                : "bg-red-100 text-red-800"
            }`}>
              {tenant.status}
            </span>
          </div>
          <div className="text-sm text-gray-500">{tenant.type}</div>
        </div>
        <div className="ml-auto">
          <button className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 transition" onClick={() => setEditOpen(true)}>
            Edit Profile
          </button>
        </div>
      </div>

      {/* Quick Stats */}
      {analytics && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <div className="bg-white dark:bg-gray-900 rounded-xl shadow p-6">
            <div className="flex items-center gap-3">
              <Users className="h-8 w-8 text-blue-600" />
              <div>
                <div className="text-2xl font-bold">{analytics.userCount}</div>
                <div className="text-sm text-gray-500">Total Users</div>
              </div>
            </div>
          </div>
          <div className="bg-white dark:bg-gray-900 rounded-xl shadow p-6">
            <div className="flex items-center gap-3">
              <Building className="h-8 w-8 text-green-600" />
              <div>
                <div className="text-2xl font-bold">{analytics.departmentCount}</div>
                <div className="text-sm text-gray-500">Departments</div>
              </div>
            </div>
          </div>
          <div className="bg-white dark:bg-gray-900 rounded-xl shadow p-6">
            <div className="flex items-center gap-3">
              <Globe className="h-8 w-8 text-purple-600" />
              <div>
                <div className="text-2xl font-bold">{analytics.campusCount}</div>
                <div className="text-sm text-gray-500">Campuses</div>
              </div>
            </div>
          </div>
          <div className="bg-white dark:bg-gray-900 rounded-xl shadow p-6">
            <div className="flex items-center gap-3">
              <TrendingUp className="h-8 w-8 text-orange-600" />
              <div>
                <div className="text-2xl font-bold">{analytics.activeUserCount}</div>
                <div className="text-sm text-gray-500">Active Users</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-4 border-b mb-6">
        {TABS.map(tab => (
          <button
            key={tab}
            className={cn(
              "pb-2 px-4 text-lg font-medium border-b-2 transition",
              activeTab === tab
                ? "border-blue-600 text-blue-600"
                : "border-transparent text-gray-500 hover:text-blue-600"
            )}
            onClick={() => setActiveTab(tab)}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div>
        {activeTab === "Overview" && (
          <div className="bg-white dark:bg-gray-900 rounded-xl shadow p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <Mail className="h-5 w-5 text-gray-400" />
                  <div>
                    <div className="text-sm text-gray-500">Email</div>
                    <div className="font-medium">{tenant.email}</div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Phone className="h-5 w-5 text-gray-400" />
                  <div>
                    <div className="text-sm text-gray-500">Phone</div>
                    <div className="font-medium">{tenant.phone || "—"}</div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Award className="h-5 w-5 text-gray-400" />
                  <div>
                    <div className="text-sm text-gray-500">Accreditation</div>
                    <div className="font-medium">{tenant.accreditationNumber || "—"}</div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Calendar className="h-5 w-5 text-gray-400" />
                  <div>
                    <div className="text-sm text-gray-500">Established</div>
                    <div className="font-medium">{tenant.establishedYear || "—"}</div>
                  </div>
                </div>
              </div>
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <MapPin className="h-5 w-5 text-gray-400" />
                  <div>
                    <div className="text-sm text-gray-500">Timezone</div>
                    <div className="font-medium">{tenant.timezone || "—"}</div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Clock className="h-5 w-5 text-gray-400" />
                  <div>
                    <div className="text-sm text-gray-500">Created</div>
                    <div className="font-medium">{formatDate(tenant.createdAt)}</div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Clock className="h-5 w-5 text-gray-400" />
                  <div>
                    <div className="text-sm text-gray-500">Last Updated</div>
                    <div className="font-medium">{formatDate(tenant.updatedAt)}</div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Users className="h-5 w-5 text-gray-400" />
                  <div>
                    <div className="text-sm text-gray-500">Created By</div>
                    <div className="font-medium">{tenant.createdBy || "—"}</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
        
        {activeTab === "Analytics" && (
          <div className="space-y-6">
            {loading ? (
              <div className="bg-white dark:bg-gray-900 rounded-xl shadow p-6">
                <div className="text-center">Loading analytics...</div>
              </div>
            ) : analytics ? (
              <>
                <div className="bg-white dark:bg-gray-900 rounded-xl shadow p-6">
                  <h3 className="text-lg font-semibold mb-4">User Growth</h3>
                  <div className="space-y-2">
                    {analytics.userGrowth.map((growth: any, index: number) => (
                      <div key={index} className="flex justify-between items-center p-2 bg-gray-50 dark:bg-gray-800 rounded">
                        <span className="text-sm">{formatDate(growth.createdAt)}</span>
                        <span className="text-sm font-medium">{growth._count.id} users</span>
                      </div>
                    ))}
                  </div>
                </div>
                
                <div className="bg-white dark:bg-gray-900 rounded-xl shadow p-6">
                  <h3 className="text-lg font-semibold mb-4">Recent Users</h3>
                  <div className="space-y-3">
                    {analytics.recentUsers.map((user: any) => (
                      <div key={user.id} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded">
                        <div>
                          <div className="font-medium">{user.firstName} {user.lastName}</div>
                          <div className="text-sm text-gray-500">{user.email}</div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className={`px-2 py-1 rounded text-xs ${
                            user.verified 
                              ? "bg-green-100 text-green-800" 
                              : "bg-yellow-100 text-yellow-800"
                          }`}>
                            {user.verified ? "Verified" : "Pending"}
                          </span>
                          <span className="text-xs text-gray-500">
                            {formatDate(user.createdAt)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            ) : (
              <div className="bg-white dark:bg-gray-900 rounded-xl shadow p-6">
                <div className="text-center text-gray-500">No analytics data available</div>
              </div>
            )}
          </div>
        )}
        
        {activeTab === "Users" && (
          <div className="bg-white dark:bg-gray-900 rounded-xl shadow p-6">
            <div className="text-gray-500">Users management coming soon...</div>
          </div>
        )}
        
        {activeTab === "Departments" && (
          <div className="bg-white dark:bg-gray-900 rounded-xl shadow p-6">
            <div className="text-gray-500">Departments management coming soon...</div>
          </div>
        )}
      </div>
      
      <EditProfileModal tenant={tenant} open={editOpen} onClose={() => setEditOpen(false)} />
    </div>
  );
}
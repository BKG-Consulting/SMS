"use client";
import { useParams } from "next/navigation";
import { useTenantsStore } from "@/store/tenantsStore";
import { useState } from "react";
import Image from "next/image";
import { useAuth } from "@/context/auth-context";

const TABS = ["Profile", "Departments", "Users"];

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
      const res = await fetch(`http://localhost:4000/api/tenants/${form.id}`, {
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
  const [activeTab, setActiveTab] = useState("Profile");
  const [editOpen, setEditOpen] = useState(false);

  if (!tenant) return <div className="p-8 text-center">Loading...</div>;

  return (
    <div className="max-w-5xl mx-auto mt-10">
      {/* Header */}
      <div className="flex items-center gap-6 mb-8 bg-white dark:bg-gray-900 rounded-xl shadow p-6">
        <Image
          src={tenant.logoUrl || "/default-logo.png"}
          alt={tenant.name}
          width={80}
          height={80}
          className="rounded-full border"
        />
        <div>
          <h1 className="text-3xl font-bold">{tenant.name}</h1>
          <div className="flex gap-2 mt-2">
            <span className="text-sm text-gray-500">{tenant.domain}</span>
            <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${
              tenant.status === "ACTIVE"
                ? "bg-green-100 text-green-800"
                : "bg-yellow-100 text-yellow-800"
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

      {/* Tabs */}
      <div className="flex gap-4 border-b mb-6">
        {TABS.map(tab => (
          <button
            key={tab}
            className={`pb-2 px-4 text-lg font-medium border-b-2 transition ${
              activeTab === tab
                ? "border-blue-600 text-blue-600"
                : "border-transparent text-gray-500 hover:text-blue-600"
            }`}
            onClick={() => setActiveTab(tab)}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div>
        {activeTab === "Profile" && (
          <div className="bg-white dark:bg-gray-900 rounded-xl shadow p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <div className="text-sm text-gray-500">Email</div>
                <div className="font-medium">{tenant.email}</div>
              </div>
              <div>
                <div className="text-sm text-gray-500">Phone</div>
                <div className="font-medium">{tenant.phone || "—"}</div>
              </div>
              <div>
                <div className="text-sm text-gray-500">Accreditation</div>
                <div className="font-medium">{tenant.accreditationNumber || "—"}</div>
              </div>
              <div>
                <div className="text-sm text-gray-500">Established</div>
                <div className="font-medium">{tenant.establishedYear || "—"}</div>
              </div>
              {/* Add more fields as needed */}
            </div>
          </div>
        )}
        {activeTab === "Departments" && (
          <div>
            {/* Departments table/list goes here */}
            <div className="text-gray-500">Departments management coming soon...</div>
          </div>
        )}
        {activeTab === "Users" && (
          <div>
            {/* Users table/list goes here */}
            <div className="text-gray-500">Users management coming soon...</div>
          </div>
        )}
      </div>
      <EditProfileModal tenant={tenant} open={editOpen} onClose={() => setEditOpen(false)} />
    </div>
  );
}
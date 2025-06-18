import React, { ChangeEvent, memo } from "react";
import InputGroup from "@/components/FormElements/InputGroup";
import { TenantFormData, TenantFormErrors } from "@/types/institution";

interface AdminDetailsProps {
  data: TenantFormData;
  errors: TenantFormErrors;
  handleChange: (e: ChangeEvent<HTMLInputElement>) => void;
  loading: boolean;
}

const AdminDetails = memo(({ data, errors, handleChange, loading }: AdminDetailsProps) => (
  <div className="space-y-6">
    <h2 className="text-2xl font-bold">System Admin</h2>
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
      <InputGroup
        label="Admin Email"
        name="adminUser.email"
        value={data.adminUser.email}
        onChange={handleChange}
        required
        type="email"
        placeholder="e.g., admin@example.ac.ke"
        error={errors.adminUser?.email}
        disabled={loading}
      />
      <InputGroup
        label="First Name"
        name="adminUser.firstName"
        value={data.adminUser.firstName}
        onChange={handleChange}
        required
        placeholder="e.g., John"
        error={errors.adminUser?.firstName}
        disabled={loading}
      />
      <InputGroup
        label="Last Name"
        name="adminUser.lastName"
        value={data.adminUser.lastName}
        onChange={handleChange}
        required
        placeholder="e.g., Doe"
        error={errors.adminUser?.lastName}
        disabled={loading}
      />
      <InputGroup
        label="Password"
        name="adminUser.password"
        value={data.adminUser.password || ""}
        onChange={handleChange}
        required
        type="password"
        placeholder="Enter password"
        error={errors.adminUser?.password}
        disabled={loading}
      />
    </div>
  </div>
));

export default AdminDetails;
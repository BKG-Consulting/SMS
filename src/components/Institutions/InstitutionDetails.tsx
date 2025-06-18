import React, { ChangeEvent, memo } from "react";
import InputGroup from "@/components/FormElements/InputGroup";
import Select from "@/components/FormElements/select";
import timezones from "@/utils/timezones.json";
import { TenantFormData, TenantFormErrors } from "@/types/institution";

interface InstitutionDetailsProps {
  data: TenantFormData;
  errors: TenantFormErrors;
  handleChange: (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;
  loading: boolean;
}

const InstitutionDetails = memo(({ data, errors, handleChange, loading }: InstitutionDetailsProps) => (
  <div className="space-y-6">
    <h2 className="text-2xl font-bold">Institution Details</h2>
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
      <InputGroup
        label="Name"
        name="name"
        value={data.name}
        onChange={handleChange}
        required
        placeholder="Enter institution name"
        error={errors.name}
        disabled={loading}
      />
      <InputGroup
        label="Domain"
        name="domain"
        value={data.domain}
        onChange={handleChange}
        required
        placeholder="e.g., www.example.ac.ke"
        error={errors.domain}
        disabled={loading}
      />
      <InputGroup
        label="Contact Email"
        name="email"
        value={data.email}
        onChange={handleChange}
        required
        type="email"
        placeholder="e.g., info@example.ac.ke"
        error={errors.email}
        disabled={loading}
      />
      <InputGroup
        label="Logo URL"
        name="logoUrl"
        value={data.logoUrl || ""}
        onChange={handleChange}
        placeholder="Enter logo URL (optional)"
        error={errors.logoUrl}
        disabled={loading}
      />
      <InputGroup
        label="Phone"
        name="phone"
        value={data.phone || ""}
        onChange={handleChange}
        placeholder="e.g., +254721981084"
        error={errors.phone}
        disabled={loading}
      />
      <InputGroup
        label="Accreditation Number"
        name="accreditationNumber"
        value={data.accreditationNumber || ""}
        onChange={handleChange}
        placeholder="e.g., CUE-123456"
        error={errors.accreditationNumber}
        disabled={loading}
      />
      <InputGroup
        label="Established Year"
        name="establishedYear"
        value={data.establishedYear || ""}
        onChange={handleChange}
        placeholder="e.g., 2013"
        error={errors.establishedYear}
        disabled={loading}
      />
      <Select
        label="Timezone"
        name="timezone"
        value={data.timezone || ""}
        onChange={handleChange}
        items={timezones.map((tz, idx) => ({
          label: tz.text,
          value: tz.utc?.[0] || tz.value || "",
          key: `${tz.utc?.[0] || tz.value || "tz"}-${idx}`,
        }))}
        placeholder="Select timezone"
        error={errors.timezone}
        disabled={loading}
      />
      <InputGroup
        label="Currency"
        name="currency"
        value={data.currency || ""}
        onChange={handleChange}
        placeholder="e.g., KES"
        error={errors.currency}
        disabled={loading}
      />
      <Select
        label="Type"
        name="type"
        value={data.type}
        onChange={handleChange}
        items={[
          { label: "University", value: "UNIVERSITY", key: "UNIVERSITY" },
          { label: "College", value: "COLLEGE", key: "COLLEGE" },
          { label: "School", value: "SCHOOL", key: "SCHOOL" },
          { label: "Institute", value: "INSTITUTE", key: "INSTITUTE" },
          { label: "Other", value: "OTHER", key: "OTHER" },
        ]}
        required
        placeholder="Select institution type"
        error={errors.type}
        disabled={loading}
      />
    </div>
  </div>
));

export default InstitutionDetails;
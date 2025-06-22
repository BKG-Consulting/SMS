import React, { ChangeEvent, memo } from "react";
import InputGroup from "@/components/FormElements/InputGroup";
import Select from "@/components/FormElements/select";
import timezones from "@/utils/timezones.json";
import counties from "@/utils/kenyan-counties.json";
import { TenantFormData, TenantFormErrors } from "@/types/institution";

interface InstitutionDetailsProps {
  data: TenantFormData;
  errors: TenantFormErrors;
  handleChange: (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;
  loading: boolean;
}

const InstitutionDetails = memo(({ data, errors, handleChange, loading }: InstitutionDetailsProps) => (
  <div className="space-y-8">
    <div className="text-center">
      <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
        Institution Details
      </h2>
      <p className="text-gray-600 dark:text-gray-400">
        Provide the basic information about your institution
      </p>
    </div>

    {/* Basic Information Section */}
    <div className="bg-gray-50 dark:bg-gray-800/50 rounded-xl p-6">
      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
        <div className="w-2 h-2 bg-blue-500 rounded-full mr-3"></div>
        Basic Information
      </h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <InputGroup
          label="Institution Name"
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
          label="Phone Number"
          name="phone"
          value={data.phone || ""}
          onChange={handleChange}
          placeholder="e.g., +254721981084"
          error={errors.phone}
          disabled={loading}
        />
      </div>
    </div>

    {/* Location Information Section */}
    <div className="bg-gray-50 dark:bg-gray-800/50 rounded-xl p-6">
      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
        <div className="w-2 h-2 bg-green-500 rounded-full mr-3"></div>
        Location Details
      </h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <InputGroup
          label="Address"
          name="address"
          value={data.address || ""}
          onChange={handleChange}
          placeholder="Enter street address"
          error={errors.address}
          disabled={loading}
        />
        <InputGroup
          label="City"
          name="city"
          value={data.city || ""}
          onChange={handleChange}
          placeholder="Enter city name"
          error={errors.city}
          disabled={loading}
        />
        <Select
          label="County"
          name="county"
          value={data.county || ""}
          onChange={handleChange}
          items={counties.map((county) => ({
            label: county,
            value: county,
            key: county,
          }))}
          placeholder="Select county"
          error={errors.county}
          disabled={loading}
          required
        />
      </div>
    </div>

    {/* Institution Details Section */}
    <div className="bg-gray-50 dark:bg-gray-800/50 rounded-xl p-6">
      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
        <div className="w-2 h-2 bg-purple-500 rounded-full mr-3"></div>
        Institution Details
      </h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Select
          label="Institution Type"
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
        <InputGroup
          label="Logo URL"
          name="logoUrl"
          value={data.logoUrl || ""}
          onChange={handleChange}
          placeholder="Enter logo URL (optional)"
          error={errors.logoUrl}
          disabled={loading}
        />
      </div>
    </div>

    {/* System Configuration Section */}
    <div className="bg-gray-50 dark:bg-gray-800/50 rounded-xl p-6">
      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
        <div className="w-2 h-2 bg-orange-500 rounded-full mr-3"></div>
        System Configuration
      </h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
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
      </div>
    </div>
  </div>
));

export default InstitutionDetails;
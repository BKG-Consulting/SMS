import React, { ChangeEvent, memo } from "react";
import InputGroup from "@/components/FormElements/InputGroup";
import Select from "@/components/FormElements/select";
import timezones from "@/utils/timezones.json";
import counties from "@/utils/kenyan-counties.json";
import { StreamlinedTenantFormData, StreamlinedTenantFormErrors } from "@/types/streamlined-institution";

interface StreamlinedInstitutionDetailsProps {
  data: StreamlinedTenantFormData;
  errors: StreamlinedTenantFormErrors;
  handleChange: (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;
  loading: boolean;
}

const StreamlinedInstitutionDetails = memo(({ data, errors, handleChange, loading }: StreamlinedInstitutionDetailsProps) => (
  <div className="space-y-8">
    <div className="text-center">
      <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
        🏛️ Institution Details
      </h2>
      <p className="text-gray-600 dark:text-gray-400">
        Essential information about your institution
      </p>
    </div>

    {/* Essential Information Section */}
    <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-xl p-6 border border-blue-200 dark:border-blue-800">
      <h3 className="text-lg font-semibold text-blue-900 dark:text-blue-100 mb-4 flex items-center">
        <div className="w-2 h-2 bg-blue-500 rounded-full mr-3"></div>
        Essential Information
      </h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <InputGroup
          label="Institution Name"
          name="name"
          value={data.name}
          onChange={handleChange}
          required
          placeholder="e.g., University of Technology"
          error={errors.name}
          disabled={loading}
        />
        <InputGroup
          label="Domain"
          name="domain"
          value={data.domain}
          onChange={handleChange}
          required
          placeholder="e.g., www.university.ac.ke"
          error={errors.domain}
          disabled={loading}
        />
        <InputGroup
          label="Institution Email"
          name="email"
          value={data.email}
          onChange={handleChange}
          required
          type="email"
          placeholder="e.g., info@university.ac.ke"
          error={errors.email}
          disabled={loading}
        />
        <InputGroup
          label="Phone Number"
          name="phone"
          value={data.phone}
          onChange={handleChange}
          required
          placeholder="e.g., +254721981084"
          error={errors.phone}
          disabled={loading}
        />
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
          label="Logo URL (Optional)"
          name="logoUrl"
          value={data.logoUrl || ""}
          onChange={handleChange}
          placeholder="https://example.com/logo.png"
          error={errors.logoUrl}
          disabled={loading}
        />
      </div>
    </div>

    {/* Location Information Section */}
    <div className="bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 rounded-xl p-6 border border-green-200 dark:border-green-800">
      <h3 className="text-lg font-semibold text-green-900 dark:text-green-100 mb-4 flex items-center">
        <div className="w-2 h-2 bg-green-500 rounded-full mr-3"></div>
        Location Details
      </h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="md:col-span-2">
          <InputGroup
            label="Address"
            name="address"
            value={data.address}
            onChange={handleChange}
            required
            placeholder="Enter complete street address"
            error={errors.address}
            disabled={loading}
          />
        </div>
        <InputGroup
          label="City"
          name="city"
          value={data.city}
          onChange={handleChange}
          required
          placeholder="Enter city name"
          error={errors.city}
          disabled={loading}
        />
        <Select
          label="County"
          name="county"
          value={data.county}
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
        <InputGroup
          label="Country"
          name="country"
          value={data.country}
          onChange={handleChange}
          placeholder="Kenya"
          error={errors.country}
          disabled={loading}
        />
        <InputGroup
          label="Postal Code (Optional)"
          name="postalCode"
          value={data.postalCode || ""}
          onChange={handleChange}
          placeholder="e.g., 00100"
          error={errors.postalCode}
          disabled={loading}
        />
      </div>
    </div>

    {/* Additional Details Section */}
    <div className="bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 rounded-xl p-6 border border-purple-200 dark:border-purple-800">
      <h3 className="text-lg font-semibold text-purple-900 dark:text-purple-100 mb-4 flex items-center">
        <div className="w-2 h-2 bg-purple-500 rounded-full mr-3"></div>
        Additional Details
      </h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <InputGroup
          label="Accreditation Number (Optional)"
          name="accreditationNumber"
          value={data.accreditationNumber || ""}
          onChange={handleChange}
          placeholder="e.g., CUE-123456"
          error={errors.accreditationNumber}
          disabled={loading}
        />
        <InputGroup
          label="Established Year (Optional)"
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
          value={data.timezone}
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
          value={data.currency}
          onChange={handleChange}
          placeholder="KES"
          error={errors.currency}
          disabled={loading}
        />
      </div>
    </div>

    {/* Info Note */}
    <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-xl p-4">
      <div className="flex items-start">
        <div className="flex-shrink-0">
          <svg className="h-5 w-5 text-blue-400" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
        </div>
        <div className="ml-3">
          <p className="text-sm text-blue-800 dark:text-blue-200">
            <strong>Note:</strong> This information will be used for the main campus and primary contact details. 
            You can add additional campuses and contacts after institution creation.
          </p>
        </div>
      </div>
    </div>
  </div>
));

StreamlinedInstitutionDetails.displayName = "StreamlinedInstitutionDetails";

export default StreamlinedInstitutionDetails;

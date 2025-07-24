import React, { ChangeEvent, memo } from "react";
import InputGroup from "@/components/FormElements/InputGroup";
import { StreamlinedTenantFormData, StreamlinedTenantFormErrors } from "@/types/streamlined-institution";

interface StreamlinedAdminDetailsProps {
  data: StreamlinedTenantFormData;
  errors: StreamlinedTenantFormErrors;
  handleChange: (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;
  loading: boolean;
}

const StreamlinedAdminDetails = memo(({ data, errors, handleChange, loading }: StreamlinedAdminDetailsProps) => (
  <div className="space-y-8">
    <div className="text-center">
      <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
        👤 Administrator Setup
      </h2>
      <p className="text-gray-600 dark:text-gray-400">
        Create the primary administrator account for your institution
      </p>
    </div>

    {/* Contact Person Section */}
    <div className="bg-gradient-to-r from-blue-50 to-cyan-50 dark:from-blue-900/20 dark:to-cyan-900/20 rounded-xl p-6 border border-blue-200 dark:border-blue-800">
      <h3 className="text-lg font-semibold text-blue-900 dark:text-blue-100 mb-4 flex items-center">
        <div className="w-2 h-2 bg-blue-500 rounded-full mr-3"></div>
        Primary Contact Person
      </h3>
      <div className="grid grid-cols-1 gap-6">
        <InputGroup
          label="Contact Person"
          name="contactPerson"
          value={data.contactPerson}
          onChange={handleChange}
          required
          placeholder="e.g., Dr. John Doe, Registrar"
          error={errors.contactPerson}
          disabled={loading}
        />
      </div>
    </div>

    {/* System Administrator Account Section */}
    <div className="bg-gradient-to-r from-emerald-50 to-green-50 dark:from-emerald-900/20 dark:to-green-900/20 rounded-xl p-6 border border-emerald-200 dark:border-emerald-800">
      <h3 className="text-lg font-semibold text-emerald-900 dark:text-emerald-100 mb-4 flex items-center">
        <div className="w-2 h-2 bg-emerald-500 rounded-full mr-3"></div>
        System Administrator Account
      </h3>
      <div className="space-y-4 mb-6">
        <div className="bg-emerald-100 dark:bg-emerald-900/40 border border-emerald-300 dark:border-emerald-700 rounded-lg p-4">
          <div className="flex items-start">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-emerald-600 dark:text-emerald-400" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <p className="text-sm text-emerald-800 dark:text-emerald-200">
                <strong>Note:</strong> This account will have full administrative privileges for your institution. 
                Choose credentials carefully and ensure they are secure.
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <InputGroup
          label="Admin First Name"
          name="adminUser.firstName"
          value={data.adminUser.firstName}
          onChange={handleChange}
          required
          placeholder="e.g., Jane"
          error={errors.adminUser?.firstName}
          disabled={loading}
        />
        <InputGroup
          label="Admin Last Name"
          name="adminUser.lastName"
          value={data.adminUser.lastName}
          onChange={handleChange}
          required
          placeholder="e.g., Smith"
          error={errors.adminUser?.lastName}
          disabled={loading}
        />
        <InputGroup
          label="Admin Email"
          name="adminUser.email"
          value={data.adminUser.email}
          onChange={handleChange}
          required
          type="email"
          placeholder="e.g., admin@university.ac.ke"
          error={errors.adminUser?.email}
          disabled={loading}
        />
        <div className="md:col-span-2">
          <InputGroup
            label="Admin Password"
            name="adminUser.password"
            value={data.adminUser.password}
            onChange={handleChange}
            required
            type="password"
            placeholder="Enter secure password"
            error={errors.adminUser?.password}
            disabled={loading}
          />
        </div>
      </div>
    </div>

    {/* Password Requirements Section - Removed since password is in admin section */}
    
    {/* Account Summary Section */}
    <div className="bg-gradient-to-r from-purple-50 to-indigo-50 dark:from-purple-900/20 dark:to-indigo-900/20 rounded-xl p-6 border border-purple-200 dark:border-purple-800">
      <h3 className="text-lg font-semibold text-purple-900 dark:text-purple-100 mb-4 flex items-center">
        <div className="w-2 h-2 bg-purple-500 rounded-full mr-3"></div>
        Account Summary
      </h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-2">
          <h4 className="font-medium text-purple-800 dark:text-purple-200">Primary Contact:</h4>
          <p className="text-sm text-purple-700 dark:text-purple-300">
            {data.contactPerson}
          </p>
        </div>
        <div className="space-y-2">
          <h4 className="font-medium text-purple-800 dark:text-purple-200">System Administrator:</h4>
          <p className="text-sm text-purple-700 dark:text-purple-300">
            {data.adminUser.firstName} {data.adminUser.lastName}
          </p>
          <p className="text-sm text-purple-700 dark:text-purple-300">
            {data.adminUser.email}
          </p>
        </div>
      </div>
    </div>

    {/* Security Notice */}
    <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-4">
      <div className="flex items-start">
        <div className="flex-shrink-0">
          <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
        </div>
        <div className="ml-3">
          <p className="text-sm text-red-800 dark:text-red-200">
            <strong>Security Notice:</strong> The administrator account will have full access to your institution's data. 
            Ensure the person receiving these credentials is authorized and trusted. The temporary password must be 
            changed on first login for security compliance.
          </p>
        </div>
      </div>
    </div>
  </div>
));

StreamlinedAdminDetails.displayName = "StreamlinedAdminDetails";

export default StreamlinedAdminDetails;

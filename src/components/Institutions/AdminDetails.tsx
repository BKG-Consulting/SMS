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
  <div className="space-y-8">
    <div className="text-center">
      <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
        System Administrator
      </h2>
      <p className="text-gray-600 dark:text-gray-400">
        Create the primary administrator account for your institution
      </p>
    </div>

    {/* Admin Account Information */}
    <div className="bg-gray-50 dark:bg-gray-800/50 rounded-xl p-6">
      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
        <div className="w-2 h-2 bg-blue-500 rounded-full mr-3"></div>
        Account Information
      </h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <InputGroup
          label="Email Address"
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
          label="Password"
          name="adminUser.password"
          value={data.adminUser.password || ""}
          onChange={handleChange}
          required
          type="password"
          placeholder="Enter a strong password"
          error={errors.adminUser?.password}
          disabled={loading}
        />
      </div>
    </div>

    {/* Personal Information */}
    <div className="bg-gray-50 dark:bg-gray-800/50 rounded-xl p-6">
      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
        <div className="w-2 h-2 bg-green-500 rounded-full mr-3"></div>
        Personal Information
      </h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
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
      </div>
    </div>

    {/* Security Notice */}
    <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
      <div className="flex items-start">
        <svg className="w-5 h-5 text-blue-500 mr-3 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
        </svg>
        <div>
          <h4 className="text-sm font-medium text-blue-800 dark:text-blue-200 mb-1">
            Important Security Information
          </h4>
          <p className="text-sm text-blue-700 dark:text-blue-300">
            This administrator account will have full access to manage your institution. 
            Please ensure you use a strong password and keep the credentials secure.
          </p>
        </div>
      </div>
    </div>
  </div>
));

export default AdminDetails;
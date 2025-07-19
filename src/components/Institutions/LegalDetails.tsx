import React, { ChangeEvent, memo } from "react";
import InputGroup from "@/components/FormElements/InputGroup";
import Select from "@/components/FormElements/select";
import { TenantFormData, TenantFormErrors } from "@/types/institution";

interface LegalDetailsProps {
  data: TenantFormData;
  errors: TenantFormErrors;
  handleChange: (e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => void;
  loading: boolean;
}

const LegalDetails = memo(({ data, errors, handleChange, loading }: LegalDetailsProps) => (
  <div className="space-y-8">
    <div className="text-center">
      <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
        Legal & Compliance
      </h2>
      <p className="text-gray-600 dark:text-gray-400">
        Provide legal and compliance information for your institution
      </p>
    </div>

    {/* Legal Information Section */}
    <div className="bg-gray-50 dark:bg-gray-800/50 rounded-xl p-6">
      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
        <div className="w-2 h-2 bg-red-500 rounded-full mr-3"></div>
        Legal Information
      </h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <InputGroup
          label="Legal Name"
          name="legalName"
          value={data.legalName}
          onChange={handleChange}
          required
          placeholder="Official legal name of the institution"
          error={errors.legalName}
          disabled={loading}
        />
        
        <InputGroup
          label="Registration Number"
          name="registrationNumber"
          value={data.registrationNumber}
          onChange={handleChange}
          placeholder="e.g., CUE-123456"
          error={errors.registrationNumber}
          disabled={loading}
        />
      </div>
    </div>

    {/* Contact Person Section */}
    <div className="bg-gray-50 dark:bg-gray-800/50 rounded-xl p-6">
      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
        <div className="w-2 h-2 bg-blue-500 rounded-full mr-3"></div>
        Primary Contact Person
      </h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <InputGroup
          label="Contact Person Name"
          name="contactPerson"
          value={data.contactPerson}
          onChange={handleChange}
          required
          placeholder="Full name of primary contact"
          error={errors.contactPerson}
          disabled={loading}
        />
        
        <InputGroup
          label="Contact Email"
          name="contactEmail"
          value={data.contactEmail}
          onChange={handleChange}
          required
          type="email"
          placeholder="contact@institution.edu"
          error={errors.contactEmail}
          disabled={loading}
        />
        
        <InputGroup
          label="Contact Phone"
          name="contactPhone"
          value={data.contactPhone}
          onChange={handleChange}
          required
          placeholder="+254721981084"
          error={errors.contactPhone}
          disabled={loading}
        />
      </div>
    </div>

    {/* Subscription & Billing Section */}
    <div className="bg-gray-50 dark:bg-gray-800/50 rounded-xl p-6">
      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
        <div className="w-2 h-2 bg-green-500 rounded-full mr-3"></div>
        Subscription & Billing
      </h3>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Select
          label="Subscription Plan"
          name="subscriptionPlan"
          value={data.subscriptionPlan}
          onChange={handleChange}
          items={[
            { label: "Basic", value: "BASIC", key: "BASIC" },
            { label: "Professional", value: "PROFESSIONAL", key: "PROFESSIONAL" },
            { label: "Enterprise", value: "ENTERPRISE", key: "ENTERPRISE" },
            { label: "Custom", value: "CUSTOM", key: "CUSTOM" },
          ]}
          placeholder="Select subscription plan"
          error={errors.subscriptionPlan}
          disabled={loading}
        />
        
        <InputGroup
          label="Max Users"
          name="maxUsers"
          value={data.maxUsers}
          onChange={handleChange}
          type="number"
          placeholder="10"
          error={errors.maxUsers}
          disabled={loading}
        />
        
        <InputGroup
          label="Max Storage (GB)"
          name="maxStorageGB"
          value={data.maxStorageGB}
          onChange={handleChange}
          type="number"
          placeholder="5"
          error={errors.maxStorageGB}
          disabled={loading}
        />
      </div>
    </div>

    {/* Compliance Notes */}
    <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-xl p-6">
      <h3 className="text-lg font-semibold text-blue-900 dark:text-blue-100 mb-4 flex items-center">
        <div className="w-2 h-2 bg-blue-500 rounded-full mr-3"></div>
        Compliance Information
      </h3>
      <div className="text-blue-800 dark:text-blue-200 space-y-3">
        <p className="text-sm">
          <strong>Data Protection:</strong> All institution data will be stored securely and in compliance with data protection regulations.
        </p>
        <p className="text-sm">
          <strong>Audit Trail:</strong> All activities within the system are logged for audit and compliance purposes.
        </p>
        <p className="text-sm">
          <strong>Access Control:</strong> Role-based access control ensures data security and privacy.
        </p>
        <p className="text-sm">
          <strong>Backup & Recovery:</strong> Regular backups are performed to ensure data integrity and availability.
        </p>
      </div>
    </div>
  </div>
));

export default LegalDetails; 
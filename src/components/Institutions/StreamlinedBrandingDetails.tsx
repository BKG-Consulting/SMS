import React, { ChangeEvent, memo } from "react";
import InputGroup from "@/components/FormElements/InputGroup";
import { TextAreaGroup } from "@/components/FormElements/InputGroup/text-area";
import { StreamlinedTenantFormData, StreamlinedTenantFormErrors } from "@/types/streamlined-institution";

interface StreamlinedBrandingDetailsProps {
  data: StreamlinedTenantFormData;
  errors: StreamlinedTenantFormErrors;
  handleChange: (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
  loading: boolean;
}

const StreamlinedBrandingDetails = memo(({ data, errors, handleChange, loading }: StreamlinedBrandingDetailsProps) => (
  <div className="space-y-8">
    <div className="text-center">
      <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
        🎨 Branding & Legal Information
      </h2>
      <p className="text-gray-600 dark:text-gray-400">
        Configure your institution's branding and legal details
      </p>
    </div>

    {/* Branding Section */}
    <div className="bg-gradient-to-r from-violet-50 to-purple-50 dark:from-violet-900/20 dark:to-purple-900/20 rounded-xl p-6 border border-violet-200 dark:border-violet-800">
      <h3 className="text-lg font-semibold text-violet-900 dark:text-violet-100 mb-4 flex items-center">
        <div className="w-2 h-2 bg-violet-500 rounded-full mr-3"></div>
        Visual Branding
      </h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <InputGroup
          label="Primary Color"
          name="primaryColor"
          value={data.primaryColor}
          onChange={handleChange}
          required
          type="color"
          placeholder="#3B82F6"
          error={errors.primaryColor}
          disabled={loading}
        />
        <InputGroup
          label="Secondary Color"
          name="secondaryColor"
          value={data.secondaryColor}
          onChange={handleChange}
          required
          type="color"
          placeholder="#1E40AF"
          error={errors.secondaryColor}
          disabled={loading}
        />
        <div className="md:col-span-2">
          <InputGroup
            label="Institution Tagline"
            name="tagline"
            value={data.tagline}
            onChange={handleChange}
            required
            placeholder="e.g., Excellence in Education"
            error={errors.tagline}
            disabled={loading}
          />
        </div>
        <div className="md:col-span-2">
          <InputGroup
            label="Website URL (Optional)"
            name="website"
            value={data.website || ""}
            onChange={handleChange}
            placeholder="https://www.university.ac.ke"
            error={errors.website}
            disabled={loading}
          />
        </div>
      </div>
    </div>

    {/* Institution Description Section */}
    <div className="bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/20 rounded-xl p-6 border border-amber-200 dark:border-amber-800">
      <h3 className="text-lg font-semibold text-amber-900 dark:text-amber-100 mb-4 flex items-center">
        <div className="w-2 h-2 bg-amber-500 rounded-full mr-3"></div>
        About Your Institution
      </h3>
      <div className="space-y-4">
        <TextAreaGroup
          label="Institution Description"
          name="description"
          value={data.description || ""}
          onChange={handleChange}
          required
          placeholder="Provide a brief description of your institution, its programs, and key features..."
          error={errors.description}
          disabled={loading}
        />
      </div>
    </div>

    {/* Legal Information Section */}
    <div className="bg-gradient-to-r from-red-50 to-pink-50 dark:from-red-900/20 dark:to-pink-900/20 rounded-xl p-6 border border-red-200 dark:border-red-800">
      <h3 className="text-lg font-semibold text-red-900 dark:text-red-100 mb-4 flex items-center">
        <div className="w-2 h-2 bg-red-500 rounded-full mr-3"></div>
        Legal Information
      </h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <InputGroup
          label="Registration Number"
          name="registrationNumber"
          value={data.registrationNumber}
          onChange={handleChange}
          required
          placeholder="e.g., C.123/2020"
          error={errors.registrationNumber}
          disabled={loading}
        />
        <div className="md:col-span-2">
          <InputGroup
            label="Legal Entity Name"
            name="legalName"
            value={data.legalName}
            onChange={handleChange}
            required
            placeholder="Official legal name as registered"
            error={errors.legalName}
            disabled={loading}
          />
        </div>
      </div>
    </div>

    {/* Preview Section */}
    <div className="bg-gradient-to-r from-gray-50 to-slate-50 dark:from-gray-900/20 dark:to-slate-900/20 rounded-xl p-6 border border-gray-200 dark:border-gray-800">
      <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4 flex items-center">
        <div className="w-2 h-2 bg-gray-500 rounded-full mr-3"></div>
        Branding Preview
      </h3>
      <div className="flex items-center space-x-4">
        <div className="flex space-x-2">
          <div 
            className="w-8 h-8 rounded-full shadow-md" 
            style={{ backgroundColor: data.primaryColor || '#3B82F6' }}
            title="Primary Color"
          ></div>
          <div 
            className="w-8 h-8 rounded-full shadow-md" 
            style={{ backgroundColor: data.secondaryColor || '#1E40AF' }}
            title="Secondary Color"
          ></div>
        </div>
        <div className="flex-1">
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Color scheme preview for your institution's branding
          </p>
        </div>
      </div>
    </div>

    {/* Info Note */}
    <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-xl p-4">
      <div className="flex items-start">
        <div className="flex-shrink-0">
          <svg className="h-5 w-5 text-blue-400" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
          </svg>
        </div>
        <div className="ml-3">
          <p className="text-sm text-blue-800 dark:text-blue-200">
            <strong>Tip:</strong> Choose colors that reflect your institution's identity. 
            You can update these settings later in the institution management panel.
          </p>
        </div>
      </div>
    </div>
  </div>
));

StreamlinedBrandingDetails.displayName = "StreamlinedBrandingDetails";

export default StreamlinedBrandingDetails;

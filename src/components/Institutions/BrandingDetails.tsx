import React, { ChangeEvent, memo } from "react";
import InputGroup from "@/components/FormElements/InputGroup";
import Select from "@/components/FormElements/select";
import { TenantFormData, TenantFormErrors } from "@/types/institution";

interface BrandingDetailsProps {
  data: TenantFormData;
  errors: TenantFormErrors;
  handleChange: (e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => void;
  loading: boolean;
}

const BrandingDetails = memo(({ data, errors, handleChange, loading }: BrandingDetailsProps) => (
  <div className="space-y-8">
    <div className="text-center">
      <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
        Branding & Marketing
      </h2>
      <p className="text-gray-600 dark:text-gray-400">
        Customize your institution's branding and marketing information
      </p>
    </div>

    {/* Branding Colors Section */}
    <div className="bg-gray-50 dark:bg-gray-800/50 rounded-xl p-6">
      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
        <div className="w-2 h-2 bg-blue-500 rounded-full mr-3"></div>
        Branding Colors
      </h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Primary Color
          </label>
          <div className="flex items-center space-x-3">
            <input
              type="color"
              name="primaryColor"
              value={data.primaryColor}
              onChange={handleChange}
              className="w-16 h-10 border rounded cursor-pointer"
              disabled={loading}
            />
            <input
              type="text"
              name="primaryColor"
              value={data.primaryColor}
              onChange={handleChange}
              className="flex-1 p-2 border rounded"
              placeholder="#00A79D"
              disabled={loading}
            />
          </div>
          {errors.primaryColor && (
            <p className="text-red-500 text-sm mt-1">{errors.primaryColor}</p>
          )}
        </div>
        
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Secondary Color
          </label>
          <div className="flex items-center space-x-3">
            <input
              type="color"
              name="secondaryColor"
              value={data.secondaryColor}
              onChange={handleChange}
              className="w-16 h-10 border rounded cursor-pointer"
              disabled={loading}
            />
            <input
              type="text"
              name="secondaryColor"
              value={data.secondaryColor}
              onChange={handleChange}
              className="flex-1 p-2 border rounded"
              placeholder="#EF8201"
              disabled={loading}
            />
          </div>
          {errors.secondaryColor && (
            <p className="text-red-500 text-sm mt-1">{errors.secondaryColor}</p>
          )}
        </div>
      </div>
    </div>

    {/* Content & Messaging Section */}
    <div className="bg-gray-50 dark:bg-gray-800/50 rounded-xl p-6">
      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
        <div className="w-2 h-2 bg-green-500 rounded-full mr-3"></div>
        Content & Messaging
      </h3>
      <div className="space-y-6">
        <InputGroup
          label="Tagline"
          name="tagline"
          value={data.tagline}
          onChange={handleChange}
          required
          placeholder="Your compelling tagline"
          error={errors.tagline}
          disabled={loading}
        />
        
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Description
          </label>
          <textarea
            name="description"
            value={data.description}
            onChange={handleChange}
            rows={4}
            className="w-full p-3 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            placeholder="Brief description of your institution and its mission"
            disabled={loading}
          />
          {errors.description && (
            <p className="text-red-500 text-sm mt-1">{errors.description}</p>
          )}
        </div>
      </div>
    </div>

    {/* Website & Contact Section */}
    <div className="bg-gray-50 dark:bg-gray-800/50 rounded-xl p-6">
      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
        <div className="w-2 h-2 bg-purple-500 rounded-full mr-3"></div>
        Website & Contact
      </h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <InputGroup
          label="Website URL"
          name="website"
          value={data.website}
          onChange={handleChange}
          type="url"
          placeholder="https://your-institution.edu"
          error={errors.website}
          disabled={loading}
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
          label="Postal Code"
          name="postalCode"
          value={data.postalCode}
          onChange={handleChange}
          placeholder="00100"
          error={errors.postalCode}
          disabled={loading}
        />
      </div>
    </div>

    {/* Social Media Section */}
    <div className="bg-gray-50 dark:bg-gray-800/50 rounded-xl p-6">
      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
        <div className="w-2 h-2 bg-orange-500 rounded-full mr-3"></div>
        Social Media Links
      </h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <InputGroup
          label="Facebook"
          name="socialMedia.facebook"
          value={data.socialMedia.facebook}
          onChange={handleChange}
          type="url"
          placeholder="https://facebook.com/your-institution"
          disabled={loading}
        />
        
        <InputGroup
          label="Twitter/X"
          name="socialMedia.twitter"
          value={data.socialMedia.twitter}
          onChange={handleChange}
          type="url"
          placeholder="https://twitter.com/your-institution"
          disabled={loading}
        />
        
        <InputGroup
          label="LinkedIn"
          name="socialMedia.linkedin"
          value={data.socialMedia.linkedin}
          onChange={handleChange}
          type="url"
          placeholder="https://linkedin.com/company/your-institution"
          disabled={loading}
        />
        
        <InputGroup
          label="Instagram"
          name="socialMedia.instagram"
          value={data.socialMedia.instagram}
          onChange={handleChange}
          type="url"
          placeholder="https://instagram.com/your-institution"
          disabled={loading}
        />
      </div>
    </div>

    {/* SEO & Marketing Section */}
    <div className="bg-gray-50 dark:bg-gray-800/50 rounded-xl p-6">
      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
        <div className="w-2 h-2 bg-teal-500 rounded-full mr-3"></div>
        SEO & Marketing
      </h3>
      <div className="space-y-6">
        <InputGroup
          label="Meta Title"
          name="metaTitle"
          value={data.metaTitle}
          onChange={handleChange}
          placeholder="Page title for search engines"
          error={errors.metaTitle}
          disabled={loading}
        />
        
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Meta Description
          </label>
          <textarea
            name="metaDescription"
            value={data.metaDescription}
            onChange={handleChange}
            rows={3}
            className="w-full p-3 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            placeholder="Brief description for search engines"
            disabled={loading}
          />
          {errors.metaDescription && (
            <p className="text-red-500 text-sm mt-1">{errors.metaDescription}</p>
          )}
        </div>
        
        <InputGroup
          label="Meta Keywords"
          name="metaKeywords"
          value={data.metaKeywords}
          onChange={handleChange}
          placeholder="quality management, ISO certification, audit"
          error={errors.metaKeywords}
          disabled={loading}
        />
      </div>
    </div>
  </div>
));

export default BrandingDetails; 
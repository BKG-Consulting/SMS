import React, { ChangeEvent, memo, useState } from "react";
import InputGroup from "@/components/FormElements/InputGroup";
import { TextAreaGroup } from "@/components/FormElements/InputGroup/text-area";
import { FileUpload } from "@/components/ui/file-upload";
import { uploadService } from "@/api/uploadService";
import { StreamlinedTenantFormData, StreamlinedTenantFormErrors } from "@/types/streamlined-institution";
import { toast } from "sonner";
import { Image, Upload, X } from "lucide-react";

interface StreamlinedBrandingDetailsProps {
  data: StreamlinedTenantFormData;
  errors: StreamlinedTenantFormErrors;
  handleChange: (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
  loading: boolean;
  onFileUpload?: (type: 'logo' | 'favicon', url: string) => void;
}

const StreamlinedBrandingDetails = memo(({ 
  data, 
  errors, 
  handleChange, 
  loading,
  onFileUpload 
}: StreamlinedBrandingDetailsProps) => {
  const [uploading, setUploading] = useState(false);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [faviconFile, setFaviconFile] = useState<File | null>(null);

  const handleLogoSelect = (file: File) => {
    setLogoFile(file);
  };

  const handleLogoRemove = () => {
    setLogoFile(null);
    if (onFileUpload) {
      onFileUpload('logo', '');
    }
  };

  const handleFaviconSelect = (file: File) => {
    setFaviconFile(file);
  };

  const handleFaviconRemove = () => {
    setFaviconFile(null);
    if (onFileUpload) {
      onFileUpload('favicon', '');
    }
  };

  const uploadFiles = async () => {
    if (!logoFile && !faviconFile) return;

    setUploading(true);
    try {
      const files: { logo?: File; favicon?: File } = {};
      if (logoFile) files.logo = logoFile;
      if (faviconFile) files.favicon = faviconFile;

      // For now, we'll simulate the upload since we don't have a tenantId yet
      // In the actual form submission, these files will be uploaded
      if (onFileUpload) {
        if (logoFile) {
          // Simulate logo upload - in real implementation, this would upload to S3
          const logoUrl = URL.createObjectURL(logoFile);
          onFileUpload('logo', logoUrl);
        }
        if (faviconFile) {
          // Simulate favicon upload - in real implementation, this would upload to S3
          const faviconUrl = URL.createObjectURL(faviconFile);
          onFileUpload('favicon', faviconUrl);
        }
      }

      toast.success('Files prepared for upload');
    } catch (error: any) {
      toast.error(error.message || 'Failed to prepare files');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="text-center">
        <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
          🎨 Branding & Legal Information
        </h2>
        <p className="text-gray-600 dark:text-gray-400">
          Configure your institution's branding and legal details
        </p>
      </div>

      {/* File Upload Section */}
      <div className="bg-gradient-to-r from-blue-50 to-cyan-50 dark:from-blue-900/20 dark:to-cyan-900/20 rounded-xl p-6 border border-blue-200 dark:border-blue-800">
        <h3 className="text-lg font-semibold text-blue-900 dark:text-blue-100 mb-4 flex items-center">
          <Upload className="w-5 h-5 mr-2" />
          Branding Assets
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Institution Logo
            </label>
            <div className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-4 hover:border-blue-400 dark:hover:border-blue-500 transition-colors">
              {data.logoUrl ? (
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <img 
                      src={data.logoUrl} 
                      alt="Logo preview" 
                      className="w-12 h-12 object-contain rounded"
                    />
                    <span className="text-sm text-gray-600 dark:text-gray-400">
                      Logo uploaded
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleLogoRemove}
                    className="text-red-500 hover:text-red-700"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="text-center">
                  <Image className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                  <p className="text-sm text-gray-500">
                    {logoFile ? logoFile.name : "Upload your institution logo"}
                  </p>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        handleLogoSelect(file);
                        uploadFiles();
                      }
                    }}
                    className="hidden"
                    id="logo-upload"
                    disabled={loading || uploading}
                  />
                  <label
                    htmlFor="logo-upload"
                    className="mt-2 inline-flex items-center px-3 py-1 border border-gray-300 dark:border-gray-600 rounded-md text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer"
                  >
                    Choose File
                  </label>
                </div>
              )}
            </div>
            <p className="text-xs text-gray-500">
              Recommended: PNG, JPG, or SVG. Max 5MB.
            </p>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Favicon
            </label>
            <div className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-4 hover:border-blue-400 dark:hover:border-blue-500 transition-colors">
              {data.faviconUrl ? (
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <img 
                      src={data.faviconUrl} 
                      alt="Favicon preview" 
                      className="w-8 h-8 object-contain rounded"
                    />
                    <span className="text-sm text-gray-600 dark:text-gray-400">
                      Favicon uploaded
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleFaviconRemove}
                    className="text-red-500 hover:text-red-700"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="text-center">
                  <Image className="w-6 h-6 text-gray-400 mx-auto mb-2" />
                  <p className="text-sm text-gray-500">
                    {faviconFile ? faviconFile.name : "Upload favicon (optional)"}
                  </p>
                  <input
                    type="file"
                    accept="image/x-icon,image/png,image/svg+xml"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        handleFaviconSelect(file);
                        uploadFiles();
                      }
                    }}
                    className="hidden"
                    id="favicon-upload"
                    disabled={loading || uploading}
                  />
                  <label
                    htmlFor="favicon-upload"
                    className="mt-2 inline-flex items-center px-3 py-1 border border-gray-300 dark:border-gray-600 rounded-md text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer"
                  >
                    Choose File
                  </label>
                </div>
              )}
            </div>
            <p className="text-xs text-gray-500">
              Recommended: ICO, PNG, or SVG. Max 1MB.
            </p>
          </div>
        </div>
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
              label="Mission Statement"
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
          {data.logoUrl && (
            <img 
              src={data.logoUrl} 
              alt="Logo preview" 
              className="w-12 h-12 object-contain rounded border"
            />
          )}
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
              {data.logoUrl ? 'Logo and color scheme preview' : 'Color scheme preview for your institution'}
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
              <strong>Tip:</strong> Upload your logo and favicon, then choose colors that complement your brand. 
              You can update these settings later in the institution management panel.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
});

StreamlinedBrandingDetails.displayName = "StreamlinedBrandingDetails";

export default StreamlinedBrandingDetails;

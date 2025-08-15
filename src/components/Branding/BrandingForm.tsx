import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { FileUpload } from '@/components/ui/file-upload';
import { uploadService } from '@/api/uploadService';
import { updateInstitutionBranding } from '@/api/tenantService';
import { useAuth } from '@/context/auth-context';
import { toast } from 'sonner';
import { Palette, Upload, Save, RefreshCw } from 'lucide-react';

interface BrandingFormProps {
  tenantId: string;
  currentBranding?: {
    logoUrl?: string;
    faviconUrl?: string;
    primaryColor?: string;
    secondaryColor?: string;
    tagline?: string;
    description?: string;
    metaTitle?: string;
    metaDescription?: string;
    metaKeywords?: string;
  };
  onSuccess?: () => void;
  className?: string;
}

export function BrandingForm({ 
  tenantId, 
  currentBranding = {}, 
  onSuccess,
  className 
}: BrandingFormProps) {
  const { token } = useAuth();
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  
  // Form state
  const [form, setForm] = useState({
    logoUrl: currentBranding.logoUrl || '',
    faviconUrl: currentBranding.faviconUrl || '',
    primaryColor: currentBranding.primaryColor || '#00A79D',
    secondaryColor: currentBranding.secondaryColor || '#EF8201',
    tagline: currentBranding.tagline || '',
    description: currentBranding.description || '',
    metaTitle: currentBranding.metaTitle || '',
    metaDescription: currentBranding.metaDescription || '',
    metaKeywords: currentBranding.metaKeywords || '',
  });

  // File upload state
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [faviconFile, setFaviconFile] = useState<File | null>(null);

  const handleInputChange = (field: string, value: string) => {
    setForm(prev => ({ ...prev, [field]: value }));
  };

  const handleLogoSelect = (file: File) => {
    setLogoFile(file);
  };

  const handleLogoRemove = () => {
    setLogoFile(null);
    setForm(prev => ({ ...prev, logoUrl: '' }));
  };

  const handleFaviconSelect = (file: File) => {
    setFaviconFile(file);
  };

  const handleFaviconRemove = () => {
    setFaviconFile(null);
    setForm(prev => ({ ...prev, faviconUrl: '' }));
  };

  const uploadFiles = async () => {
    if (!logoFile && !faviconFile) return {};

    setUploading(true);
    try {
      const files: { logo?: File; favicon?: File } = {};
      if (logoFile) files.logo = logoFile;
      if (faviconFile) files.favicon = faviconFile;

      const result = await uploadService.uploadBrandingAssets(files, tenantId);
      
      // Update form with uploaded URLs
      if (result.logo) {
        setForm(prev => ({ ...prev, logoUrl: result.logo.url }));
      }
      if (result.favicon) {
        setForm(prev => ({ ...prev, faviconUrl: result.favicon.url }));
      }

      return result;
    } catch (error: any) {
      toast.error(error.message || 'Failed to upload files');
      throw error;
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Upload files first if any
      await uploadFiles();

      // Update branding
      await updateInstitutionBranding(tenantId, form, token!);

      toast.success('Branding updated successfully');
      onSuccess?.();
    } catch (error: any) {
      toast.error(error.message || 'Failed to update branding');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setForm({
      logoUrl: currentBranding.logoUrl || '',
      faviconUrl: currentBranding.faviconUrl || '',
      primaryColor: currentBranding.primaryColor || '#00A79D',
      secondaryColor: currentBranding.secondaryColor || '#EF8201',
      tagline: currentBranding.tagline || '',
      description: currentBranding.description || '',
      metaTitle: currentBranding.metaTitle || '',
      metaDescription: currentBranding.metaDescription || '',
      metaKeywords: currentBranding.metaKeywords || '',
    });
    setLogoFile(null);
    setFaviconFile(null);
  };

  return (
    <form onSubmit={handleSubmit} className={className}>
      <div className="space-y-6">
        {/* File Uploads */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Upload className="h-5 w-5" />
              Branding Assets
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FileUpload
                label="Logo"
                fileType="logo"
                currentUrl={form.logoUrl}
                onFileSelect={handleLogoSelect}
                onFileRemove={handleLogoRemove}
                required
              />
              <FileUpload
                label="Favicon"
                fileType="favicon"
                currentUrl={form.faviconUrl}
                onFileSelect={handleFaviconSelect}
                onFileRemove={handleFaviconRemove}
              />
            </div>
          </CardContent>
        </Card>

        {/* Color Scheme */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Palette className="h-5 w-5" />
              Color Scheme
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="primaryColor">Primary Color</Label>
                <div className="flex items-center gap-2">
                  <Input
                    id="primaryColor"
                    type="color"
                    value={form.primaryColor}
                    onChange={(e) => handleInputChange('primaryColor', e.target.value)}
                    className="w-16 h-10 p-1"
                  />
                  <Input
                    type="text"
                    value={form.primaryColor}
                    onChange={(e) => handleInputChange('primaryColor', e.target.value)}
                    placeholder="#00A79D"
                    className="flex-1"
                  />
                </div>
                <p className="text-xs text-gray-500">
                  Used for highlights, accents, and primary actions
                </p>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="secondaryColor">Secondary Color</Label>
                <div className="flex items-center gap-2">
                  <Input
                    id="secondaryColor"
                    type="color"
                    value={form.secondaryColor}
                    onChange={(e) => handleInputChange('secondaryColor', e.target.value)}
                    className="w-16 h-10 p-1"
                  />
                  <Input
                    type="text"
                    value={form.secondaryColor}
                    onChange={(e) => handleInputChange('secondaryColor', e.target.value)}
                    placeholder="#EF8201"
                    className="flex-1"
                  />
                </div>
                <p className="text-xs text-gray-500">
                  Used for secondary elements and highlights
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Content */}
        <Card>
          <CardHeader>
            <CardTitle>Content & Messaging</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="tagline">Tagline</Label>
              <Input
                id="tagline"
                value={form.tagline}
                onChange={(e) => handleInputChange('tagline', e.target.value)}
                placeholder="Your institution's tagline"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={form.description}
                onChange={(e) => handleInputChange('description', e.target.value)}
                placeholder="Brief description of your institution"
                rows={3}
              />
            </div>
          </CardContent>
        </Card>

        {/* SEO */}
        <Card>
          <CardHeader>
            <CardTitle>SEO & Meta Tags</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="metaTitle">Meta Title</Label>
              <Input
                id="metaTitle"
                value={form.metaTitle}
                onChange={(e) => handleInputChange('metaTitle', e.target.value)}
                placeholder="Page title for search engines"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="metaDescription">Meta Description</Label>
              <Textarea
                id="metaDescription"
                value={form.metaDescription}
                onChange={(e) => handleInputChange('metaDescription', e.target.value)}
                placeholder="Description for search engines"
                rows={2}
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="metaKeywords">Meta Keywords</Label>
              <Input
                id="metaKeywords"
                value={form.metaKeywords}
                onChange={(e) => handleInputChange('metaKeywords', e.target.value)}
                placeholder="Keywords separated by commas"
              />
            </div>
          </CardContent>
        </Card>

        {/* Actions */}
        <div className="flex items-center justify-between">
          <Button
            type="button"
            variant="outline"
            onClick={handleReset}
            disabled={loading || uploading}
            className="flex items-center gap-2"
          >
            <RefreshCw className="h-4 w-4" />
            Reset
          </Button>
          
          <Button
            type="submit"
            disabled={loading || uploading}
            className="flex items-center gap-2"
          >
            <Save className="h-4 w-4" />
            {loading ? 'Saving...' : 'Save Branding'}
          </Button>
        </div>
      </div>
    </form>
  );
} 
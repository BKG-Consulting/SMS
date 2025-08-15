import { useAuthStore } from '@/store/authStore';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://dualdauth.onrender.com/api';

class UploadService {
  private getAuthHeaders() {
    const accessToken = useAuthStore.getState().accessToken;
    return {
      'Authorization': `Bearer ${accessToken}`,
    };
  }

  /**
   * Upload logo file
   */
  async uploadLogo(file: File, tenantId: string) {
    try {
      const formData = new FormData();
      formData.append('logo', file);
      formData.append('tenantId', tenantId);

      const response = await fetch(`${API_BASE_URL}/upload/logo`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: formData,
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to upload logo');
      }

      const result = await response.json();
      return result.data;
    } catch (error) {
      console.error('Logo upload error:', error);
      throw error;
    }
  }

  /**
   * Upload favicon file
   */
  async uploadFavicon(file: File, tenantId: string) {
    try {
      const formData = new FormData();
      formData.append('favicon', file);
      formData.append('tenantId', tenantId);

      const response = await fetch(`${API_BASE_URL}/upload/favicon`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: formData,
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to upload favicon');
      }

      const result = await response.json();
      return result.data;
    } catch (error) {
      console.error('Favicon upload error:', error);
      throw error;
    }
  }

  /**
   * Upload multiple branding assets
   */
  async uploadBrandingAssets(files: { logo?: File; favicon?: File }, tenantId: string) {
    try {
      const formData = new FormData();
      formData.append('tenantId', tenantId);

      if (files.logo) {
        formData.append('logo', files.logo);
      }
      if (files.favicon) {
        formData.append('favicon', files.favicon);
      }

      const response = await fetch(`${API_BASE_URL}/upload/branding-assets`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: formData,
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to upload branding assets');
      }

      const result = await response.json();
      return result.data;
    } catch (error) {
      console.error('Branding assets upload error:', error);
      throw error;
    }
  }

  /**
   * Delete uploaded file
   */
  async deleteFile(s3Key: string, fileType: 'logo' | 'favicon') {
    try {
      const response = await fetch(`${API_BASE_URL}/upload/${fileType}/${encodeURIComponent(s3Key)}`, {
        method: 'DELETE',
        headers: this.getAuthHeaders(),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || `Failed to delete ${fileType}`);
      }

      return await response.json();
    } catch (error) {
      console.error(`${fileType} deletion error:`, error);
      throw error;
    }
  }

  /**
   * Validate file before upload
   */
  validateFile(file: File, fileType: 'logo' | 'favicon'): { isValid: boolean; error?: string } {
    const maxSizes = {
      logo: 5 * 1024 * 1024, // 5MB
      favicon: 1 * 1024 * 1024 // 1MB
    };

    const allowedTypes = {
      logo: ['image/jpeg', 'image/jpg', 'image/png', 'image/svg+xml', 'image/webp'],
      favicon: ['image/x-icon', 'image/png', 'image/svg+xml']
    };

    const maxSize = maxSizes[fileType];
    const allowedMimeTypes = allowedTypes[fileType];

    if (!allowedMimeTypes.includes(file.type)) {
      return {
        isValid: false,
        error: `Invalid file type. Allowed types for ${fileType}: ${allowedMimeTypes.join(', ')}`
      };
    }

    if (file.size > maxSize) {
      return {
        isValid: false,
        error: `File too large. Maximum size for ${fileType}: ${maxSize / (1024 * 1024)}MB`
      };
    }

    return { isValid: true };
  }

  /**
   * Get file preview URL
   */
  getFilePreviewUrl(file: File): string {
    return URL.createObjectURL(file);
  }

  /**
   * Revoke file preview URL
   */
  revokeFilePreviewUrl(url: string) {
    URL.revokeObjectURL(url);
  }
}

export const uploadService = new UploadService(); 
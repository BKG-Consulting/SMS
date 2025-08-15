import React, { useState, useRef, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { X, Upload, Image, Eye, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface FileUploadProps {
  label: string;
  fileType: 'logo' | 'favicon';
  currentUrl?: string;
  onFileSelect: (file: File) => void;
  onFileRemove: () => void;
  className?: string;
  disabled?: boolean;
  required?: boolean;
  maxSize?: number; // in MB
  acceptedTypes?: string[];
}

export function FileUpload({
  label,
  fileType,
  currentUrl,
  onFileSelect,
  onFileRemove,
  className,
  disabled = false,
  required = false,
  maxSize = fileType === 'logo' ? 5 : 1,
  acceptedTypes = fileType === 'logo' 
    ? ['image/jpeg', 'image/jpg', 'image/png', 'image/svg+xml', 'image/webp']
    : ['image/x-icon', 'image/png', 'image/svg+xml']
}: FileUploadProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const validateFile = useCallback((file: File): boolean => {
    setError(null);

    // Check file type
    if (!acceptedTypes.includes(file.type)) {
      setError(`Invalid file type. Allowed types: ${acceptedTypes.join(', ')}`);
      return false;
    }

    // Check file size
    const maxSizeBytes = maxSize * 1024 * 1024;
    if (file.size > maxSizeBytes) {
      setError(`File too large. Maximum size: ${maxSize}MB`);
      return false;
    }

    return true;
  }, [acceptedTypes, maxSize]);

  const handleFileSelect = useCallback((file: File) => {
    if (validateFile(file)) {
      setSelectedFile(file);
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
      onFileSelect(file);
    }
  }, [validateFile, onFileSelect]);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      handleFileSelect(file);
    }
  };

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleFileSelect(file);
    }
  }, [handleFileSelect]);

  const handleRemoveFile = () => {
    if (selectedFile && previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setSelectedFile(null);
    setPreviewUrl(null);
    setError(null);
    onFileRemove();
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleRemoveCurrent = () => {
    onFileRemove();
  };

  const openFileDialog = () => {
    fileInputRef.current?.click();
  };

  const getFileIcon = () => {
    if (fileType === 'logo') {
      return <Image className="h-8 w-8 text-gray-400" />;
    }
    return <Image className="h-6 w-6 text-gray-400" />;
  };

  const displayUrl = previewUrl || currentUrl;

  return (
    <div className={cn("space-y-2", className)}>
      <Label className="text-sm font-medium">
        {label}
        {required && <span className="text-red-500 ml-1">*</span>}
      </Label>

      <Card className={cn(
        "border-2 border-dashed transition-colors",
        dragActive ? "border-primary bg-primary/5" : "border-gray-300",
        disabled && "opacity-50 cursor-not-allowed"
      )}>
        <CardContent className="p-4">
          {!displayUrl ? (
            // Upload area
            <div
              className="flex flex-col items-center justify-center space-y-3 py-8"
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
            >
              {getFileIcon()}
              <div className="text-center">
                <p className="text-sm text-gray-600">
                  Drag and drop your {fileType} here, or{' '}
                  <button
                    type="button"
                    onClick={openFileDialog}
                    disabled={disabled}
                    className="text-primary hover:text-primary/80 underline"
                  >
                    browse
                  </button>
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  {acceptedTypes.join(', ').toUpperCase()} • Max {maxSize}MB
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={openFileDialog}
                disabled={disabled}
                className="flex items-center gap-2"
              >
                <Upload className="h-4 w-4" />
                Choose {fileType}
              </Button>
            </div>
          ) : (
            // Preview area
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="relative">
                  <img
                    src={displayUrl}
                    alt={`${fileType} preview`}
                    className={cn(
                      "object-contain",
                      fileType === 'logo' ? "h-12 w-auto max-w-32" : "h-8 w-8"
                    )}
                  />
                </div>
                <div>
                  <p className="text-sm font-medium">
                    {selectedFile?.name || `${fileType}.${fileType === 'logo' ? 'png' : 'ico'}`}
                  </p>
                  <p className="text-xs text-gray-500">
                    {selectedFile ? `${(selectedFile.size / 1024 / 1024).toFixed(2)} MB` : 'Current file'}
                  </p>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={openFileDialog}
                  disabled={disabled}
                  className="flex items-center gap-1"
                >
                  <Eye className="h-4 w-4" />
                  Replace
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={selectedFile ? handleRemoveFile : handleRemoveCurrent}
                  disabled={disabled}
                  className="flex items-center gap-1 text-red-600 hover:text-red-700"
                >
                  <Trash2 className="h-4 w-4" />
                  Remove
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {error && (
        <p className="text-sm text-red-600">{error}</p>
      )}

      <Input
        ref={fileInputRef}
        type="file"
        accept={acceptedTypes.join(',')}
        onChange={handleFileChange}
        className="hidden"
        disabled={disabled}
      />
    </div>
  );
} 
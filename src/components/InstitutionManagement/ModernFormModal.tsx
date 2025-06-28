import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { X, Save, Loader2, AlertCircle } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';

interface FormField {
  name: string;
  label: string;
  type: 'text' | 'email' | 'password' | 'textarea' | 'select' | 'multiselect' | 'number' | 'tel' | 'url';
  placeholder?: string;
  description?: string;
  required?: boolean;
  options?: { label: string; value: string }[];
  validation?: any;
  disabled?: boolean;
  defaultValue?: any;
}

interface ModernFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: any) => Promise<void>;
  title: string;
  description?: string;
  fields: FormField[];
  initialData?: any;
  loading?: boolean;
  error?: string | null;
  mode?: 'create' | 'edit';
  className?: string;
}

export function ModernFormModal({
  isOpen,
  onClose,
  onSubmit,
  title,
  description,
  fields,
  initialData,
  loading = false,
  error,
  mode = 'create',
  className = '',
}: ModernFormModalProps) {
  const [formError, setFormError] = useState<string | null>(null);

  // Create dynamic validation schema
  const createValidationSchema = () => {
    const schemaFields: Record<string, any> = {};
    
    fields.forEach(field => {
      let fieldSchema: z.ZodTypeAny = z.any();
      
      switch (field.type) {
        case 'email':
          fieldSchema = z.string().email('Invalid email address') as z.ZodTypeAny;
          break;
        case 'password':
          fieldSchema = z.string().min(8, 'Password must be at least 8 characters') as z.ZodTypeAny;
          break;
        case 'number':
          fieldSchema = (z.number().or(z.string().transform(val => Number(val)))) as z.ZodTypeAny;
          break;
        case 'tel':
          fieldSchema = z.string().regex(/^[\+]?[1-9][\d]{0,15}$/, 'Invalid phone number') as z.ZodTypeAny;
          break;
        case 'url':
          fieldSchema = z.string().url('Invalid URL') as z.ZodTypeAny;
          break;
        default:
          fieldSchema = z.string() as z.ZodTypeAny;
      }
      
      if (field.required) {
        fieldSchema = (fieldSchema as z.ZodString).min(1, `${field.label} is required`) as z.ZodTypeAny;
      } else {
        fieldSchema = fieldSchema.optional() as z.ZodTypeAny;
      }
      
      if (field.validation) {
        fieldSchema = fieldSchema.refine(field.validation.validator, {
          message: field.validation.message,
        }) as z.ZodTypeAny;
      }
      
      schemaFields[field.name] = fieldSchema;
    });
    
    return z.object(schemaFields);
  };

  const validationSchema = createValidationSchema();
  
  const form = useForm({
    resolver: zodResolver(validationSchema),
    defaultValues: initialData || {},
  });

  // Reset form when modal opens/closes or initialData changes
  useEffect(() => {
    if (isOpen) {
      form.reset(initialData || {});
      setFormError(null);
    }
  }, [isOpen, initialData, form]);

  const handleSubmit = async (data: any) => {
    try {
      setFormError(null);
      await onSubmit(data);
      onClose();
    } catch (err: any) {
      setFormError(err.message || 'An error occurred while saving');
    }
  };

  const renderField = (field: FormField) => {
    const { name, label, type, placeholder, description, required, options, disabled } = field;

    return (
      <FormField
        key={name}
        control={form.control}
        name={name}
        render={({ field: formField }) => (
          <FormItem>
            <FormLabel className="flex items-center space-x-2">
              <span>{label}</span>
              {required && <Badge variant="destructive" className="text-xs">Required</Badge>}
            </FormLabel>
            
            <FormControl>
              {type === 'textarea' ? (
                <Textarea
                  placeholder={placeholder}
                  disabled={disabled || loading}
                  {...formField}
                  className="min-h-[100px] resize-none"
                />
              ) : type === 'select' ? (
                <Select
                  disabled={disabled || loading}
                  onValueChange={formField.onChange}
                  value={formField.value}
                >
                  <SelectTrigger>
                    <SelectValue placeholder={placeholder || `Select ${label.toLowerCase()}`} />
                  </SelectTrigger>
                  <SelectContent>
                    {options?.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : type === 'multiselect' ? (
                <div className="space-y-2">
                  <div className="flex flex-wrap gap-2">
                    {options?.map((option) => {
                      const isSelected = formField.value?.includes(option.value);
                      return (
                        <Badge
                          key={option.value}
                          variant={isSelected ? 'default' : 'outline'}
                          className={`cursor-pointer transition-colors ${
                            isSelected ? 'bg-blue-500 text-white' : 'hover:bg-gray-100'
                          }`}
                          onClick={() => {
                            const currentValues = formField.value || [];
                            const newValues = isSelected
                              ? currentValues.filter((v: string) => v !== option.value)
                              : [...currentValues, option.value];
                            formField.onChange(newValues);
                          }}
                        >
                          {option.label}
                        </Badge>
                      );
                    })}
                  </div>
                  <Input
                    type="hidden"
                    {...formField}
                    value={formField.value?.join(',') || ''}
                  />
                </div>
              ) : (
                <Input
                  type={type}
                  placeholder={placeholder}
                  disabled={disabled || loading}
                  {...formField}
                />
              )}
            </FormControl>
            
            {description && (
              <FormDescription className="text-sm text-gray-500">
                {description}
              </FormDescription>
            )}
            
            <FormMessage />
          </FormItem>
        )}
      />
    );
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className={`max-w-2xl max-h-[90vh] overflow-y-auto ${className}`}>
        <DialogHeader>
          <div className="flex items-center justify-between">
            <div>
              <DialogTitle className="text-xl font-semibold text-gray-900">
                {mode === 'create' ? 'Create' : 'Edit'} {title}
              </DialogTitle>
              {description && (
                <DialogDescription className="text-gray-600 mt-1">
                  {description}
                </DialogDescription>
              )}
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              disabled={loading}
              className="h-8 w-8 p-0"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </DialogHeader>

        <Separator className="my-4" />

        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
            {/* Error Display */}
            {(error || formError) && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  {error || formError}
                </AlertDescription>
              </Alert>
            )}

            {/* Form Fields */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {fields.map(renderField)}
            </div>

            {/* Form Actions */}
            <div className="flex items-center justify-end space-x-3 pt-6 border-t">
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                disabled={loading}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={loading || !form.formState.isValid}
                className="min-w-[100px]"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4 mr-2" />
                    {mode === 'create' ? 'Create' : 'Save Changes'}
                  </>
                )}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

// Predefined field configurations for common use cases
export const formFieldConfigs = {
  department: [
    {
      name: 'name',
      label: 'Department Name',
      type: 'text' as const,
      placeholder: 'Enter department name',
      required: true,
      validation: {
        validator: (value: string) => value.length >= 2,
        message: 'Department name must be at least 2 characters',
      },
    },
    {
      name: 'code',
      label: 'Department Code',
      type: 'text' as const,
      placeholder: 'e.g., CS, IT, HR',
      required: true,
      validation: {
        validator: (value: string) => /^[A-Z0-9]+$/.test(value),
        message: 'Code must contain only uppercase letters and numbers',
      },
    },
    {
      name: 'description',
      label: 'Description',
      type: 'textarea' as const,
      placeholder: 'Enter department description',
      required: false,
    },
    {
      name: 'hodId',
      label: 'Head of Department',
      type: 'select' as const,
      placeholder: 'Select HOD',
      required: false,
      options: [], // Will be populated dynamically
    },
  ],
  
  role: [
    {
      name: 'name',
      label: 'Role Name',
      type: 'text' as const,
      placeholder: 'Enter role name',
      required: true,
      validation: {
        validator: (value: string) => value.length >= 2,
        message: 'Role name must be at least 2 characters',
      },
    },
    {
      name: 'description',
      label: 'Description',
      type: 'textarea' as const,
      placeholder: 'Enter role description',
      required: false,
    },
    {
      name: 'permissions',
      label: 'Permissions',
      type: 'multiselect' as const,
      placeholder: 'Select permissions',
      required: false,
      options: [], // Will be populated dynamically
    },
  ],
  
  user: [
    {
      name: 'firstName',
      label: 'First Name',
      type: 'text' as const,
      placeholder: 'Enter first name',
      required: true,
      validation: {
        validator: (value: string) => value.length >= 2,
        message: 'First name must be at least 2 characters',
      },
    },
    {
      name: 'lastName',
      label: 'Last Name',
      type: 'text' as const,
      placeholder: 'Enter last name',
      required: true,
      validation: {
        validator: (value: string) => value.length >= 2,
        message: 'Last name must be at least 2 characters',
      },
    },
    {
      name: 'email',
      label: 'Email Address',
      type: 'email' as const,
      placeholder: 'Enter email address',
      required: true,
    },
    {
      name: 'phone',
      label: 'Phone Number',
      type: 'tel' as const,
      placeholder: 'Enter phone number',
      required: false,
    },
    {
      name: 'password',
      label: 'Password',
      type: 'password' as const,
      placeholder: 'Enter password',
      required: false,
      description: 'Leave blank to keep current password',
    },
    {
      name: 'departmentId',
      label: 'Department',
      type: 'select' as const,
      placeholder: 'Select department',
      required: true,
      options: [], // Will be populated dynamically
    },
    {
      name: 'roleIds',
      label: 'Roles',
      type: 'multiselect' as const,
      placeholder: 'Select roles',
      required: true,
      options: [], // Will be populated dynamically
    },
  ],
}; 
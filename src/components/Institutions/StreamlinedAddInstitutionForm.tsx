"use client";
import React, { useState, ChangeEvent, FormEvent } from "react";
import toast from "react-hot-toast";
import { useAuth } from "@/context/auth-context";
import { useRouter } from "next/navigation";
import { validateEmail } from "@/utils/validate";
import { cn } from "@/lib/utils";
import { createInstitution } from "@/api/tenantService";
import { uploadService } from "@/api/uploadService";
import { StreamlinedTenantFormData, StreamlinedTenantFormErrors } from "@/types/streamlined-institution";
import { useInstitutionCreationTransition } from "@/hooks/useInstitutionCreationTransition";
import { TransitionOverlay } from "@/components/TransitionOverlay";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronLeft, Check, Building2, Palette, UserCheck } from "lucide-react";

// Optimized Components
import StreamlinedInstitutionDetails from "./StreamlinedInstitutionDetails";
import StreamlinedBrandingDetails from "./StreamlinedBrandingDetails";
import StreamlinedAdminDetails from "./StreamlinedAdminDetails";

const initialState: StreamlinedTenantFormData = {
  // Essential Info (Step 1)
  name: "",
  domain: "",
  email: "",
  phone: "",
  type: "UNIVERSITY",
  
  // Location (single address)
  address: "",
  city: "",
  county: "",
  country: "Kenya",
  postalCode: "",
  
  // Institution Details
  accreditationNumber: "",
  establishedYear: "",
  logoUrl: "",
  faviconUrl: "", // Add favicon support
  timezone: "Africa/Nairobi",
  currency: "KES",
  
  // Branding (Step 2)
  legalName: "",
  registrationNumber: "",
  tagline: "",
  description: "",
  website: "",
  primaryColor: "#00A79D",
  secondaryColor: "#EF8201",
  
  // SEO (optional)
  metaTitle: "",
  metaDescription: "",
  metaKeywords: "",
  
  // Single Contact & Admin (Step 3)
  contactPerson: "",
  adminUser: {
    email: "",
    firstName: "",
    lastName: "",
    password: "",
  },
};

const optimizedSteps = [
  { 
    label: "Institution Details", 
    description: "Basic information and location",
    icon: "🏛️"
  },
  { 
    label: "Branding & Identity", 
    description: "Logo, colors, and legal details",
    icon: "🎨"
  },
  { 
    label: "Admin & Contact", 
    description: "Contact person and system admin",
    icon: "👤"
  },
];

const StreamlinedAddInstitutionForm: React.FC = () => {
  const [data, setData] = useState<StreamlinedTenantFormData>(initialState);
  const [loading, setLoading] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [errors, setErrors] = useState<StreamlinedTenantFormErrors>({ adminUser: {} });
  const [success, setSuccess] = useState<string | null>(null);
  const [uploadedFiles, setUploadedFiles] = useState<{ logo?: File; favicon?: File }>({});
  const { token } = useAuth();
  const router = useRouter();
  const { transition, executeTransition, isTransitioning } = useInstitutionCreationTransition();

  // Handle file uploads during form steps
  const handleFileUpload = (type: 'logo' | 'favicon', url: string) => {
    setData(prev => ({
      ...prev,
      [type === 'logo' ? 'logoUrl' : 'faviconUrl']: url
    }));
  };

  // Streamlined validation for each step
  const validateStep = (step: number): boolean => {
    const newErrors: StreamlinedTenantFormErrors = { adminUser: {} };
    
    if (step === 0) {
      // Essential Institution Info
      if (!data.name) newErrors.name = "Institution name is required";
      if (!data.domain) newErrors.domain = "Domain is required";
      if (!data.email) newErrors.email = "Institution email is required";
      else if (!validateEmail(data.email)) newErrors.email = "Valid email is required";
      if (!data.phone) newErrors.phone = "Phone number is required";
      if (!data.type) newErrors.type = "Institution type is required";
      if (!data.address) newErrors.address = "Address is required";
      if (!data.city) newErrors.city = "City is required";
      if (!data.county) newErrors.county = "County is required";
      
    } else if (step === 1) {
      // Branding & Identity
      if (!data.legalName) newErrors.legalName = "Legal name is required";
      if (!data.tagline) newErrors.tagline = "Tagline is required";
      if (!data.description) newErrors.description = "Description is required";
      if (!data.primaryColor) newErrors.primaryColor = "Primary color is required";
      if (!data.secondaryColor) newErrors.secondaryColor = "Secondary color is required";
      if (data.website && !isValidUrl(data.website)) newErrors.website = "Valid website URL required";
      
    } else if (step === 2) {
      // Admin & Contact
      if (!data.contactPerson) newErrors.contactPerson = "Contact person name is required";
      newErrors.adminUser ??= {};
      if (!data.adminUser.email) newErrors.adminUser.email = "Admin email is required";
      else if (!validateEmail(data.adminUser.email)) newErrors.adminUser.email = "Valid admin email required";
      if (!data.adminUser.firstName) newErrors.adminUser.firstName = "First name is required";
      if (!data.adminUser.lastName) newErrors.adminUser.lastName = "Last name is required";
      if (!data.adminUser.password) newErrors.adminUser.password = "Password is required";
      else if (data.adminUser.password.length < 8) newErrors.adminUser.password = "Password must be at least 8 characters";
      
      // Ensure admin email differs from institution email
      if (data.email && data.adminUser.email && data.email === data.adminUser.email) {
        newErrors.email = "Institution and admin emails must be different";
        newErrors.adminUser.email = "Institution and admin emails must be different";
      }
    }
    
    setErrors(prev => ({ ...prev, ...newErrors, adminUser: { ...prev.adminUser, ...newErrors.adminUser } }));
    return (
      Object.keys(newErrors).filter(k => k !== "adminUser" && (newErrors as any)[k]).length === 0 &&
      Object.keys(newErrors.adminUser || {}).length === 0
    );
  };  // URL validation helper
  const isValidUrl = (url: string): boolean => {
    try {
      new URL(url);
      return true;
    } catch {
      return false;
    }
  };

  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    
    if (name.startsWith("adminUser.")) {
      const field = name.replace("adminUser.", "");
      setData(prev => ({
        ...prev,
        adminUser: { ...prev.adminUser, [field]: value },
      }));
      setErrors(prev => ({
        ...prev,
        adminUser: { ...prev.adminUser, [field]: undefined },
      }));
    } else {
      setData(prev => ({ ...prev, [name]: value }));
      setErrors(prev => ({ ...prev, [name]: undefined }));
    }
  };

  const handleNext = () => {
    if (validateStep(currentStep)) {
      setCurrentStep(prev => prev + 1);
    } else {
      toast.error("Please fix the highlighted errors before proceeding.");
    }
  };

  const handleBack = () => {
    setCurrentStep(prev => prev - 1);
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    
    if (!validateStep(currentStep)) {
      toast.error("Please fix form errors before submitting.");
      return;
    }
    
    if (!token) {
      toast.error("Please log in to create an institution.");
      return;
    }
    
    setLoading(true);
    setSuccess(null);
    setErrors(prev => ({ ...prev, form: undefined }));
    
    try {
      // Transform data to match backend expectations
      const { adminUser, ...tenantFields } = data;
      
      const payload = {
        tenant: {
          ...tenantFields,
          establishedYear: tenantFields.establishedYear 
            ? parseInt(tenantFields.establishedYear, 10) 
            : undefined,
          // Set contact details to same as institution (no redundancy)
          contactEmail: tenantFields.email,
          contactPhone: tenantFields.phone,
          // Remove subscription fields (as requested)
          subscriptionPlan: undefined,
          maxUsers: 50, // Default reasonable limit
          maxStorageGB: 10, // Default reasonable limit
        },
        adminUser: adminUser,
      };
      
      const response = await createInstitution(payload, token);
      
      if (response && (response.isSystemAdminCreated || response.tenant)) {
        // Upload branding files if they exist
        if (Object.keys(uploadedFiles).length > 0 && response.tenant?.id) {
          try {
            await uploadService.uploadBrandingAssets(uploadedFiles, response.tenant.id);
            toast.success("Branding files uploaded successfully");
          } catch (uploadError: any) {
            console.error("Failed to upload branding files:", uploadError);
            toast.error("Institution created but branding files failed to upload");
          }
        }
        
        // Execute smooth transition instead of immediate redirect
        await executeTransition(response);
      } else {
        throw new Error("Institution creation failed. Please try again.");
      }
      
    } catch (err: any) {
      const errorMessage = err.message || "Failed to create institution";
      setErrors(prev => ({ ...prev, form: errorMessage }));
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const getStepProgress = () => {
    return ((currentStep + 1) / optimizedSteps.length) * 100;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-4">
            Create New Institution
          </h1>
          <p className="text-lg text-gray-600 dark:text-gray-400">
            Set up your institution in 3 simple steps
          </p>
        </div>

        {/* Progress Bar */}
        {/* Enhanced Progress Bar */}
        <div className="mb-8">
          <div className="flex justify-between text-sm font-medium text-gray-600 dark:text-gray-400 mb-2">
            <span>Step {currentStep + 1} of {optimizedSteps.length}</span>
            <span>{Math.round(getStepProgress())}% Complete</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-3 dark:bg-gray-700 overflow-hidden">
            <motion.div 
              initial={{ width: 0 }}
              animate={{ width: `${getStepProgress()}%` }}
              transition={{ duration: 0.5, ease: "easeOut" }}
              className="bg-gradient-to-r from-blue-500 to-indigo-600 h-3 rounded-full relative"
            >
              <motion.div
                animate={{ x: ['-100%', '100%'] }}
                transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent"
              />
            </motion.div>
          </div>
        </div>

        {/* Enhanced Step Indicator */}
        <div className="flex items-center justify-center mb-12">
          {optimizedSteps.map((step, idx) => (
            <React.Fragment key={step.label}>
              <motion.div 
                className="flex flex-col items-center"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.1 }}
              >
                <motion.div
                  className={cn(
                    "relative rounded-full w-16 h-16 flex items-center justify-center font-bold text-lg transition-all duration-300 mb-3",
                    idx === currentStep
                      ? "bg-gradient-to-r from-blue-500 to-indigo-600 text-white shadow-xl"
                      : idx < currentStep
                      ? "bg-green-500 text-white shadow-lg"
                      : "bg-gray-300 dark:bg-gray-600 text-gray-700 dark:text-gray-300"
                  )}
                  animate={{ 
                    scale: idx === currentStep ? 1.1 : 1,
                    rotateY: idx < currentStep ? 360 : 0
                  }}
                  transition={{ duration: 0.3 }}
                >
                  {idx < currentStep ? (
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ delay: 0.2 }}
                    >
                      <Check className="w-6 h-6" />
                    </motion.div>
                  ) : (
                    <motion.div
                      animate={{ 
                        rotate: idx === currentStep ? [0, 5, -5, 0] : 0 
                      }}
                      transition={{ 
                        duration: 2, 
                        repeat: idx === currentStep ? Infinity : 0 
                      }}
                    >
                      {idx === 0 && <Building2 className="w-6 h-6" />}
                      {idx === 1 && <Palette className="w-6 h-6" />}
                      {idx === 2 && <UserCheck className="w-6 h-6" />}
                    </motion.div>
                  )}
                  
                  {/* Pulse animation for current step */}
                  {idx === currentStep && (
                    <motion.div
                      className="absolute inset-0 rounded-full bg-blue-500"
                      animate={{ scale: [1, 1.3, 1], opacity: [0.5, 0, 0.5] }}
                      transition={{ duration: 2, repeat: Infinity }}
                    />
                  )}
                </motion.div>
                
                <motion.span
                  className={cn(
                    "text-sm font-medium text-center transition-colors duration-300",
                    idx === currentStep
                      ? "text-blue-600 dark:text-blue-400"
                      : idx < currentStep
                      ? "text-green-600 dark:text-green-400"
                      : "text-gray-500 dark:text-gray-400"
                  )}
                  animate={{ 
                    fontWeight: idx === currentStep ? 600 : 500 
                  }}
                >
                  {step.label}
                </motion.span>
                <span className="text-xs text-gray-400 mt-1 max-w-24 text-center">
                  {step.description}
                </span>
              </motion.div>
              
              {/* Animated connector line */}
              {idx < optimizedSteps.length - 1 && (
                <motion.div 
                  className="flex items-center mx-6"
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ delay: idx * 0.1 + 0.2, duration: 0.5 }}
                >
                  <motion.div 
                    className={cn(
                      "w-20 h-1 rounded transition-all duration-500",
                      idx < currentStep ? "bg-green-400" : "bg-gray-300 dark:bg-gray-600"
                    )}
                    animate={{ 
                      backgroundColor: idx < currentStep ? "#4ade80" : "#d1d5db" 
                    }}
                    transition={{ duration: 0.5 }}
                  />
                </motion.div>
              )}
            </React.Fragment>
          ))}
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8">
          
          {/* Animated Step Content */}
          <AnimatePresence mode="wait">
            <motion.div
              key={currentStep}
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -50 }}
              transition={{ duration: 0.3, ease: "easeInOut" }}
            >
              {currentStep === 0 && (
                <StreamlinedInstitutionDetails 
                  data={data} 
                  errors={errors} 
                  handleChange={handleChange} 
                  loading={loading} 
                />
              )}
              {currentStep === 1 && (
                <StreamlinedBrandingDetails 
                  data={data} 
                  errors={errors} 
                  handleChange={handleChange} 
                  loading={loading}
                  onFileUpload={handleFileUpload}
                />
              )}
              {currentStep === 2 && (
                <StreamlinedAdminDetails 
                  data={data} 
                  errors={errors} 
                  handleChange={handleChange} 
                  loading={loading} 
                />
              )}
            </motion.div>
          </AnimatePresence>

          {/* Error Messages */}
          {errors.form && (
            <div className="mt-6 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
              <div className="text-red-800 dark:text-red-200 text-center">
                {errors.form}
              </div>
            </div>
          )}

          {/* Success Message */}
          {success && (
            <div className="mt-6 p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
              <div className="text-green-800 dark:text-green-200 text-center font-medium">
                {success}
              </div>
            </div>
          )}

          {/* Enhanced Navigation Buttons */}
          <div className="flex justify-between items-center mt-12 pt-6 border-t border-gray-200 dark:border-gray-700">
            {currentStep > 0 ? (
              <motion.button
                type="button"
                onClick={handleBack}
                disabled={loading || isTransitioning}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className={cn(
                  "flex items-center px-6 py-3 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-gray-500 transition-all duration-200 font-medium",
                  (loading || isTransitioning) && "opacity-50 cursor-not-allowed"
                )}
              >
                <ChevronLeft className="w-4 h-4 mr-2" />
                Back
              </motion.button>
            ) : (
              <div></div>
            )}

            {currentStep < optimizedSteps.length - 1 ? (
              <button
                type="button"
                onClick={handleNext}
                disabled={loading}
                className={cn(
                  "px-8 py-3 bg-gradient-to-r from-blue-500 to-indigo-600 text-white rounded-lg hover:from-blue-600 hover:to-indigo-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-all duration-200 font-medium shadow-lg",
                  loading && "opacity-50 cursor-not-allowed"
                )}
              >
                Next →
              </button>
            ) : (
              <button
                type="submit"
                disabled={loading}
                className={cn(
                  "px-8 py-3 bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-lg hover:from-green-600 hover:to-emerald-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 transition-all duration-200 font-medium shadow-lg",
                  loading && "opacity-50 cursor-not-allowed"
                )}
              >
                {loading ? (
                  <>
                    <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white inline" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Creating Institution...
                  </>
                ) : (
                  "🚀 Create Institution"
                )}
              </button>
            )}
          </div>
        </form>
        
        {/* Transition Overlay */}
        <TransitionOverlay 
          stage={transition.stage}
          progress={transition.progress}
          message={transition.message}
          isVisible={isTransitioning}
        />
      </div>
    </div>
  );
};

export default StreamlinedAddInstitutionForm;

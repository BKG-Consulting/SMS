"use client";
import React, { useState, ChangeEvent, FormEvent } from "react";
import toast from "react-hot-toast";
import { useAuth } from "@/context/auth-context";
import { useRouter } from "next/navigation";
import { validateEmail } from "@/utils/validate";
import { cn } from "@/lib/utils";
import { createInstitution } from "@/api/tenantService";
import InstitutionDetails from "./InstitutionDetails";
import BrandingDetails from "./BrandingDetails";
import LegalDetails from "./LegalDetails";
import AdminDetails from "./AdminDetails";
import { TenantFormData, TenantFormErrors } from "@/types/institution";

// URL validation helper
const isValidUrl = (url: string): boolean => {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
};

const initialState: TenantFormData = {
  name: "",
  domain: "",
  email: "",
  logoUrl: "",
  phone: "",
  type: "UNIVERSITY",
  county: "",
  address: "",
  city: "",
  timezone: "Africa/Nairobi",
  currency: "KES",
  accreditationNumber: "",
  establishedYear: "",
  
  // Enhanced Branding Fields
  primaryColor: "#00A79D",
  secondaryColor: "#EF8201",
  tagline: "",
  description: "",
  website: "",
  country: "Kenya",
  postalCode: "",
  
  // Social Media
  socialMedia: {
    facebook: "",
    twitter: "",
    linkedin: "",
    instagram: "",
  },
  
  // SEO & Marketing
  metaTitle: "",
  metaDescription: "",
  metaKeywords: "",
  
  // Legal & Compliance
  registrationNumber: "",
  legalName: "",
  contactPerson: "",
  contactPhone: "",
  contactEmail: "",
  
  // Subscription & Billing
  subscriptionPlan: "BASIC",
  maxUsers: "10",
  maxStorageGB: "5",
  
  adminUser: {
    email: "",
    firstName: "",
    lastName: "",
    password: "",
    phone: "",
  },
};

const steps = [
  { label: "Institution Details" },
  { label: "Branding & Marketing" },
  { label: "Legal & Compliance" },
  { label: "System Admin Details" },
];

const AddInstitutionForm: React.FC = () => {
  const [data, setData] = useState<TenantFormData>(initialState);
  const [loading, setLoading] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [errors, setErrors] = useState<TenantFormErrors>({ adminUser: {} });
  const [success, setSuccess] = useState<string | null>(null);
  const { token } = useAuth();
  const router = useRouter();

  // Step validation
  const validateStep = (step: number): boolean => {
    const newErrors: TenantFormErrors = { adminUser: {} };
    if (step === 0) {
      if (!data.name) newErrors.name = "Institution name is required";
      if (!data.domain) newErrors.domain = "Domain is required";
      if (!data.email) newErrors.email = "Institution email is required";
      else if (!validateEmail(data.email)) newErrors.email = "Valid institution email is required";
      if (!data.type) newErrors.type = "Type is required";
      if (!data.county) newErrors.county = "County is required";
    } else if (step === 1) {
      // Branding & Marketing validation
      if (!data.tagline) newErrors.tagline = "Tagline is required";
      if (!data.description) newErrors.description = "Description is required";
      if (!data.primaryColor) newErrors.primaryColor = "Primary color is required";
      if (!data.secondaryColor) newErrors.secondaryColor = "Secondary color is required";
      if (data.website && !isValidUrl(data.website)) newErrors.website = "Valid website URL is required";
    } else if (step === 2) {
      // Legal & Compliance validation
      if (!data.legalName) newErrors.legalName = "Legal name is required";
      if (!data.contactPerson) newErrors.contactPerson = "Contact person is required";
      if (!data.contactEmail) newErrors.contactEmail = "Contact email is required";
      else if (!validateEmail(data.contactEmail)) newErrors.contactEmail = "Valid contact email is required";
      if (!data.contactPhone) newErrors.contactPhone = "Contact phone is required";
    } else if (step === 3) {
      if (!newErrors.adminUser) newErrors.adminUser = {};
      if (!data.adminUser.email) newErrors.adminUser.email = "Admin email is required";
      else if (!validateEmail(data.adminUser.email)) newErrors.adminUser.email = "Valid admin email is required";
      if (!data.adminUser.firstName) newErrors.adminUser.firstName = "First name is required";
      if (!data.adminUser.lastName) newErrors.adminUser.lastName = "Last name is required";
      if (!data.adminUser.password) newErrors.adminUser.password = "Password is required";
      if (data.email && data.adminUser.email && data.email === data.adminUser.email) {
        newErrors.email = "Institution and admin emails must be different";
        newErrors.adminUser.email = "Institution and admin emails must be different";
      }
    }
    setErrors((prev) => ({ ...prev, ...newErrors, adminUser: { ...prev.adminUser, ...newErrors.adminUser } }));
    return (
      Object.keys(newErrors).filter((k) => k !== "adminUser" && (newErrors as any)[k]).length === 0 &&
      Object.keys(newErrors.adminUser || {}).length === 0
    );
  };

  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    if (name.startsWith("adminUser.")) {
      setData((prev) => ({
        ...prev,
        adminUser: { ...prev.adminUser, [name.replace("adminUser.", "")]: value },
      }));
      setErrors((prev) => ({
        ...prev,
        adminUser: { ...((prev.adminUser as object) || {}), [name.replace("adminUser.", "")]: undefined },
      }));
    } else if (name.startsWith("socialMedia.")) {
      const socialPlatform = name.replace("socialMedia.", "");
      setData((prev) => ({
        ...prev,
        socialMedia: { ...prev.socialMedia, [socialPlatform]: value },
      }));
    } else {
      setData((prev) => ({ ...prev, [name]: value }));
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  };

  const handleNext = () => {
    if (validateStep(currentStep)) {
      setCurrentStep((prev) => prev + 1);
    } else {
      toast.error("Please fix errors before proceeding.");
    }
  };

  const handleBack = () => {
    setCurrentStep((prev) => prev - 1);
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!validateStep(currentStep)) {
      toast.error("Please fix form errors before submitting.");
      return;
    }
    if (!token) {
      setErrors((prev) => ({ ...prev, form: "Authentication token is missing. Please log in." }));
      toast.error("Please log in to create an institution.");
      return;
    }
    setLoading(true);
    setSuccess(null);
    setErrors((prev) => ({ ...prev, form: undefined }));
    try {
      // Wrap payload as { tenant: { ... }, adminUser: { ... } }
      const { adminUser, ...tenantFields } = data;
      const payload = {
        tenant: {
          ...tenantFields,
          establishedYear: tenantFields.establishedYear
            ? parseInt(tenantFields.establishedYear, 10)
            : undefined,
        },
        adminUser: adminUser,
      };
      const response = await createInstitution(payload, token);
      if (response && (response.isSystemAdminCreated || response.tenant)) {
        setSuccess("Institution created successfully!");
        toast.success("Institution created successfully!");
        setTimeout(() => {
          router.push("/tables");
        }, 1200);
      } else {
        throw new Error("Institution creation failed. Please try again.");
      }
    } catch (err: any) {
      setErrors((prev) => ({ ...prev, form: err.message || "Failed to create institution" }));
      toast.error(err.message || "Failed to create institution. Please try again or contact support.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-8 bg-white dark:bg-gray-800 p-8 rounded-lg shadow max-w-2xl mx-auto"
      aria-labelledby="add-institution-form"
    >
      {/* Stepper */}
      <div className="flex items-center justify-center mb-8">
        {steps.map((step, idx) => (
          <React.Fragment key={step.label}>
            <div className="flex flex-col items-center">
              <div
                className={cn(
                  "rounded-full w-8 h-8 flex items-center justify-center font-bold",
                  idx === currentStep
                    ? "bg-blue-600 text-white"
                    : idx < currentStep
                    ? "bg-green-500 text-white"
                    : "bg-gray-300 text-gray-700"
                )}
              >
                {idx + 1}
              </div>
              <span className={cn("mt-2 text-xs font-medium", idx === currentStep ? "text-blue-600" : "text-gray-500")}>{step.label}</span>
            </div>
            {idx < steps.length - 1 && <div className="w-8 h-1 bg-gray-300 mx-2 rounded" />}
          </React.Fragment>
        ))}
      </div>
      {/* Step Content */}
      {currentStep === 0 && <InstitutionDetails data={data} errors={errors} handleChange={handleChange} loading={loading} />}
      {currentStep === 1 && <BrandingDetails data={data} errors={errors} handleChange={handleChange} loading={loading} />}
      {currentStep === 2 && <LegalDetails data={data} errors={errors} handleChange={handleChange} loading={loading} />}
      {currentStep === 3 && <AdminDetails data={data} errors={errors} handleChange={handleChange} loading={loading} />}
      {/* Error and Success */}
      {errors.form && (
        <div className="text-red-500 text-center" role="alert">
          {errors.form}
          <button
            type="button"
            className="ml-2 text-blue-600 underline dark:text-blue-400"
            onClick={() => setErrors((prev) => ({ ...prev, form: undefined }))}
            aria-label="Retry form submission"
          >
            Retry
          </button>
        </div>
      )}
      {errors.adminUser?.form && (
        <div className="text-red-500 text-center" role="alert">
          {errors.adminUser.form}
        </div>
      )}
      {success && (
        <div className="text-green-600 text-center" role="status">
          {success}
        </div>
      )}
      {/* Navigation Buttons */}
      <div className="flex justify-between gap-4 mt-8">
        {currentStep > 0 && (
          <button
            type="button"
            className="px-4 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300 focus:outline-none"
            onClick={handleBack}
            disabled={loading}
          >
            Back
          </button>
        )}
        {currentStep < steps.length - 1 && (
          <button
            type="button"
            className="ml-auto px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none"
            onClick={handleNext}
            disabled={loading}
          >
            Next
          </button>
        )}
        {currentStep === steps.length - 1 && (
          <button
            type="submit"
            className={cn(
              "ml-auto px-4 py-2 bg-blue-600 text-white font-medium rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors",
              loading && "opacity-50 cursor-not-allowed"
            )}
            disabled={loading}
            aria-disabled={loading}
          >
            {loading ? "Creating..." : "Create Institution"}
          </button>
        )}
      </div>
    </form>
  );
};

export default AddInstitutionForm;
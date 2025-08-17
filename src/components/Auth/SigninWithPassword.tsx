"use client";
import Link from "next/link";
import React, { useState, ChangeEvent, FormEvent } from "react";
import { useAuth } from "@/context/auth-context";
import { motion } from "framer-motion";
import AccountLockoutModal from "./AccountLockoutModal";
import RateLimitModal from "./RateLimitModal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Eye, EyeOff, Lock, Mail } from "lucide-react";
import { useTenant } from '@/context/tenant-context';
import { usePermissions } from '@/context/permission-context';
import { Label } from '@/components/ui/label';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';

function Spinner() {
  return (
    <div className="flex justify-center items-center p-6">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-500 border-t-transparent" />
    </div>
  );
}

export default function SigninWithPassword() {
  const [data, setData] = useState({
    email: "",
    password: "",
    remember: false,
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showLockoutModal, setShowLockoutModal] = useState(false);
  const [lockoutRemainingSeconds, setLockoutRemainingSeconds] = useState(0);
  const [showRateLimitModal, setShowRateLimitModal] = useState(false);
  const [rateLimitSeconds, setRateLimitSeconds] = useState(0);
  const [showPassword, setShowPassword] = useState(false);
  const { login, loading: authLoading } = useAuth();
  const { hasPermission, isReady, permissions } = usePermissions();
  const { branding, tenant, loading: tenantLoading } = useTenant();

  // Debug logging
  console.log('SigninWithPassword render:', { authLoading, tenantLoading });

  // Wait for the AuthProvider to finish its initial check
  // Only show loading if auth is still initializing, not tenant loading
  if (authLoading) {
    console.log('Showing auth loading spinner');
    return <Spinner />;
  }

  const validateForm = () => {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
      setError("Please enter a valid email address");
      return false;
    }
    if (data.password.length < 8) {
      setError("Password must be at least 8 characters long");
      return false;
    }
    return true;
  };

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    setData({
      ...data,
      [e.target.name]: e.target.type === "checkbox" ? e.target.checked : e.target.value,
    });
    setError(null);
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!validateForm()) return;

    setIsSubmitting(true);
    setError(null);
    try {
      console.log('🔧 SigninWithPassword - Starting login for:', data.email);
      await login(data.email, data.password);
      console.log('🔧 SigninWithPassword - Login completed successfully');
      // Token storage is now handled by Zustand in the auth context
    } catch (err) {
      console.error('🔧 SigninWithPassword - Login error:', err);
      let message = "An error occurred";
      if (err && typeof err === "object") {
        if ("response" in err && err.response && typeof err.response === "object") {
          message = (err as any).response?.data?.error?.message || (err as any).message || message;
        } else if ("message" in err) {
          message = (err as any).message || message;
        }
      }
      // Handle account lockout scenarios
      if (message.includes("Account temporarily locked")) {
        const match = message.match(/(\d+) minutes/);
        if (match) {
          const minutes = parseInt(match[1]);
          setLockoutRemainingSeconds(minutes * 60);
        } else {
          setLockoutRemainingSeconds(15 * 60); // fallback
        }
        setShowLockoutModal(true);
        setError(null);
      } else if (message.includes("Too many login attempts from this IP")) {
        // Try to extract seconds if present, else default to 15 minutes
        const match = message.match(/in (\d+) (seconds|minutes)/);
        let seconds = 15 * 60;
        if (match) {
          seconds = match[2] === 'minutes' ? parseInt(match[1]) * 60 : parseInt(match[1]);
        }
        setRateLimitSeconds(seconds);
        setShowRateLimitModal(true);
        setError(null);
      } else {
        setError(message);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRetryLogin = () => {
    setShowLockoutModal(false);
    setError(null);
    // Clear the form or keep it for retry
  };

  const handleCloseLockoutModal = () => {
    setShowLockoutModal(false);
  };

  return (
    <>
      <div className="flex flex-col items-center mb-6">
        {branding?.logoUrl && branding.logoUrl !== '/images/default-logo.png' ? (
          <img
            src={branding.logoUrl}
            alt={tenant?.name || 'Institution Logo'}
            width={48}
            height={48}
            className="mb-2 object-contain"
          />
        ) : (
          <div className="mb-2 h-12 w-12 rounded-full bg-gray-200 flex items-center justify-center">
            {/* fallback icon */}
          </div>
        )}
        <h2 className="text-2xl font-bold mb-1" style={{ color: branding?.primaryColor }}>
          {tenant?.name || 'Welcome back'}
        </h2>
        <p className="text-gray-500 dark:text-gray-400 text-sm">Sign in to your account</p>
      </div>
      <motion.form
        onSubmit={handleSubmit}
        className="space-y-6 max-w-md mx-auto p-0 bg-transparent"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        role="form"
        aria-labelledby="signin-form"
      >
        <div>
          <Label htmlFor="email">Email</Label>
          <div className="relative">
            <Input
              type="email"
              id="email"
              name="email"
              value={data.email}
              onChange={handleChange}
              placeholder="Enter your email"
              required
              aria-required="true"
              autoComplete="email"
              className="pr-10"
            />
            <Mail className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
          </div>
        </div>
        <div>
          <Label htmlFor="password">Password</Label>
          <div className="relative">
            <Input
              type={showPassword ? "text" : "password"}
              id="password"
              name="password"
              value={data.password}
              onChange={handleChange}
              placeholder="Enter your password"
              required
              aria-required="true"
              autoComplete="current-password"
              className="pr-10"
            />
            <button
              type="button"
              tabIndex={-1}
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 focus:outline-none"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>
        <div className="flex items-center justify-between">
          <div className="flex items-center">
            <input
              type="checkbox"
              id="remember"
              name="remember"
              checked={data.remember}
              onChange={handleChange}
              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded dark:bg-gray-700 dark:border-gray-600"
              aria-label="Remember me"
            />
            <label htmlFor="remember" className="ml-2 block text-sm text-gray-700 dark:text-gray-200">
              Remember me
            </label>
          </div>
          <Link
            href="/auth/forgot-password"
            className="text-sm hover:underline"
            style={{ color: '#ef8201' }}
          >
            Forgot Password?
          </Link>
        </div>
        {error && !showLockoutModal && !showRateLimitModal && (
          <Alert variant="destructive" className="text-sm">
            <AlertTitle>Error</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        <Button
          type="submit"
          style={{ backgroundColor: branding?.primaryColor }}
          className="w-full flex justify-center items-center gap-2 text-white hover:brightness-110"
          variant="ghost"
          disabled={isSubmitting}
          aria-disabled={isSubmitting}
        >
          {isSubmitting ? (
            <span className="inline-block bg-teal-400 animate-spin rounded-full border-2 border-white border-t-transparent h-4 w-4" />
          ) : (
            <Lock className="h-4 w-4 mr-1" />
          )}
          Sign In
        </Button>
      </motion.form>
      <AccountLockoutModal
        isOpen={showLockoutModal}
        remainingSeconds={lockoutRemainingSeconds}
        onClose={handleCloseLockoutModal}
        onRetry={handleRetryLogin}
      />
      <RateLimitModal
        isOpen={showRateLimitModal}
        seconds={rateLimitSeconds}
        onClose={() => setShowRateLimitModal(false)}
      />

      {/* Debug info - remove in production */}
      <div className="text-xs text-gray-500 mt-4 p-2 bg-gray-100 rounded">
        <div>Permissions Ready: {isReady() ? '✅' : '❌'}</div>
        <div>Permissions Count: {permissions.length}</div>
        <div>Sample Permission: {hasPermission('auditProgram:create') ? '✅ auditProgram:create' : '❌ auditProgram:create'}</div>
      </div>
    </>
  );
}
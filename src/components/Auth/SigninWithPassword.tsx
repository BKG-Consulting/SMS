"use client";
import Link from "next/link";
import React, { useState, ChangeEvent, FormEvent } from "react";
import { useAuth } from "@/context/auth-context";
import { motion } from "framer-motion";
import AccountLockoutModal from "./AccountLockoutModal";
import RateLimitModal from "./RateLimitModal";
import { EmailIcon, PasswordIcon } from "@/assets/icons";
import { Eye, EyeOff } from "lucide-react";

function Spinner() {
  return (
    <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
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
  const { login, loading: authLoading } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [showRateLimitModal, setShowRateLimitModal] = useState(false);
  const [rateLimitSeconds, setRateLimitSeconds] = useState(60 * 5); // default 5 min, can adjust

  // Wait for the AuthProvider to finish its initial check
  // Remove the full-page spinner; always show the form
  // if (authLoading) {
  //   return <Spinner />;
  // }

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
    if (isSubmitting || authLoading) return; // Prevent double submission
    console.log('Login form submitted');
    if (!validateForm()) return;

    setIsSubmitting(true);
    setError(null);
    try {
      await login(data.email, data.password);
      // Token storage is now handled by Zustand in the auth context
    } catch (err) {
      let message = "An error occurred";
      let errorCode = undefined;
      if (err && typeof err === "object") {
        if ("response" in err && err.response && typeof err.response === "object") {
          message = (err as any).response?.data?.error?.message || (err as any).message || message;
          errorCode = (err as any).response?.data?.error?.code;
        } else if ("message" in err) {
          message = (err as any).message || message;
        }
      }
      if (errorCode === "RATE_LIMITED") {
        // Optionally parse retry-after from headers or set a default
        setRateLimitSeconds(60 * 5); // 5 minutes default
        setShowRateLimitModal(true);
        setError(null);
        return;
      }
      
      // Handle account lockout scenarios
      if (message.includes("Account temporarily locked")) {
        const match = message.match(/(\d+) minutes/);
        if (match) {
          const minutes = parseInt(match[1]);
          setLockoutRemainingSeconds(minutes * 60);
          setShowLockoutModal(true);
        }
      } else if (message.includes("Too many login attempts from this IP")) {
        message = "Too many login attempts from this IP address. Please try again later.";
      }
      
      console.log("Signin error:", { message, email: data.email });
      setError(message);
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

  if (showRateLimitModal) {
    return (
      <RateLimitModal
        isOpen={showRateLimitModal}
        seconds={rateLimitSeconds}
        onClose={() => setShowRateLimitModal(false)}
      />
    );
  }

  return (
    <>
      <motion.form
        onSubmit={handleSubmit}
        className="space-y-6 max-w-md mx-auto p-8 bg-white dark:bg-gray-800 rounded-2xl shadow-xl border border-gray-100 dark:border-gray-700"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        role="form"
        aria-labelledby="signin-form"
      >
        <h2 className="text-2xl font-bold text-center mb-6 text-gray-900 dark:text-white tracking-tight">Sign in to your account</h2>
        <div>
          <label htmlFor="email" className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-1">
            Email
          </label>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
              <EmailIcon className="w-5 h-5" />
            </span>
            <input
              type="email"
              id="email"
              name="email"
              value={data.email}
              onChange={handleChange}
              placeholder="Enter your email"
              className="mt-1 w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-[#00A79D] dark:bg-gray-700 dark:text-white text-base disabled:bg-gray-100 disabled:dark:bg-gray-800"
              required
              aria-required="true"
              disabled={isSubmitting || authLoading}
              autoComplete="email"
            />
          </div>
        </div>
        <div>
          <label htmlFor="password" className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-1">
            Password
          </label>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
              <PasswordIcon className="w-5 h-5" />
            </span>
            <input
              type={showPassword ? "text" : "password"}
              id="password"
              name="password"
              value={data.password}
              onChange={handleChange}
              placeholder="Enter your password"
              className="mt-1 w-full pl-10 pr-10 py-2 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-[#00A79D] dark:bg-gray-700 dark:text-white text-base disabled:bg-gray-100 disabled:dark:bg-gray-800"
              required
              aria-required="true"
              disabled={isSubmitting || authLoading}
              autoComplete="current-password"
            />
            <button
              type="button"
              tabIndex={-1}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 focus:outline-none"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              disabled={isSubmitting || authLoading}
            >
              {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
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
              className="h-4 w-4 text-[#00A79D] focus:ring-[#00A79D] border-gray-300 rounded dark:bg-gray-700 dark:border-gray-600"
              aria-label="Remember me"
              disabled={isSubmitting || authLoading}
            />
            <label htmlFor="remember" className="ml-2 block text-sm text-gray-700 dark:text-gray-200">
              Remember me
            </label>
          </div>
          <Link
            href="/auth/forgot-password"
            className="text-sm font-medium hover:underline"
            style={{ color: '#EF8201' }}
          >
            Forgot Password?
          </Link>
        </div>
        {error && (
          <motion.div
            className="text-red-500 text-sm bg-red-50 dark:bg-red-900/50 p-3 rounded-md"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.2 }}
            role="alert"
          >
            {error}
          </motion.div>
        )}
        <button
          type="submit"
          className="w-full flex justify-center items-center gap-2 px-4 py-2 bg-[#00A79D] text-white font-semibold rounded-lg shadow-md hover:bg-[#009688] focus:outline-none focus:ring-2 focus:ring-[#00A79D] focus:ring-offset-2 disabled:opacity-60 disabled:cursor-not-allowed transition-colors text-base"
          disabled={isSubmitting || authLoading}
          aria-disabled={isSubmitting || authLoading}
        >
          {isSubmitting || authLoading ? <Spinner /> : null}
          {isSubmitting || authLoading ? 'Signing In...' : 'Sign In'}
        </button>
      </motion.form>

      <AccountLockoutModal
        isOpen={showLockoutModal}
        remainingSeconds={lockoutRemainingSeconds}
        onClose={handleCloseLockoutModal}
        onRetry={handleRetryLogin}
      />
    </>
  );
}
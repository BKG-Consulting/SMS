"use client";
import Link from "next/link";
import React, { useState, ChangeEvent, FormEvent } from "react";
import { useAuth } from "@/context/auth-context";
import { motion } from "framer-motion";
import AccountLockoutModal from "./AccountLockoutModal";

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
  const { login, loading: authLoading } = useAuth();

  // Wait for the AuthProvider to finish its initial check
  if (authLoading) {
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
      await login(data.email, data.password);
      // Token storage is now handled by Zustand in the auth context
    } catch (err) {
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

  return (
    <>
      <motion.form
        onSubmit={handleSubmit}
        className="space-y-6 max-w-md mx-auto p-6 bg-white dark:bg-gray-800 rounded-lg shadow-md"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        role="form"
        aria-labelledby="signin-form"
      >
        <div>
          <label htmlFor="email" className="block text-sm font-medium text-gray-700 dark:text-gray-200">
            Email
          </label>
          <input
            type="email"
            id="email"
            name="email"
            value={data.email}
            onChange={handleChange}
            placeholder="Enter your email"
            className="mt-1 w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
            required
            aria-required="true"
          />
        </div>
        <div>
          <label htmlFor="password" className="block text-sm font-medium text-gray-700 dark:text-gray-200">
            Password
          </label>
          <input
            type="password"
            id="password"
            name="password"
            value={data.password}
            onChange={handleChange}
            placeholder="Enter your password"
            className="mt-1 w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
            required
            aria-required="true"
          />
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
            className="text-sm text-blue-600 hover:underline dark:text-blue-400"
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
          className="w-full flex justify-center items-center gap-2 px-4 py-2 bg-blue-600 text-white font-medium rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          disabled={isSubmitting}
          aria-disabled={isSubmitting}
        >
          Sign In
          {isSubmitting && (
            <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
          )}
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
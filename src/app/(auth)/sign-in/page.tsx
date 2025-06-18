import Signin from "@/components/Auth/Signin";
import type { Metadata } from "next";

export const metadata = {
  title: "Sign In",
};

export default function SignIn() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 dark:bg-gray-900 px-4 py-12 sm:px-6 lg:px-8">
      <div className="w-full max-w-md">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-8">
          <h2 className="text-2xl font-semibold text-gray-900 dark:text-white text-center mb-6">
            Sign In
          </h2>
          <Signin />
          <p className="mt-4 text-center text-sm text-gray-600 dark:text-gray-300">
            Don't have an account?{' '}
            <a href="/signup" className="text-blue-600 hover:underline dark:text-blue-400">
              Sign up
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}
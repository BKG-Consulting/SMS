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
         
          <Signin />
        
        </div>
      </div>
    </div>
  );
}
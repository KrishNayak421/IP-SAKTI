"use client";

import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Loader2, ShieldCheck, Scale, Globe2 } from "lucide-react";

export default function LoginPage() {
  const { isAuthenticated, isLoading } = useAuth();
  const router = useRouter();
  const [isRedirecting, setIsRedirecting] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      router.push("/");
    }
  }, [isAuthenticated, router]);

  const handleGoogleLogin = () => {
    setIsRedirecting(true);
    // Redirects to FastAPI backend which handles the Google OAuth flow
    window.location.href = "http://localhost:8000/auth/login";
  };

  if (isLoading || isAuthenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Left Column: Branding and Value Prop */}
      <div className="hidden lg:flex lg:w-1/2 flex-col justify-between bg-blue-900 p-12 text-white relative overflow-hidden">
        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10"></div>
        <div className="relative z-10">
          <div className="flex items-center space-x-3 mb-16">
            <div className="bg-white p-2 rounded-lg">
              <Scale className="h-8 w-8 text-blue-900" />
            </div>
            <span className="text-2xl font-bold tracking-wider">IP-SAKTI</span>
          </div>

          <h1 className="text-5xl font-extrabold leading-tight mb-6">
            Intelligent Ayurveda IP & Regulatory Guidance
          </h1>
          <p className="text-blue-100 text-lg mb-12 max-w-lg">
            A comprehensive AI assistant empowering practitioners, researchers, and startups with advanced insights into traditional knowledge and intellectual property rights.
          </p>

          <div className="space-y-6">
            <div className="flex items-center space-x-4">
              <div className="bg-blue-800/50 p-3 rounded-full">
                <ShieldCheck className="h-6 w-6 text-blue-300" />
              </div>
              <span className="text-lg font-medium text-blue-50">Enterprise-Grade Security</span>
            </div>
            <div className="flex items-center space-x-4">
              <div className="bg-blue-800/50 p-3 rounded-full">
                <Globe2 className="h-6 w-6 text-blue-300" />
              </div>
              <span className="text-lg font-medium text-blue-50">Government Compliant Framework</span>
            </div>
          </div>
        </div>
        
        <div className="relative z-10 text-sm text-blue-300/80">
          &copy; {new Date().getFullYear()} IP-SAKTI Initiative. All rights reserved.
        </div>
      </div>

      {/* Right Column: Login Form */}
      <div className="flex w-full lg:w-1/2 items-center justify-center p-8 sm:p-12">
        <div className="w-full max-w-md space-y-8">
          <div className="text-center">
            <h2 className="mt-6 text-3xl font-bold tracking-tight text-gray-900">
              Welcome back
            </h2>
            <p className="mt-2 text-sm text-gray-600">
              Please sign in to access your dashboard
            </p>
          </div>

          <div className="mt-8 space-y-6">
            <div className="space-y-4">
              <button
                onClick={handleGoogleLogin}
                disabled={isRedirecting}
                className="group relative flex w-full justify-center items-center rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm font-semibold text-gray-700 shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-all disabled:opacity-70 disabled:cursor-not-allowed"
              >
                {isRedirecting ? (
                  <Loader2 className="mr-3 h-5 w-5 animate-spin text-gray-400" />
                ) : (
                  <svg className="mr-3 h-5 w-5" viewBox="0 0 24 24">
                    <path
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                      fill="#4285F4"
                    />
                    <path
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      fill="#34A853"
                    />
                    <path
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                      fill="#FBBC05"
                    />
                    <path
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                      fill="#EA4335"
                    />
                  </svg>
                )}
                {isRedirecting ? "Connecting securely..." : "Continue with Google"}
              </button>
            </div>

            <div className="mt-6 text-center text-xs text-gray-500">
              By signing in, you agree to our Terms of Service and Privacy Policy.
              This system is restricted to authorized personnel.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

"use client";

import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Loader2, ShieldCheck, Scale, Leaf, BookOpen, Globe2 } from "lucide-react";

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
      <div className="flex min-h-screen items-center justify-center bg-[#fbf9f4]">
        <Loader2 className="h-8 w-8 animate-spin text-[#1b5e3a]" />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-[#fbf9f4]">
      {/* Left Column: Ayurvedic Green Branding and Architectural Value Prop */}
      <div className="hidden lg:flex lg:w-1/2 flex-col justify-between bg-gradient-to-br from-[#12442d] via-[#165639] to-[#1e6b46] p-12 text-white relative overflow-hidden">
        <div className="relative z-10">
          <div className="flex items-center space-x-3 mb-12">
            <div className="bg-white/10 p-2.5 rounded-xl border border-white/20 backdrop-blur-xs">
              <Scale className="h-7 w-7 text-[#f6d89b]" />
            </div>
            <div>
              <span className="text-2xl font-black tracking-wider text-white">IP-SAKTI</span>
              <span className="block text-[11px] font-bold text-[#cce5d6] tracking-widest uppercase">
                Sahayak Regulatory Suite
              </span>
            </div>
          </div>

          <h1 className="text-4xl font-extrabold leading-tight mb-5 text-white">
            xAI Multilingual Agentic RAG System for Ayurveda IP Guardrails
          </h1>
          <p className="text-[#cce5d6] text-base mb-10 max-w-lg leading-relaxed">
            Automating Rule 158B regulatory classification, sovereign Traditional Knowledge Digital Library (TKDL) Section 3(p) defense, and Access & Benefit-Sharing audits.
          </p>

          <div className="space-y-4">
            <div className="flex items-center space-x-3.5 bg-white/5 border border-white/10 p-3.5 rounded-xl backdrop-blur-xs">
              <div className="bg-[#ffffff]/15 p-2 rounded-lg shrink-0">
                <ShieldCheck className="h-5 w-5 text-[#87f1a8]" />
              </div>
              <div>
                <span className="text-sm font-bold text-white block">Rule 158B Automated Audits</span>
                <span className="text-xs text-[#c0decb]">Formulation classification check and standardized licensing dossier generation.</span>
              </div>
            </div>

            <div className="flex items-center space-x-3.5 bg-white/5 border border-white/10 p-3.5 rounded-xl backdrop-blur-xs">
              <div className="bg-[#ffffff]/15 p-2 rounded-lg shrink-0">
                <BookOpen className="h-5 w-5 text-[#87f1a8]" />
              </div>
              <div>
                <span className="text-sm font-bold text-white block">Sovereign Patent Defense</span>
                <span className="text-xs text-[#c0decb]">Section 3(p) pre-screening against classical Ayurvedic Samhitas to prevent biopiracy.</span>
              </div>
            </div>

            <div className="flex items-center space-x-3.5 bg-white/5 border border-white/10 p-3.5 rounded-xl backdrop-blur-xs">
              <div className="bg-[#ffffff]/15 p-2 rounded-lg shrink-0">
                <Globe2 className="h-5 w-5 text-[#87f1a8]" />
              </div>
              <div>
                <span className="text-sm font-bold text-white block">WIPO & NBA Harmonization</span>
                <span className="text-xs text-[#c0decb]">Aligning biological resource tracking with national Access & Benefit-Sharing rules.</span>
              </div>
            </div>
          </div>
        </div>
        
        <div className="relative z-10 text-xs text-[#b8dbca] pt-8 border-t border-white/10">
          &copy; {new Date().getFullYear()} IP-SAKTI Platform. All rights reserved.
        </div>
      </div>

      {/* Right Column: Warm Parchment Login Area */}
      <div className="flex w-full lg:w-1/2 items-center justify-center p-8 sm:p-12">
        <div className="w-full max-w-md space-y-8 bg-[#ffffff] p-8 sm:p-10 rounded-2xl border border-[#ded5c5] shadow-xs">
          <div className="text-center">
            <div className="w-12 h-12 rounded-2xl bg-[#eaf3ed] border border-[#c5e1d0] text-[#1b5e3a] flex items-center justify-center mx-auto mb-3">
              <Leaf className="w-6 h-6" />
            </div>
            <h2 className="text-2xl font-bold tracking-tight text-[#1a291e]">
              Welcome to IP-SAKTI
            </h2>
            <p className="mt-1 text-xs text-[#5e6f61]">
              Sign in to access your regulatory classification dashboard & AI assistant
            </p>
          </div>

          <div className="mt-8 space-y-6">
            <div>
              <button
                onClick={handleGoogleLogin}
                disabled={isRedirecting}
                className="group relative flex w-full justify-center items-center rounded-xl border border-[#d8cdbc] bg-[#faf8f3] px-4 py-3 text-sm font-bold text-[#1c291e] shadow-2xs hover:bg-[#f3ece0] hover:border-[#1b5e3a] focus:outline-none focus:ring-2 focus:ring-[#1b5e3a] transition-all disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer"
              >
                {isRedirecting ? (
                  <Loader2 className="mr-3 h-5 w-5 animate-spin text-[#1b5e3a]" />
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
                {isRedirecting ? "Connecting securely..." : "Sign in with Google"}
              </button>
            </div>

            <div className="text-center text-[11px] text-[#78887a] leading-relaxed">
              By accessing this system, you agree to comply with sovereign biological data security norms and authorized AYUSH research protocols.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

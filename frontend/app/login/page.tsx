"use client";

import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Loader2, ArrowRight } from "lucide-react";
import { VortexCanvas } from "@/components/VortexCanvas";
import { FloatingAgentNodes } from "@/components/FloatingAgentNodes";
import { API_URL } from "@/lib/api";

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
    window.location.href = `${API_URL}/auth/login`;
  };

  if (isLoading || isAuthenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#fbf9f4]">
        <Loader2 className="h-8 w-8 animate-spin text-[#1b5e3a]" />
      </div>
    );
  }

  return (
    <div className="min-h-screen cyber-canvas-bg flex flex-col text-[#14281D] relative selection:bg-[#10B981] selection:text-white">
      
      {/* Precision Monospace Viewport Coordinate Markers */}
      <div className="fixed top-2 left-4 pointer-events-none text-[10px] font-mono text-[#163C27]/40 z-40 hidden md:block">
        + [28.6139° N, 77.2090° E] // TKDL-GRID
      </div>
      <div className="fixed top-2 right-4 pointer-events-none text-[10px] font-mono text-[#163C27]/40 z-40 hidden md:block">
        + [18.9220° N, 72.8347° E] // AYUSH-NODE
      </div>
      <div className="fixed bottom-2 left-4 pointer-events-none text-[10px] font-mono text-[#163C27]/40 z-40 hidden md:block">
        + [13.0827° N, 80.2707° E] // ABS-STATION
      </div>
      <div className="fixed bottom-2 right-4 pointer-events-none text-[10px] font-mono text-[#163C27]/40 z-40 hidden md:block">
        + [22.5726° N, 88.3639° E] // SAMHITA-DB
      </div>

      <div className="flex-1 flex flex-col justify-center py-12">
        <section className="relative w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            
            {/* Left Column (55% width -> 7 cols in 12-grid layout) */}
            <div className="lg:col-span-7 space-y-6 z-10">
              
              {/* Pill Chip (Status Hook) */}
              <div className="inline-flex items-center gap-2 bg-emerald-900/5 border border-emerald-800/20 text-[#163C27] font-mono text-xs px-3.5 py-1.5 rounded-full backdrop-blur-md shadow-xs">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#10B981] opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-[#10B981]" />
                </span>
                <span className="font-bold tracking-wide">✦ AGENTIC AYURVEDIC INTELLIGENCE ENGINE</span>
              </div>

              {/* Headline (Futuristic Editorial) */}
              <h1 className="text-4xl sm:text-5xl lg:text-[58px] font-bold tracking-tight text-[#163C27] leading-[1.08] font-serif-heading">
                AI Agents That{" "}
                <span className="bg-gradient-to-r from-[#163C27] via-[#10B981] to-[#2D6A4F] bg-clip-text text-transparent">
                  Reason, Protect & Audit
                </span>{" "}
                Ayurvedic Formulations.
              </h1>

              {/* Subtitle */}
              <p className="text-[#21352A]/85 text-base sm:text-lg max-w-xl font-normal leading-relaxed">
                Orchestrate autonomous multi-agent RAG pipelines cross-referencing AYUSH Rule 158B, Section 3(p) TKDL exclusions, and biodiversity access guidelines in real time.
              </p>

              {/* CTA Group: Login Button */}
              <div className="pt-2 flex flex-wrap items-center gap-4">
                <button
                  onClick={handleGoogleLogin}
                  disabled={isRedirecting}
                  className="bg-[#163C27] text-white px-8 py-4 rounded-full font-semibold shadow-[0_10px_25px_-5px_rgba(22,60,39,0.3)] hover:scale-105 hover:bg-[#10B981] hover:text-[#163C27] active:scale-95 transition-all flex items-center gap-3 cursor-pointer group disabled:opacity-70 disabled:cursor-not-allowed"
                >
                  {isRedirecting ? (
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  ) : (
                    <svg className="h-5 w-5 bg-white rounded-full p-0.5" viewBox="0 0 24 24">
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
                  <span>{isRedirecting ? "Connecting securely..." : "Sign in with Google"}</span>
                  {!isRedirecting && <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />}
                </button>
              </div>
            </div>

            {/* Right Column (45% width -> 5 cols in 12-grid layout): Particle Vortex & Orbiting Agents */}
            <div className="lg:col-span-5 relative flex items-center justify-center min-h-[460px]">
              {/* HTML5 Bio-Luminescent Vortex Canvas */}
              <VortexCanvas />

              {/* Orbiting Floating Agent Modules */}
              <FloatingAgentNodes onSelectNode={() => {}} />
            </div>

          </div>

          {/* 4. Technical Framework Strip (Bottom Grid Anchor) */}
          <div className="mt-16 pt-6 border-t border-[#163C27]/10 flex flex-col items-center justify-center space-y-3">
            <span className="text-[11px] font-mono font-bold tracking-widest text-[#163C27]/60 uppercase">
              // FEDERATED COMPLIANCE & REGULATORY PROTOCOLS
            </span>
            <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3">
              {[
                '[ AYUSH Rule 158B ]',
                '[ CSIR - TKDL Corpus ]',
                '[ Biological Diversity Act 2024 ]',
                '[ WIPO IGC Framework ]',
                '[ Indian Patent Office Sec 3(p) ]'
              ].map((badge) => (
                <span
                  key={badge}
                  className="px-3.5 py-1.5 rounded-full bg-white/70 backdrop-blur-md border border-[#163C27]/12 text-[#163C27] font-mono text-[11px] font-semibold hover:border-[#10B981] hover:text-[#10B981] hover:shadow-[0_0_12px_rgba(16,185,129,0.25)] transition-all cursor-default"
                >
                  {badge}
                </span>
              ))}
            </div>
          </div>
        </section>
      </div>

    </div>
  );
}

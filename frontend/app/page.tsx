'use client';

import { useState, useEffect } from "react";
import { UserMenu } from "@/components/UserMenu";
import { useAuth } from "@/context/AuthContext";
import { productApi, resolveApiUrl } from "@/lib/api";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";

import { InteractiveModals } from "@/components/InteractiveModals";
import { VortexCanvas } from "@/components/VortexCanvas";
import { FloatingAgentNodes } from "@/components/FloatingAgentNodes";
import {
  Leaf,
  ArrowRight,
  Clock,
  Loader2,
} from "lucide-react";

export default function Home() {
  const { isAuthenticated, isLoading } = useAuth();
  const router = useRouter();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#fbf9f4]">
        <Loader2 className="h-8 w-8 animate-spin text-[#1b5e3a]" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <LoginContent />;
  }

  return <DashboardContent router={router} />;
}

function LoginContent() {
  const [isRedirecting, setIsRedirecting] = useState(false);

  const handleGoogleLogin = () => {
    setIsRedirecting(true);
    window.location.href = resolveApiUrl('/auth/login');
  };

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

            {/* Left Column */}
            <div className="lg:col-span-7 space-y-6 z-10">

              {/* Status Pill */}
              <div className="inline-flex items-center gap-2 bg-emerald-900/5 border border-emerald-800/20 text-[#163C27] font-mono text-xs px-3.5 py-1.5 rounded-full backdrop-blur-md shadow-xs">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#10B981] opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-[#10B981]" />
                </span>
                <span className="font-bold tracking-wide">✦ AGENTIC AYURVEDIC INTELLIGENCE ENGINE</span>
              </div>

              {/* Headline */}
              <h1 className="text-4xl sm:text-5xl lg:text-[58px] font-bold tracking-tight text-[#163C27] leading-[1.08] font-serif-heading">
                AI Agents That{" "}
                <span className="bg-gradient-to-r from-[#163C27] via-[#10B981] to-[#2D6A4F] bg-clip-text text-transparent">
                  Reason, Protect &amp; Audit
                </span>{" "}
                Ayurvedic Formulations.
              </h1>

              {/* Subtitle */}
              <p className="text-[#21352A]/85 text-base sm:text-lg max-w-xl font-normal leading-relaxed">
                Orchestrate autonomous multi-agent RAG pipelines cross-referencing AYUSH Rule 158B, Section 3(p) TKDL exclusions, and biodiversity access guidelines in real time.
              </p>

              {/* CTA */}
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
                      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                    </svg>
                  )}
                  <span>{isRedirecting ? "Connecting securely..." : "Sign in with Google"}</span>
                  {!isRedirecting && <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />}
                </button>
              </div>
            </div>

            {/* Right Column: Particle Vortex & Orbiting Agents */}
            <div className="lg:col-span-5 relative flex items-center justify-center min-h-[460px]">
              <VortexCanvas />
              <FloatingAgentNodes onSelectNode={() => {}} />
            </div>

          </div>

          {/* Technical Framework Strip */}
          <div className="mt-16 pt-6 border-t border-[#163C27]/10 flex flex-col items-center justify-center space-y-3">
            <span className="text-[11px] font-mono font-bold tracking-widest text-[#163C27]/60 uppercase">
              // FEDERATED COMPLIANCE &amp; REGULATORY PROTOCOLS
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

function DashboardContent({ router }: { router: any }) {
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal Control
  const [modalOpen, setModalOpen] = useState(false);
  const [activeModalTab, setActiveModalTab] = useState('audit');

  useEffect(() => {
    productApi.getAll()
      .then(setProducts)
      .catch((err) => {
        console.warn("Backend offline, using sample indexed formulations:", err);
        setProducts([
          {
            id: 1,
            name: 'Chyawanprash Special Avaleha',
            dosage_form: 'Avaleha / Paste',
            is_classical: true,
            description: 'Classical Rasayana formulation documented in Charaka Samhita. Cross-verified with TKDL-AY/28491.',
            created_at: new Date().toISOString()
          },
          {
            id: 2,
            name: 'Triphala Guggulu Vati',
            dosage_form: 'Vati / Tablet',
            is_classical: true,
            description: 'AFI Vol. 1 listed formulation for metabolic balance and inflammatory regulation.',
            created_at: new Date().toISOString()
          },
          {
            id: 3,
            name: 'Phyto-Curcumin Nano-Emulsion',
            dosage_form: 'Syrup / Extract',
            is_classical: false,
            description: 'Proprietary standardized extract blend. Rule 158B Sub-clause 2 safety audit completed.',
            created_at: new Date().toISOString()
          }
        ]);
      })
      .finally(() => setLoading(false));
  }, []);

  const openTabModal = (tab: string) => {
    setActiveModalTab(tab);
    setModalOpen(true);
  };

  const handleDeleteProduct = async (e: React.MouseEvent, id: number) => {
    e.stopPropagation();
    if (confirm("Are you sure you want to delete this product?")) {
      try {
        await productApi.delete(id);
        setProducts(products.filter(p => p.id !== id));
      } catch (error: any) {
        console.error(error);
        alert(error.message || 'Failed to delete product');
      }
    }
  };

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

      {/* 2. Floating Capsule Navigation Header Bar */}
      <header className="sticky top-5 z-50 px-4">
        <div className="max-w-6xl mx-auto px-6 py-2.5 rounded-full bg-white/70 backdrop-blur-xl border border-[#163C27]/15 shadow-[0_8px_30px_rgb(0,0,0,0.04)] flex items-center justify-between transition-all hover:bg-white/80">

          {/* Left Brand */}
          <Link href="/" className="flex items-center space-x-2.5 group">
            <div className="w-8 h-8 rounded-full bg-[#163C27] flex items-center justify-center text-white shadow-[0_0_12px_rgba(16,185,129,0.3)] group-hover:scale-105 transition-transform">
              <Leaf className="w-4 h-4 text-[#10B981]" />
            </div>
            <span className="font-mono tracking-wider text-xs uppercase font-bold text-[#163C27]">
              AyuAahar <span className="text-[#10B981]">//</span> IP-SAKTI
            </span>
          </Link>

          {/* Right User Menu */}
          <div className="flex items-center space-x-3">
            <UserMenu />
          </div>
        </div>
      </header>

      {/* Main Workspace Container: Active Indexed Formulations */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 w-full space-y-8 z-10 pt-16">

        {/* Recent Formulations Grid */}
        <div className="space-y-4">
          <div className="flex justify-between items-center px-1">
            <div>
              <h3 className="text-xl font-bold text-[#14281D] tracking-tight font-serif-heading">Indexed Formulations & RAG Dossiers</h3>
              <p className="text-xs text-[#637365]">Active Ayurvedic product records indexed for regulatory classification.</p>
            </div>
            <Link
              href="/products/new"
              className="text-xs font-bold text-[#163C27] hover:text-[#10B981] inline-flex items-center gap-1 transition"
            >
              + New Product Audit <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {loading ? (
            <div className="glass-panel rounded-3xl p-12 text-center shadow-xs">
              <div className="w-8 h-8 border-3 border-[#163C27] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
              <p className="text-xs font-semibold text-[#637365]">Loading formulation database...</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {products.map((p: any) => (
                <div key={p.id} className="block group cursor-pointer" onClick={() => router.push(`/products/${p.id}`)}>
                  <motion.div
                    whileHover={{ y: -3 }}
                    className="glass-panel rounded-3xl p-6 hover:border-[#10B981]/50 hover:shadow-md transition-all h-full flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2.5">
                        <span className="text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-[#E8EFE9] text-[#163C27] border border-[#163C27]/10 font-mono">
                          {p.is_classical ? 'Classical AFI' : 'Proprietary'}
                        </span>
                        {p.dosage_form && (
                          <span className="text-[11px] font-semibold text-[#163C27] font-mono">
                            {p.dosage_form}
                          </span>
                        )}
                      </div>

                      <h4 className="font-bold text-base text-[#14281D] mb-2 group-hover:text-[#10B981] transition line-clamp-1 font-serif-heading">
                        {p.name}
                      </h4>
                      <p className="text-xs text-[#526456] mb-4 line-clamp-2 leading-relaxed">
                        {p.description}
                      </p>
                    </div>

                    <div className="flex flex-col gap-3 border-t border-[#163C27]/08 pt-3.5 mt-2">
                      <div className="flex items-center justify-between text-xs text-[#637365]">
                        <span className="flex items-center gap-1 text-[11px] font-mono">
                          <Clock className="w-3.5 h-3.5" />
                          {new Date(p.created_at).toLocaleDateString()}
                        </span>
                        <span className="text-[#163C27] font-bold flex items-center gap-1 group-hover:translate-x-0.5 transition-transform text-xs font-mono">
                          Open Workspace &rarr;
                        </span>
                      </div>

                      <div className="flex gap-2">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            router.push(`/products/${p.id}/add-details`);
                          }}
                          className="flex-1 text-center py-2 text-[11px] font-bold text-[#163C27] bg-[#163C27]/5 hover:bg-[#163C27]/10 hover:text-[#10B981] border border-[#163C27]/10 rounded-lg transition-all"
                        >
                          {(p.shelf_life || p.batch_size || p.manufacturing_process) ? "Edit Specifications" : "+ Add More Details"}
                        </button>
                        <button
                          onClick={(e) => handleDeleteProduct(e, p.id)}
                          className="px-3 py-2 text-[11px] font-bold text-red-600 bg-red-50 hover:bg-red-100 border border-red-100 rounded-lg transition-all"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </motion.div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      {/* Deep Interactive Telemetry Modals & AI RAG Drawers */}
      <InteractiveModals
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        initialTab={activeModalTab}
      />

    </div>
  );
}

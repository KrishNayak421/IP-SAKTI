'use client';

import { useState, useEffect } from "react";
import { UserMenu } from "@/components/UserMenu";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { productApi } from "@/lib/api";
import Link from "next/link";
import { motion } from "framer-motion";
import { VortexCanvas } from "@/components/VortexCanvas";
import { FloatingAgentNodes } from "@/components/FloatingAgentNodes";
import { InteractiveModals } from "@/components/InteractiveModals";
import { 
  Sparkles, 
  Leaf, 
  Scale, 
  ShieldCheck, 
  FileText, 
  Plus, 
  ArrowRight, 
  CheckCircle2, 
  BookOpen, 
  Globe2,
  Clock,
  Zap,
  Activity,
  Cpu,
  Database,
  Layers
} from "lucide-react";

export default function Home() {
  return (
    <ProtectedRoute>
      <DashboardContent />
    </ProtectedRoute>
  );
}

function DashboardContent() {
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

          {/* Center Links with Hover Glow Indicator */}
          <nav className="hidden lg:flex items-center space-x-6 text-xs font-semibold text-[#21352A]/80 font-mono">
            {[
              { id: 'classifier', label: 'Formulation Classifier' },
              { id: 'graph', label: 'Knowledge Graph' },
              { id: 'dossier', label: 'Rule 158B Dossier' },
              { id: 'tkdl', label: 'TKDL Prior-Art' }
            ].map((link) => (
              <button
                key={link.id}
                onClick={() => openTabModal(link.id)}
                className="relative py-1 transition-colors hover:text-[#10B981] group cursor-pointer"
              >
                <span>{link.label}</span>
                <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-[#10B981] opacity-0 group-hover:opacity-100 transition-opacity shadow-[0_0_8px_#10B981]" />
              </button>
            ))}
          </nav>

          {/* Right CTA & User Menu */}
          <div className="flex items-center space-x-3">
            <button
              onClick={() => openTabModal('audit')}
              className="bg-[#163C27] text-white px-5 py-2 rounded-full font-medium text-xs sm:text-sm hover:shadow-[0_0_20px_rgba(16,185,129,0.4)] hover:bg-[#10B981] hover:text-[#163C27] transition-all flex items-center gap-2 cursor-pointer active:scale-95"
            >
              <Sparkles className="w-3.5 h-3.5" /> Launch Audit
            </button>
            <UserMenu />
          </div>
        </div>
      </header>

      {/* 3. Hero Section (AgentFlow Grid: 55/45 Desktop Split) */}
      <section className="relative w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-12 overflow-hidden">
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

            {/* CTA Group */}
            <div className="pt-2 flex flex-wrap items-center gap-4">
              <button
                onClick={() => openTabModal('audit')}
                className="bg-[#163C27] text-white px-8 py-4 rounded-full font-semibold shadow-[0_10px_25px_-5px_rgba(22,60,39,0.3)] hover:scale-105 hover:bg-[#10B981] hover:text-[#163C27] active:scale-95 transition-all flex items-center gap-3 cursor-pointer group"
              >
                <span>Launch Autonomous Audit</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </button>

              <button
                onClick={() => openTabModal('graph')}
                className="bg-white/60 border border-[#163C27]/20 text-[#163C27] px-6 py-4 rounded-full font-medium hover:bg-white hover:border-[#10B981] transition-all flex items-center gap-2 cursor-pointer shadow-xs"
              >
                <Layers className="w-4 h-4 text-[#10B981]" />
                <span>Explore Knowledge Graph</span>
              </button>
            </div>
          </div>

          {/* Right Column (45% width -> 5 cols in 12-grid layout): Particle Vortex & Orbiting Agents */}
          <div className="lg:col-span-5 relative flex items-center justify-center min-h-[460px]">
            
            {/* HTML5 Bio-Luminescent Vortex Canvas */}
            <VortexCanvas />

            {/* Orbiting Floating Agent Modules */}
            <FloatingAgentNodes onSelectNode={(nodeId) => openTabModal(nodeId)} />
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

      {/* Main Workspace Container: Active Indexed Formulations */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 w-full space-y-8 z-10">
        
        {/* 3 Impact Pillars */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="glass-panel rounded-3xl p-6 shadow-xs space-y-2.5 hover:border-[#10B981]/40 transition">
            <div className="flex items-center space-x-3 text-[#163C27] font-bold text-sm font-serif-heading">
              <div className="w-8 h-8 rounded-xl bg-[#E8EFE9] flex items-center justify-center text-[#163C27]">
                <FileText className="w-4 h-4 text-[#10B981]" />
              </div>
              <span>Automated Rule-158B Audits</span>
            </div>
            <p className="text-xs text-[#526456] leading-relaxed">
              Accelerates AYUSH licensing workflows by auto-classifying classical vs proprietary formulations and generating ready dossiers.
            </p>
          </div>

          <div className="glass-panel rounded-3xl p-6 shadow-xs space-y-2.5 hover:border-[#10B981]/40 transition">
            <div className="flex items-center space-x-3 text-[#163C27] font-bold text-sm font-serif-heading">
              <div className="w-8 h-8 rounded-xl bg-[#E8EFE9] flex items-center justify-center text-[#163C27]">
                <ShieldCheck className="w-4 h-4 text-[#10B981]" />
              </div>
              <span>Sovereign IP Defense</span>
            </div>
            <p className="text-xs text-[#526456] leading-relaxed">
              Pre-screens patent filings against the TKDL corpus to enforce Section 3(p) exclusions and protect traditional heritage.
            </p>
          </div>

          <div className="glass-panel rounded-3xl p-6 shadow-xs space-y-2.5 hover:border-[#10B981]/40 transition">
            <div className="flex items-center space-x-3 text-[#163C27] font-bold text-sm font-serif-heading">
              <div className="w-8 h-8 rounded-xl bg-[#E8EFE9] flex items-center justify-center text-[#163C27]">
                <Leaf className="w-4 h-4 text-[#10B981]" />
              </div>
              <span>Sourcing & ABS Compliance</span>
            </div>
            <p className="text-xs text-[#526456] leading-relaxed">
              Streamlines Access-and-Benefit-Sharing (ABS) checks with Biodiversity Authorities to protect rare botanical resources.
            </p>
          </div>
        </div>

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
                <Link key={p.id} href={`/products/${p.id}`} className="block group">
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
                    
                    <div className="flex items-center justify-between text-xs border-t border-[#163C27]/08 pt-3.5 mt-2 text-[#637365]">
                      <span className="flex items-center gap-1 text-[11px] font-mono">
                        <Clock className="w-3.5 h-3.5" />
                        {new Date(p.created_at).toLocaleDateString()}
                      </span>
                      <span className="text-[#163C27] font-bold flex items-center gap-1 group-hover:translate-x-0.5 transition-transform text-xs font-mono">
                        Open Workspace &rarr;
                      </span>
                    </div>
                  </motion.div>
                </Link>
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

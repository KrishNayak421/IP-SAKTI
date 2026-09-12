'use client';

import { useState, useEffect } from "react";
import { UserMenu } from "@/components/UserMenu";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { productApi } from "@/lib/api";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";

import { InteractiveModals } from "@/components/InteractiveModals";
import {
  Sparkles,
  Leaf,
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
  Database
} from "lucide-react";

export default function Home() {
  const router = useRouter();

  return (
    <ProtectedRoute>
      <DashboardContent router={router} />
    </ProtectedRoute>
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

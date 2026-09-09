'use client';

import { useState, useEffect } from "react";
import { UserMenu } from "@/components/UserMenu";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { productApi } from "@/lib/api";
import Link from "next/link";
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
  Clock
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

  useEffect(() => {
    productApi.getAll()
      .then(setProducts)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen bg-[#f4eee1] flex flex-col text-[#18261b]">
      {/* Top Ayurvedic Navigation Bar */}
      <header className="bg-[#ece4d2] border-b border-[#dacdb7] sticky top-0 z-40 shadow-2xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-18 items-center">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#12442d] to-[#1b5e3a] flex items-center justify-center text-white shadow-xs">
                <Scale className="w-5 h-5 text-[#f6d89b]" />
              </div>
              <div>
                <div className="flex items-center space-x-2">
                  <h1 className="text-xl font-black text-[#12442d] tracking-tight font-serif-heading">IP-SAKTI Sahayak</h1>
                  <span className="hidden sm:inline-block text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-[#e6f2eb] text-[#1b5e3a] border border-[#c4e0ce]">
                    Ayurveda IP Guardian
                  </span>
                </div>
                <p className="text-[11px] text-[#637365] hidden sm:block">
                  Regulatory Classification & Agentic Guardrails
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-4">
              <Link
                href="/products/new"
                className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 bg-[#1b5e3a] hover:bg-[#12442d] text-white rounded-xl text-xs font-bold transition shadow-xs cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Analyze Product
              </Link>
              <UserMenu />
            </div>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full space-y-8">
        {/* Mission / Architectural Banner (Styled like PPT Header) */}
        <div className="rounded-2xl border border-[#dacdb7] bg-gradient-to-r from-[#12442d] via-[#1b5e3a] to-[#246944] p-6 sm:p-8 text-white relative overflow-hidden shadow-sm">
          <div className="relative z-10 max-w-3xl space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-xs text-xs font-semibold text-[#f5ebd7] border border-white/20">
              <Sparkles className="w-3.5 h-3.5 text-[#f6d89b]" />
              <span>xAI Agentic RAG Regulatory Engine</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white leading-tight font-serif-heading">
              Intellectual Property Guardrails & Regulatory Formulation Classification
            </h2>
            <p className="text-xs sm:text-sm text-[#d1e8dc] leading-relaxed">
              Automated Rule 158B licensing audits, Section 3(p) TKDL sovereign exclusions pre-screening, and National Biodiversity Authority (NBA) Access & Benefit-Sharing compliance.
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-3">
              <Link
                href="/products/new"
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#f5ebd7] hover:bg-[#ffffff] text-[#12442d] rounded-xl text-xs font-extrabold transition shadow-xs"
              >
                <Plus className="w-4 h-4" /> Start New Formulation Audit
              </Link>
            </div>
          </div>
        </div>

        {/* 3 Impact Pillars (Inspired by PPT target benefits) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-[#fcfaf6] rounded-2xl border border-[#dacdb7] p-5 shadow-2xs">
            <div className="flex items-center space-x-2.5 text-[#12442d] font-bold text-sm mb-2 font-serif-heading">
              <div className="w-7 h-7 rounded-lg bg-[#eaf3ee] flex items-center justify-center text-[#1b5e3a]">
                <FileText className="w-4 h-4" />
              </div>
              <span>Automated Rule-158B Audits</span>
            </div>
            <p className="text-xs text-[#556658] leading-relaxed">
              Accelerates AYUSH licensing workflows by auto-classifying classical vs proprietary formulations and generating ready dossiers.
            </p>
          </div>

          <div className="bg-[#fcfaf6] rounded-2xl border border-[#dacdb7] p-5 shadow-2xs">
            <div className="flex items-center space-x-2.5 text-[#12442d] font-bold text-sm mb-2 font-serif-heading">
              <div className="w-7 h-7 rounded-lg bg-[#eaf3ee] flex items-center justify-center text-[#1b5e3a]">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <span>Sovereign IP Defense</span>
            </div>
            <p className="text-xs text-[#556658] leading-relaxed">
              Pre-screens patent filings against the TKDL corpus to enforce Section 3(p) exclusions and protect traditional heritage.
            </p>
          </div>

          <div className="bg-[#fcfaf6] rounded-2xl border border-[#dacdb7] p-5 shadow-2xs">
            <div className="flex items-center space-x-2.5 text-[#12442d] font-bold text-sm mb-2 font-serif-heading">
              <div className="w-7 h-7 rounded-lg bg-[#eaf3ee] flex items-center justify-center text-[#1b5e3a]">
                <Leaf className="w-4 h-4" />
              </div>
              <span>Sourcing & ABS Compliance</span>
            </div>
            <p className="text-xs text-[#556658] leading-relaxed">
              Streamlines Access-and-Benefit-Sharing (ABS) checks with Biodiversity Authorities to protect rare botanical resources.
            </p>
          </div>
        </div>

        {/* Recent Products Section */}
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="text-lg font-bold text-[#1a291e] tracking-tight">Recent Formulations</h3>
              <p className="text-xs text-[#637365]">Products analyzed for regulatory classification and IP protection.</p>
            </div>
            <Link 
              href="/products/new" 
              className="text-xs font-bold text-[#1b5e3a] hover:text-[#12442d] inline-flex items-center gap-1"
            >
              + New Product <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          
          {loading ? (
            <div className="bg-[#ffffff] rounded-2xl border border-[#ded5c5] p-12 text-center shadow-xs">
              <div className="w-8 h-8 border-3 border-[#1b5e3a] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
              <p className="text-sm font-semibold text-[#667768]">Loading indexed formulations...</p>
            </div>
          ) : products.length === 0 ? (
            <div className="bg-[#ffffff] rounded-2xl border border-[#ded5c5] p-12 text-center shadow-xs max-w-md mx-auto space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-[#eaf3ed] text-[#1b5e3a] mx-auto flex items-center justify-center">
                <Leaf className="w-7 h-7" />
              </div>
              <div>
                <h4 className="font-bold text-base text-[#1a291e]">No Formulations Analyzed Yet</h4>
                <p className="text-xs text-[#667768] mt-1 leading-relaxed">
                  Start your first Ayurvedic formulation analysis to evaluate patent eligibility and Rule 158B status.
                </p>
              </div>
              <Link 
                href="/products/new" 
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#1b5e3a] hover:bg-[#144e34] text-white rounded-xl font-bold text-xs transition shadow-xs"
              >
                <Plus className="w-4 h-4" /> Start First Analysis
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {products.map((p: any) => (
                <Link key={p.id} href={`/products/${p.id}`} className="block group">
                  <div className="bg-[#ffffff] rounded-2xl border border-[#ded5c5] p-6 hover:border-[#1b5e3a] hover:shadow-md transition-all h-full flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#f4eee2] text-[#6d5b3d] border border-[#e4d7c3]">
                          {p.is_classical ? 'Classical AFI' : 'Proprietary'}
                        </span>
                        {p.dosage_form && (
                          <span className="text-[11px] font-semibold text-[#1b5e3a]">
                            {p.dosage_form}
                          </span>
                        )}
                      </div>

                      <h4 className="font-bold text-base text-[#1a291e] mb-2 group-hover:text-[#1b5e3a] transition line-clamp-1">
                        {p.name}
                      </h4>
                      <p className="text-xs text-[#556658] mb-4 line-clamp-2 leading-relaxed">
                        {p.description}
                      </p>
                    </div>
                    
                    <div className="flex items-center justify-between text-xs border-t border-[#eee7da] pt-3 mt-2 text-[#728374]">
                      <span className="flex items-center gap-1 text-[11px]">
                        <Clock className="w-3.5 h-3.5" />
                        {new Date(p.created_at).toLocaleDateString()}
                      </span>
                      <span className="text-[#1b5e3a] font-bold flex items-center gap-1 group-hover:translate-x-0.5 transition-transform text-xs">
                        View Dossier & Chat &rarr;
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

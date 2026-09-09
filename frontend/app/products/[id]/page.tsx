'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { productApi } from '@/lib/api';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  CheckCircle2, 
  AlertTriangle, 
  Info, 
  Clock, 
  Activity, 
  ArrowLeft,
  Sparkles,
  ShieldCheck,
  Scale,
  BookOpen,
  FileCheck,
  FileText,
  Tag,
  FlaskConical,
  ChevronDown,
  ChevronUp,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  Plus,
  Search,
  Leaf,
  LogOut,
  ChevronRight,
  ExternalLink,
  Map
} from 'lucide-react';
import Link from 'next/link';
import { RegulatoryIntelligence } from '@/components/RegulatoryIntelligence';
import { ComplianceRoadmap } from '@/components/ComplianceRoadmap';
import { useAuth } from '@/context/AuthContext';

export default function ProductAnalysisPage() {
  const params = useParams();
  const router = useRouter();
  const { user, logout } = useAuth();

  const [product, setProduct] = useState<any>(null);
  const [allProducts, setAllProducts] = useState<any[]>([]);
  const [analyses, setAnalyses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState('');
  
  // UI State for ChatGPT 3-Pane Layout
  const [showLeftSidebar, setShowLeftSidebar] = useState(true);
  const [showRightDossier, setShowRightDossier] = useState(true);
  const [searchFilter, setSearchFilter] = useState('');
  const [showRawData, setShowRawData] = useState(false);

  const productId = Number(params.id);

  useEffect(() => {
    loadData();
    loadAllProducts();
  }, [productId]);

  const loadData = async () => {
    try {
      setLoading(true);
      const prodData = await productApi.get(productId);
      setProduct(prodData);
      
      const analysesData = await productApi.getAnalyses(productId);
      setAnalyses(analysesData);
    } catch (err: any) {
      setError(err.message || 'Failed to load product');
    } finally {
      setLoading(false);
    }
  };

  const loadAllProducts = async () => {
    try {
      const prods = await productApi.getAll();
      setAllProducts(prods || []);
    } catch (err) {
      console.error('Failed to load products list:', err);
    }
  };

  const handleAnalyze = async () => {
    setAnalyzing(true);
    try {
      const newAnalysis = await productApi.analyze(productId);
      setAnalyses([newAnalysis, ...analyses]);
    } catch (err: any) {
      alert(`Analysis failed: ${err.message}`);
    } finally {
      setAnalyzing(false);
    }
  };

  const filteredProducts = allProducts.filter((p) => 
    p.name.toLowerCase().includes(searchFilter.toLowerCase()) ||
    (p.dosage_form && p.dosage_form.toLowerCase().includes(searchFilter.toLowerCase()))
  );

  if (loading) {
    return (
      <ProtectedRoute>
        <div className="h-screen w-screen bg-[#fbf9f4] flex flex-col items-center justify-center space-y-3">
          <div className="w-8 h-8 border-3 border-[#1b5e3a] border-t-transparent rounded-full animate-spin" />
          <p className="text-sm font-semibold text-[#57695a]">Loading workspace...</p>
        </div>
      </ProtectedRoute>
    );
  }

  if (error || !product) {
    return (
      <ProtectedRoute>
        <div className="h-screen w-screen bg-[#fbf9f4] flex items-center justify-center p-4">
          <div className="rounded-2xl bg-white border border-[#ded5c5] p-8 max-w-md text-center shadow-xs">
            <AlertTriangle className="w-10 h-10 text-[#a82929] mx-auto mb-3" />
            <h2 className="text-lg font-bold text-[#1c291e] mb-2">Formulation Not Found</h2>
            <p className="text-sm text-[#667769] mb-6">{error || 'Could not find the requested product.'}</p>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#1b5e3a] hover:bg-[#144e34] text-white rounded-xl text-sm font-bold transition"
            >
              <ArrowLeft className="w-4 h-4" /> Back to Dashboard
            </Link>
          </div>
        </div>
      </ProtectedRoute>
    );
  }

  const latestAnalysis = analyses.length > 0 ? analyses[0] : null;

  return (
    <ProtectedRoute>
      {/* Edge-to-Edge Full-Screen 3-Pane Workspace (Zero empty margins) */}
      <div className="h-screen w-screen overflow-hidden flex bg-[#f4eee1] text-[#18261b]">
        
        {/* PANE 1: LEFT SIDEBAR - Formulations / Products History */}
        <AnimatePresence initial={false}>
          {showLeftSidebar && (
            <motion.aside
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: 280, opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="h-screen w-70 bg-[#ece4d2] border-r border-[#dacdb7] flex flex-col shrink-0 overflow-hidden z-20"
            >
              {/* Sidebar Header */}
              <div className="p-4 border-b border-[#dacdb7] flex items-center justify-between">
                <Link href="/" className="flex items-center space-x-2.5 group">
                  <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#12442d] to-[#1b5e3a] flex items-center justify-center text-white shadow-xs">
                    <Scale className="w-4 h-4 text-[#f6d89b]" />
                  </div>
                  <div>
                    <h1 className="text-sm font-black text-[#12442d] tracking-tight group-hover:text-[#1b5e3a] transition font-serif-heading">
                      IP-SAKTI
                    </h1>
                    <span className="text-[10px] font-bold text-[#627364] uppercase tracking-wider block">
                      Ayurveda IP Assistant
                    </span>
                  </div>
                </Link>

                <button
                  onClick={() => setShowLeftSidebar(false)}
                  className="p-1.5 rounded-lg text-[#667768] hover:text-[#144e34] hover:bg-[#eee7da] transition cursor-pointer"
                  title="Collapse Sidebar"
                >
                  <PanelLeftClose className="w-4 h-4" />
                </button>
              </div>

              {/* Action: + New Formulation */}
              <div className="p-3">
                <Link
                  href="/products/new"
                  className="flex items-center justify-center gap-2 w-full py-2.5 px-3 rounded-xl bg-[#1b5e3a] hover:bg-[#144e34] text-white text-xs font-bold transition shadow-xs cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>New Product Audit</span>
                </Link>
              </div>

              {/* Search Products */}
              <div className="px-3 pb-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-[#88988a] absolute left-3 top-2.5" />
                  <input
                    type="text"
                    placeholder="Search products..."
                    value={searchFilter}
                    onChange={(e) => setSearchFilter(e.target.value)}
                    className="w-full pl-8 pr-3 py-1.5 text-xs bg-[#ffffff] border border-[#ded5c5] rounded-xl text-[#1a291e] placeholder-[#8a9b8c] outline-none focus:border-[#1b5e3a] transition"
                  />
                </div>
              </div>

              {/* Scrollable Products List */}
              <div className="flex-1 overflow-y-auto px-3 py-1 space-y-1 overscroll-contain">
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#758677] px-2 py-1">
                  Your Products ({filteredProducts.length})
                </div>

                {filteredProducts.map((p) => {
                  const isActive = p.id === productId;
                  return (
                    <Link
                      key={p.id}
                      href={`/products/${p.id}`}
                      className={`flex items-center justify-between p-2.5 rounded-xl text-xs transition group cursor-pointer ${
                        isActive
                          ? 'bg-[#e7f3ec] text-[#144e34] font-bold border border-[#c4e0ce] shadow-2xs'
                          : 'text-[#354638] hover:bg-[#f2ece0] hover:text-[#144e34]'
                      }`}
                    >
                      <div className="flex items-center space-x-2 truncate">
                        <div className={`w-2 h-2 rounded-full shrink-0 ${
                          isActive ? 'bg-[#1b5e3a]' : 'bg-[#b8c8ba]'
                        }`} />
                        <span className="truncate">{p.name}</span>
                      </div>
                      
                      {p.dosage_form && (
                        <span className="text-[10px] font-semibold text-[#667768] shrink-0 ml-1">
                          {p.dosage_form.split(' ')[0]}
                        </span>
                      )}
                    </Link>
                  );
                })}

                {filteredProducts.length === 0 && (
                  <div className="p-4 text-center text-xs text-[#758677] italic">
                    No products found.
                  </div>
                )}
              </div>

              {/* Sidebar Footer User Info */}
              <div className="p-3 border-t border-[#ded5c5] bg-[#f5efe4] flex items-center justify-between">
                <div className="flex items-center space-x-2 truncate">
                  {user?.picture ? (
                    <img src={user.picture} alt="" className="w-7 h-7 rounded-full border border-[#c4b59f]" />
                  ) : (
                    <div className="w-7 h-7 rounded-full bg-[#1b5e3a] text-white flex items-center justify-center text-xs font-bold">
                      {user?.name?.[0] || 'U'}
                    </div>
                  )}
                  <span className="text-xs font-semibold text-[#1c291e] truncate max-w-[140px]">
                    {user?.name || user?.email || 'Ayurveda User'}
                  </span>
                </div>

                <button
                  onClick={() => logout()}
                  title="Sign out"
                  className="p-1.5 rounded-lg text-[#822121] hover:bg-[#fdeded] transition cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            </motion.aside>
          )}
        </AnimatePresence>

        {/* PANE 2: CENTER - Conversational ChatGPT / Gemini Assistant */}
        <div className="flex-1 h-screen flex flex-col min-w-0 bg-[#fbf7ef] border-r border-[#dacdb7] overflow-hidden">
          
          {/* Top Control Bar */}
          <div className="h-14 px-4 border-b border-[#dacdb7] bg-[#f7f2e4] flex items-center justify-between shrink-0">
            <div className="flex items-center space-x-2">
              {!showLeftSidebar && (
                <button
                  onClick={() => setShowLeftSidebar(true)}
                  className="p-2 rounded-lg text-[#667768] hover:text-[#12442d] hover:bg-[#ece4d2] transition cursor-pointer"
                  title="Open Products Sidebar"
                >
                  <PanelLeftOpen className="w-4 h-4" />
                </button>
              )}

              <div className="flex items-center space-x-2 truncate">
                <span className="font-extrabold text-sm text-[#12442d] truncate max-w-xs sm:max-w-md font-serif-heading">
                  {product.name}
                </span>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#eee6d6] text-[#6d5b3d] border border-[#dacdb7] shrink-0">
                  {product.is_classical ? 'Classical AFI' : 'Proprietary'}
                </span>
              </div>
            </div>

            <div className="flex items-center space-x-2">
              {!showRightDossier && (
                <button
                  onClick={() => setShowRightDossier(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#fcfaf6] hover:bg-[#ede5d4] border border-[#dacdb7] text-xs font-bold text-[#1b5e3a] transition cursor-pointer"
                  title="View Product Dossier"
                >
                  <FileCheck className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Product Info</span>
                </button>
              )}
              {latestAnalysis && !analyzing && (
                <>
                  <Link
                    href={`/products/${productId}/roadmap`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#fcfaf6] hover:bg-[#ede5d4] border border-[#dacdb7] text-xs font-bold text-[#1b5e3a] transition cursor-pointer shadow-2xs"
                  >
                    <Map className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Regulatory Roadmap</span>
                  </Link>
                  <Link
                    href={`/products/${productId}/risk-scan`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1b5e3a] hover:bg-[#144e34] text-white text-xs font-bold transition cursor-pointer shadow-2xs"
                  >
                    <AlertTriangle className="w-3.5 h-3.5 text-[#f6d89b]" />
                    <span className="hidden sm:inline">Scan Compliance Risks</span>
                  </Link>
                  <Link
                    href={`/products/${productId}/ip-strategy`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#12442d] hover:bg-[#0c301f] text-white text-xs font-bold transition cursor-pointer shadow-2xs"
                  >
                    <ShieldCheck className="w-3.5 h-3.5 text-[#f6d89b]" />
                    <span className="hidden sm:inline">Build IP Strategy</span>
                  </Link>
                </>
              )}
            </div>
          </div>

          {/* Full-Height Chat Component in Center */}
          <div className="flex-1 overflow-hidden min-h-0 flex flex-col">
            <RegulatoryIntelligence 
              productId={productId} 
              productName={product.name}
              classification={latestAnalysis?.classification}
              className="h-full border-0 rounded-none shadow-none"
            />
          </div>
        </div>

        {/* PANE 3: RIGHT SIDEBAR - Brief Product Info & Regulatory Dossier */}
        <AnimatePresence initial={false}>
          {showRightDossier && (
            <motion.aside
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: 380, opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="h-screen w-96 bg-[#ece4d2] flex flex-col shrink-0 overflow-hidden z-20"
            >
              {/* Right Pane Header */}
              <div className="p-4 border-b border-[#dacdb7] flex items-center justify-between bg-[#f7f2e4] shrink-0">
                <div className="flex items-center space-x-2">
                  <FileText className="w-4 h-4 text-[#1b5e3a]" />
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#12442d] font-serif-heading">
                    Product Dossier & Classification
                  </h3>
                </div>

                <button
                  onClick={() => setShowRightDossier(false)}
                  className="p-1.5 rounded-lg text-[#667768] hover:text-[#12442d] hover:bg-[#ded2bf] transition cursor-pointer"
                  title="Collapse Product Info"
                >
                  <PanelRightClose className="w-4 h-4" />
                </button>
              </div>

              {/* Scrollable Dossier Content */}
              <div className="flex-1 overflow-y-auto p-5 space-y-5 overscroll-contain">
                
                {/* Formulation Profile */}
                <div className="bg-[#fcfaf6] rounded-xl border border-[#dacdb7] p-4 space-y-3 shadow-2xs">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#697a6c] block mb-0.5">
                      Commercial Title
                    </span>
                    <h4 className="text-base font-black text-[#12442d] leading-tight font-serif-heading">
                      {product.name}
                    </h4>
                  </div>

                  <p className="text-xs text-[#4a5c4d] leading-relaxed">
                    {product.description}
                  </p>

                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {product.dosage_form && (
                      <span className="px-2 py-0.5 bg-[#faf7f0] border border-[#d8ccba] text-[#1c291e] text-[11px] rounded-md font-semibold">
                        Form: {product.dosage_form}
                      </span>
                    )}
                    {product.intended_use && (
                      <span className="px-2 py-0.5 bg-[#faf7f0] border border-[#d8ccba] text-[#1c291e] text-[11px] rounded-md font-semibold">
                        Use: {product.intended_use}
                      </span>
                    )}
                    {product.classical_source && (
                      <span className="px-2 py-0.5 bg-[#eef6f1] border border-[#c5e1d0] text-[#136639] text-[11px] rounded-md font-semibold">
                        Source: {product.classical_source}
                      </span>
                    )}
                  </div>
                </div>

                {/* Classification Hero Card */}
                {latestAnalysis ? (
                  <div className="rounded-xl border border-[#dacdb7] bg-[#fcfaf6] overflow-hidden shadow-2xs">
                    <div className="bg-gradient-to-r from-[#12442d] to-[#1b5e3a] p-4 text-white">
                      <span className="text-[10px] font-bold text-[#f5ebd7] uppercase tracking-wider block mb-1">
                        Classification Result
                      </span>
                      <div className="text-sm font-black flex items-center text-white font-serif-heading">
                        {latestAnalysis.classification === "INSUFFICIENT_INFORMATION" ? (
                          <AlertTriangle className="w-4 h-4 text-[#f8c471] mr-1.5 shrink-0" />
                        ) : (
                          <div className="w-2 h-2 rounded-full bg-[#f6d89b] mr-1.5 shrink-0" />
                        )}
                        <span>{latestAnalysis.classification.replace(/_/g, ' ')}</span>
                      </div>

                      <div className="mt-3 flex items-center gap-2">
                        <div className="bg-white/10 px-2.5 py-1 rounded-lg border border-white/20">
                          <span className="text-[9px] text-[#cfe6d8] block">Confidence</span>
                          <span className="text-xs font-bold text-white">{latestAnalysis.confidence}%</span>
                        </div>
                        {latestAnalysis.confidence_level && (
                          <div className="bg-white/10 px-2.5 py-1 rounded-lg border border-white/20">
                            <span className="text-[9px] text-[#cfe6d8] block">Assurance</span>
                            <span className={`text-xs font-bold ${
                              latestAnalysis.confidence_level === 'HIGH' ? 'text-[#87f1a8]' :
                              latestAnalysis.confidence_level === 'MEDIUM' ? 'text-[#ffdd88]' : 'text-[#ff9b9b]'
                            }`}>
                              {latestAnalysis.confidence_level}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Signals List */}
                    <div className="p-4 space-y-3">
                      <span className="text-xs font-bold text-[#12442d] block border-b border-[#ebdcc8] pb-1 font-serif-heading">
                        Rule 158B Legal Signals
                      </span>
                      
                      <div className="space-y-2">
                        {(() => {
                          const parsedReasoning = typeof latestAnalysis.reasoning === 'string' 
                            ? JSON.parse(latestAnalysis.reasoning || '{}') 
                            : (latestAnalysis.reasoning || {});
                          
                          if (!parsedReasoning?.signals || parsedReasoning.signals.length === 0) {
                            return <p className="text-[11px] text-[#738476] italic">No signals generated.</p>;
                          }

                          return parsedReasoning.signals.map((signal: any, idx: number) => (
                            <div key={idx} className="flex items-start bg-[#f6efe1] p-2.5 rounded-lg border border-[#dacdb7] text-xs">
                              {signal.value ? (
                                <CheckCircle2 className="w-3.5 h-3.5 text-[#1b5e3a] mr-2 shrink-0 mt-0.5" />
                              ) : (
                                <Clock className="w-3.5 h-3.5 text-[#92a294] mr-2 shrink-0 mt-0.5" />
                              )}
                              <div className="space-y-0.5">
                                <span className="font-bold text-[11px] text-[#1a291e] block">{signal.factor}</span>
                                {signal.explanation && (
                                  <p className="text-[11px] text-[#4b5c4f] leading-snug">{signal.explanation}</p>
                                )}
                                <span className="inline-block text-[10px] font-semibold text-[#144e34] bg-[#e7f3ec] px-1.5 py-0.2 rounded">
                                  {signal.impact.replace(/_/g, ' ')}
                                </span>
                              </div>
                            </div>
                          ));
                        })()}
                      </div>
                    </div>

                    {/* Risk Flags */}
                    {(() => {
                      const parsedRiskFlags = typeof latestAnalysis.risk_flags === 'string'
                        ? JSON.parse(latestAnalysis.risk_flags || '{}')
                        : (latestAnalysis.risk_flags || {});
                        
                      const flagKeys = Object.keys(parsedRiskFlags);
                      
                      if (flagKeys.length > 0) {
                        return (
                          <div className="p-4 pt-0 space-y-2">
                            <span className="text-xs font-bold text-[#a82929] block border-b border-[#f7dcdc] pb-1">
                              Risk Flags
                            </span>
                            {flagKeys.map((key) => (
                              <div key={key} className="bg-[#fdf4f4] border border-[#f5c6c6] rounded-lg p-2.5 text-xs">
                                <span className="font-bold text-[#822121] text-[11px] block">{key.replace(/_/g, ' ')}</span>
                                <span className="text-[11px] text-[#913232] leading-snug">{parsedRiskFlags[key]}</span>
                              </div>
                            ))}
                          </div>
                        );
                      }
                      return null;
                    })()}
                  </div>
                ) : (
                  <div className="bg-[#ffffff] rounded-xl border border-[#ded5c5] p-5 text-center shadow-2xs space-y-3">
                    <Sparkles className="w-8 h-8 text-[#1b5e3a] mx-auto" />
                    <h4 className="text-sm font-bold text-[#1c291e]">Formulation Awaiting Audit</h4>
                    <p className="text-xs text-[#667768]">Execute autonomous classification across Rule 158B and TKDL databases.</p>
                    <button
                      onClick={handleAnalyze}
                      disabled={analyzing}
                      className="w-full py-2.5 px-4 bg-[#1b5e3a] hover:bg-[#144e34] text-white rounded-xl text-xs font-bold transition cursor-pointer"
                    >
                      {analyzing ? 'Analyzing...' : 'Run Classification Audit'}
                    </button>
                  </div>
                )}

                {/* Extracted Parameters (Collapsible) */}
                {latestAnalysis && (
                  <div className="bg-[#ffffff] rounded-xl border border-[#ded5c5] overflow-hidden text-xs shadow-2xs">
                    <button
                      onClick={() => setShowRawData(!showRawData)}
                      className="w-full p-3 flex items-center justify-between text-left font-bold text-xs text-[#1a291e] hover:bg-[#f6efe4] transition cursor-pointer"
                    >
                      <span className="flex items-center gap-1.5">
                        <FileCheck className="w-3.5 h-3.5 text-[#1b5e3a]" /> Extracted Parameters
                      </span>
                      {showRawData ? <ChevronUp className="w-3.5 h-3.5 text-[#667768]" /> : <ChevronDown className="w-3.5 h-3.5 text-[#667768]" />}
                    </button>

                    {showRawData && (
                      <div className="p-3 border-t border-[#ded5c5] bg-[#faf8f3]">
                        <pre className="text-[10px] text-[#2b3c2f] font-mono whitespace-pre-wrap max-h-48 overflow-y-auto bg-white p-2 rounded border border-[#e8dfd0]">
                          {(() => {
                            const parsedData = typeof latestAnalysis.extracted_data === 'string'
                              ? JSON.parse(latestAnalysis.extracted_data || '{}')
                              : (latestAnalysis.extracted_data || {});
                            return JSON.stringify(parsedData, null, 2);
                          })()}
                        </pre>
                      </div>
                    )}
                  </div>
                )}

                {/* 4 Guardrails Summary */}
                <div className="space-y-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#144e34] block">
                    Institutional Guardrails
                  </span>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="bg-[#ffffff] p-2.5 rounded-xl border border-[#ded5c5]">
                      <span className="font-bold text-[11px] text-[#144e34] block">AYUSH 158B</span>
                      <span className="text-[10px] text-[#637365]">Dossier checks</span>
                    </div>
                    <div className="bg-[#ffffff] p-2.5 rounded-xl border border-[#ded5c5]">
                      <span className="font-bold text-[11px] text-[#144e34] block">Patent 3(p)</span>
                      <span className="text-[10px] text-[#637365]">Prior-art pre-audit</span>
                    </div>
                    <div className="bg-[#ffffff] p-2.5 rounded-xl border border-[#ded5c5]">
                      <span className="font-bold text-[11px] text-[#144e34] block">TKDL Samhita</span>
                      <span className="text-[10px] text-[#637365]">Exclusions verify</span>
                    </div>
                    <div className="bg-[#ffffff] p-2.5 rounded-xl border border-[#ded5c5]">
                      <span className="font-bold text-[11px] text-[#144e34] block">NBA ABS</span>
                      <span className="text-[10px] text-[#637365]">Bio-resource audit</span>
                    </div>
                  </div>
                </div>

                {/* Legal Note */}
                <div className="bg-[#fefaf0] border border-[#f2deb1] rounded-xl p-3 text-[10px] text-[#7e5c1d] flex items-start space-x-2">
                  <Info className="w-3.5 h-3.5 text-[#c98a2c] shrink-0 mt-0.5" />
                  <p className="leading-snug">
                    Informational regulatory audit under AYUSH & Indian Patent statutes. Does not substitute for formal legal clearance.
                  </p>
                </div>

              </div>
            </motion.aside>
          )}
        </AnimatePresence>

      </div>
    </ProtectedRoute>
  );
}

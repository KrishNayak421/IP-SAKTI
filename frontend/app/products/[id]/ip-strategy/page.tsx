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
  ArrowLeft,
  Sparkles,
  ShieldCheck,
  Scale,
  FileCheck,
  FileText,
  ChevronDown,
  ChevronUp,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  Plus,
  Search,
  LogOut,
  Map
} from 'lucide-react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { IPStrategyClient } from '@/components/IPStrategyClient';

export default function IPStrategyPage() {
  const params = useParams();
  const router = useRouter();
  const { user, logout } = useAuth();

  const [product, setProduct] = useState<any>(null);
  const [allProducts, setAllProducts] = useState<any[]>([]);
  const [analyses, setAnalyses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState('');
  
  // UI State for 3-Pane Layout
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
      <div className="h-screen w-screen overflow-hidden flex bg-[#f4eee1] text-[#18261b]">
        
        {/* PANE 1: LEFT SIDEBAR */}
        <AnimatePresence initial={false}>
          {showLeftSidebar && (
            <motion.aside
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: 280, opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="h-screen w-70 bg-[#ece4d2] border-r border-[#dacdb7] flex flex-col shrink-0 overflow-hidden z-20"
            >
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

              <div className="p-3">
                <Link
                  href="/products/new"
                  className="flex items-center justify-center gap-2 w-full py-2.5 px-3 rounded-xl bg-[#1b5e3a] hover:bg-[#144e34] text-white text-xs font-bold transition shadow-xs cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>New Product Audit</span>
                </Link>
              </div>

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
              </div>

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

        {/* PANE 2: CENTER - IP Strategy */}
        <div className="flex-1 h-screen flex flex-col min-w-0 bg-[#fbf7ef] border-r border-[#dacdb7] overflow-hidden">
          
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
              <Link
                  href={`/products/${productId}`}
                  className="p-2 rounded-lg text-[#667768] hover:text-[#12442d] hover:bg-[#ece4d2] transition cursor-pointer"
                  title="Back to Product Analysis"
              >
                  <ArrowLeft className="w-4 h-4" />
              </Link>
              <div className="flex items-center space-x-2 truncate">
                <span className="font-extrabold text-sm text-[#12442d] truncate max-w-xs sm:max-w-md font-serif-heading">
                  {product.name}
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
            </div>
          </div>

          <div className="flex-1 overflow-hidden min-h-0 flex flex-col">
            <IPStrategyClient 
              productId={productId} 
              productName={product.name}
            />
          </div>
        </div>

        {/* PANE 3: RIGHT SIDEBAR */}
        <AnimatePresence initial={false}>
          {showRightDossier && (
            <motion.aside
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: 380, opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="h-screen w-96 bg-[#ece4d2] flex flex-col shrink-0 overflow-hidden z-20"
            >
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

              <div className="flex-1 overflow-y-auto p-5 space-y-5 overscroll-contain">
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
                    </div>
                  </div>
                ) : (
                  <div className="bg-[#ffffff] rounded-xl border border-[#ded5c5] p-5 text-center shadow-2xs space-y-3">
                    <Sparkles className="w-8 h-8 text-[#1b5e3a] mx-auto" />
                    <h4 className="text-sm font-bold text-[#1c291e]">Formulation Awaiting Audit</h4>
                    <p className="text-xs text-[#667768]">Execute autonomous classification across Rule 158B and TKDL databases.</p>
                  </div>
                )}
                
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

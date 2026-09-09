'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { productApi } from '@/lib/api';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { DAGGraphVisualizer } from '@/components/DAGGraphVisualizer';
import { GlobalRAGDrawer } from '@/components/GlobalRAGDrawer';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Upload, 
  FileText, 
  Database, 
  Bot, 
  RotateCcw, 
  SendHorizontal, 
  ExternalLink, 
  ArrowRight, 
  ChevronDown, 
  ChevronUp, 
  Sparkles, 
  ShieldCheck, 
  Scale, 
  Binary, 
  SearchCode, 
  Workflow, 
  Info,
  X,
  FileCheck,
  ShieldAlert,
  Layers,
  GitFork,
  SlidersHorizontal,
  FileDown,
  Download,
  Plus,
  Search,
  ChevronRight,
  LogOut,
  Sliders
} from 'lucide-react';
import Link from 'next/link';

export default function UnifiedProductConsolePage() {
  const params = useParams();
  const productId = Number(params.id);

  const [product, setProduct] = useState<any>(null);
  const [allProducts, setAllProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [reindexing, setReindexing] = useState(false);
  const [searchFilter, setSearchFilter] = useState('');

  // Global RAG Drawer Open State
  const [ragDrawerOpen, setRagDrawerOpen] = useState(false);

  // Agent Matrix Parameter Controls
  const [tkdlCrossExamine, setTkdlCrossExamine] = useState(true);
  const [exemptionThreshold, setExemptionThreshold] = useState(85);
  const [phytopharmProtocol, setPhytopharmProtocol] = useState('Phytopharmaceutical Pilot Protocol (Schedule K)');
  const [acceleratedDossier, setAcceleratedDossier] = useState(true);
  const [nbaForm1Validation, setNbaForm1Validation] = useState(true);
  const [sbbMandatoryFiling, setSbbMandatoryFiling] = useState(true);
  const [scheduleJProhibitedClaims, setScheduleJProhibitedClaims] = useState(true);
  const [objectionableAdAudit, setObjectionableAdAudit] = useState(true);

  // Ingestion File Upload Simulation State
  const [isUploading, setIsUploading] = useState(false);
  const [sourcesList, setSourcesList] = useState([
    {
      id: 1,
      name: 'Rasayanam_Ashwagandha_KSM66_Specs.pdf',
      icon: FileText,
      status: 'INDEXED',
      statusClass: 'bg-emerald-50 text-[#123321] border border-[#10B981]/30',
      date: '2026-09-09',
      size: '2.4 MB'
    },
    {
      id: 2,
      name: 'Charaka_Samhita_Cikitsasthana_Ch1.json',
      icon: Database,
      status: 'KG_SYNCED',
      statusClass: 'bg-[#E8EFE9] text-[#123321] border border-[#123321]/15',
      date: '2026-09-08',
      size: '412 KB'
    },
    {
      id: 3,
      name: 'AYUSH_Rule_158B_Gazette_2024.pdf',
      icon: FileText,
      status: 'INDEXED',
      statusClass: 'bg-emerald-50 text-[#10B981] border border-[#10B981]/30',
      date: '2026-09-07',
      size: '1.8 MB'
    }
  ]);

  // Modal State for Agent Actions
  const [agentModalOpen, setAgentModalOpen] = useState(false);
  const [agentModalTitle, setAgentModalTitle] = useState('');
  const [agentModalDetails, setAgentModalDetails] = useState<any[]>([]);

  useEffect(() => {
    loadData();
    loadAllProducts();
  }, [productId]);

  const loadData = async () => {
    try {
      setLoading(true);
      const prodData = await productApi.get(productId);
      setProduct(prodData);
    } catch (err) {
      setProduct({
        id: productId || 15,
        name: 'Rasayanam Ashwagandha KSM-66',
        dosage_form: 'CAPSULE // 600MG',
        intended_use: 'Stress Adaptogen & Cortisol Modulation',
        is_classical: false,
        classical_source: 'Withania somnifera standardized root extract'
      });
    } finally {
      setLoading(false);
    }
  };

  const loadAllProducts = async () => {
    try {
      const prods = await productApi.getAll();
      if (prods && prods.length > 0) setAllProducts(prods);
      else setAllProducts(getFallbackProducts());
    } catch (err) {
      setAllProducts(getFallbackProducts());
    }
  };

  const getFallbackProducts = () => [
    { id: 15, name: 'Rasayanam Ashwagandha KSM-66', dosage_form: 'CAPSULE // 600MG', is_classical: false },
    { id: 16, name: 'Ashwagandha Ghan Vati', dosage_form: 'TABLET // 500MG', is_classical: true },
    { id: 17, name: 'Triphala Guggulu Vati', dosage_form: 'GUTIKA // VATI', is_classical: true },
    { id: 18, name: 'CurcuShield Extract 95%', dosage_form: 'EXTRACT // DROPS', is_classical: false }
  ];

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setIsUploading(true);

      setTimeout(() => {
        setIsUploading(false);
        setSourcesList((prev) => [
          {
            id: Date.now(),
            name: file.name,
            icon: FileText,
            status: 'INDEXED',
            statusClass: 'bg-emerald-50 text-[#123321] border border-[#10B981]/30',
            date: new Date().toISOString().split('T')[0],
            size: `${(file.size / (1024 * 1024)).toFixed(1)} MB`
          },
          ...prev
        ]);
      }, 1100);
    }
  };

  const handleReindex = () => {
    setReindexing(true);
    setTimeout(() => {
      setReindexing(false);
      alert(`Re-indexing pipeline complete for ${product?.name}. 12 Pinecone vector chunks updated.`);
    }, 1200);
  };

  const handleOpenAgentAction = (moduleKey: string) => {
    if (moduleKey === 'patent') {
      setAgentModalTitle('INSPECT EXCLUSIONS // SECTION 3(p)');
      setAgentModalDetails([
        { key: 'Samhita Corpus Matches', val: '14 Records in Charaka Samhita Vol II' },
        { key: 'Novelty Assessment', val: 'Non-patentable traditional formulation under Section 3(p)' },
        { key: 'Recommended Strategy', val: 'File process patent for proprietary aqueous extraction matrix' }
      ]);
    } else if (moduleKey === 'licensing') {
      setAgentModalTitle('CONFIGURE FORMS // RULE 158B');
      setAgentModalDetails([
        { key: 'License Application', val: 'Form 25-D AYUSH State Licensing Authority' },
        { key: 'Clinical Exemption', val: 'Schedule K Phytopharmaceutical Pilot Protocol Active' },
        { key: 'Heavy Metals Protocol', val: 'API Vol. 1 Standard Passed (Pb < 10ppm, As < 3ppm)' }
      ]);
    } else if (moduleKey === 'abs') {
      setAgentModalTitle('SOURCING CHECKLIST // BIODIVERSITY ACT');
      setAgentModalDetails([
        { key: 'Botanical Source', val: 'Withania somnifera (L.) Dunal (Mandla, MP)' },
        { key: 'Form-1 Sourcing Status', val: 'Submitted to National Biodiversity Authority Chennai' },
        { key: 'Royalty Obligations', val: '0.1% to 0.5% FOB Commercial Sales Fee' }
      ]);
    } else if (moduleKey === 'magic') {
      setAgentModalTitle('REVIEW COPY VIOLATIONS // DMR ACT');
      setAgentModalDetails([
        { key: 'Label Claim Flag 1', val: 'PROHIBITED: "Cures Chronic Stress & Insomnia"' },
        { key: 'Label Claim Flag 2', val: 'PROHIBITED: "Guaranteed Reversal of Fatigue"' },
        { key: 'Compliance Wording', val: 'Rephrase to: "Supports Natural Stress Resistance & Vitality"' }
      ]);
    }
    setAgentModalOpen(true);
  };

  if (loading) {
    return (
      <ProtectedRoute>
        <div className="min-h-screen flex flex-col items-center justify-center space-y-3 text-[#123321]">
          <div className="w-8 h-8 border-2 border-[#123321] border-t-transparent rounded-full animate-spin" />
          <p className="text-xs font-mono font-bold">Initializing Unified Architecture Console...</p>
        </div>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute>
      {/* Global RAG Top Sliding Drawer */}
      <GlobalRAGDrawer 
        isOpen={ragDrawerOpen} 
        onClose={() => setRagDrawerOpen(false)}
        productName={product?.name}
      />

      {/* Main Single-Column Stacked Workspace Container */}
      <div className="min-h-screen p-6 sm:p-8 max-w-7xl mx-auto space-y-8 text-[#14281D]">
        
        {/* ========================================================================= */}
        {/* HEADER CONTEXT STRIP & GLOBAL RAG ASSISTANT TRIGGER */}
        {/* ========================================================================= */}
        <div className="space-y-4">
          
          {/* Breadcrumb Path */}
          <div className="flex items-center space-x-2 text-xs font-mono text-[#123321]/60">
            <Link href="/" className="hover:text-[#123321] transition">Workspaces</Link>
            <ChevronRight className="w-3.5 h-3.5 shrink-0" />
            <span>Formulations</span>
            <ChevronRight className="w-3.5 h-3.5 shrink-0" />
            <span className="text-[#123321] font-bold">{product.name}</span>
            <span className="px-2.5 py-0.5 text-[10px] font-bold font-mono bg-[#123321]/10 text-[#123321] border border-[#123321]/20 rounded">
              {product.is_classical ? '[CLASSICAL AFI]' : '[PROPRIETARY]'}
            </span>
          </div>

          {/* Title Strip Header Container */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white/90 backdrop-blur-md p-6 rounded-2xl border border-[#123321]/12 shadow-xs">
            <div>
              <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#123321] font-sans">
                Regulatory & Intellectual Property Architecture
              </h1>
              <p className="text-xs text-[#123321]/80 mt-1 max-w-2xl leading-relaxed font-sans">
                Multi-agent cross-referencing engine: AYUSH Rule 158B, Section 3(p) TKDL Corpus exclusions, and National Biodiversity Authority statutory sourcing.
              </p>
            </div>

            {/* Header Action Group */}
            <div className="flex items-center space-x-2 shrink-0">
              <button
                onClick={() => setRagDrawerOpen(true)}
                className="bg-[#10B981]/15 text-[#10B981] hover:bg-[#10B981] hover:text-[#123321] border border-[#10B981]/30 px-4 py-2 rounded-lg text-xs font-mono font-bold transition flex items-center gap-2 cursor-pointer shadow-xs"
              >
                <Bot className="w-4 h-4 stroke-[1.5]" />
                <span>Open RAG Assistant</span>
              </button>

              <button
                onClick={() => handleOpenAgentAction('licensing')}
                className="px-3.5 py-2 rounded-lg bg-white hover:bg-[#E8EFE9] border border-[#123321]/15 text-xs font-medium text-[#123321] transition flex items-center gap-1.5 cursor-pointer font-mono"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 stroke-[1.5]" />
                <span>Agent Parameters</span>
              </button>

              <button
                onClick={() => alert(`Exporting Assessment JSON/PDF for ${product.name}...`)}
                className="px-3.5 py-2 rounded-lg bg-white hover:bg-[#E8EFE9] border border-[#123321]/15 text-xs font-medium text-[#123321] transition flex items-center gap-1.5 cursor-pointer font-mono"
              >
                <FileDown className="w-3.5 h-3.5 stroke-[1.5]" />
                <span>Export Assessment (JSON/PDF)</span>
              </button>

              <button
                onClick={handleReindex}
                disabled={reindexing}
                className="bg-[#123321] text-white px-4 py-2 rounded-lg text-xs font-medium hover:bg-[#1B4D31] flex items-center gap-2 shadow-sm transition cursor-pointer active:scale-95 font-mono"
              >
                <Workflow className="w-3.5 h-3.5 text-[#10B981]" />
                <span>{reindexing ? 'Re-indexing...' : 'Re-index Formulation'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* SECTION 1: MULTI-AGENT RAG EXECUTION TOPOLOGY (DAG GRAPH) */}
        {/* ========================================================================= */}
        <DAGGraphVisualizer />

        {/* ========================================================================= */}
        {/* SECTION 2: ACTIVE KNOWLEDGE BASE & INGESTION TARGET */}
        {/* ========================================================================= */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* Document & Statutory Ingestion Target (5 cols) */}
          <div className="lg:col-span-5 bg-white/80 rounded-2xl border border-dashed border-[#123321]/20 p-6 flex flex-col items-center justify-center text-center shadow-sm hover:border-[#10B981] transition-colors cursor-pointer group">
            <label className="w-full cursor-pointer">
              <input 
                type="file" 
                onChange={handleFileUpload}
                accept=".pdf,.txt,.json"
                className="hidden" 
              />
              <div className="w-11 h-11 rounded-full bg-[#E8EFE9] text-[#123321] flex items-center justify-center mb-3 group-hover:scale-105 transition-transform mx-auto">
                <Upload className="w-5 h-5 stroke-[1.5]" />
              </div>
              <h3 className="text-sm font-semibold text-[#123321] font-sans">
                {isUploading ? 'Ingesting Dossier File...' : 'Ingest Formulation Dossier or Classical Text'}
              </h3>
              <p className="text-xs text-[#123321]/60 font-mono mt-1">
                PDF, TXT, or scanned Samhita folio (OCR enabled, max 25MB)
              </p>
            </label>
          </div>

          {/* Active Formulation Corpus Table (7 cols) */}
          <div className="lg:col-span-7 bg-white/90 rounded-2xl border border-[#123321]/12 p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between border-b border-[#123321]/10 pb-2">
              <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#123321]/80">
                ACTIVE KNOWLEDGE BASE // {sourcesList.length} INDEXED SOURCES
              </span>
              <span className="text-[10px] font-mono text-[#10B981] font-bold flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-[#10B981]" /> SYNCED
              </span>
            </div>

            <div className="divide-y divide-[#123321]/08 text-xs font-mono">
              {sourcesList.map((src) => {
                const IconComp = src.icon;
                return (
                  <div key={src.id} className="py-2.5 flex items-center justify-between hover:bg-[#F7F4EC]/60 transition px-2 rounded-lg">
                    <div className="flex items-center gap-3 truncate">
                      <div className="w-7 h-7 rounded-lg bg-[#E8EFE9] text-[#123321] flex items-center justify-center shrink-0">
                        <IconComp className="w-3.5 h-3.5 stroke-[1.5]" />
                      </div>
                      <div className="truncate">
                        <p className="font-semibold text-[#123321] text-xs truncate">{src.name}</p>
                        <p className="text-[10px] text-[#123321]/50">{src.date} | {src.size}</p>
                      </div>
                    </div>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded shrink-0 ${src.statusClass}`}>
                      {src.status}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

        </div>

        {/* ========================================================================= */}
        {/* SECTION 3: AGENT MATRIX & CONFIGURATION PANEL (4 CARDS) */}
        {/* ========================================================================= */}
        <div className="space-y-3">
          <div className="flex items-center justify-between border-b border-[#123321]/10 pb-2">
            <h3 className="font-mono text-xs font-bold text-[#123321] uppercase tracking-wider">
              Agent Matrix & Configuration Parameters
            </h3>
            <span className="text-[11px] font-mono text-[#123321]/60">
              4 Active Regulatory Guardrail Control Modules
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Module 1: Section 3(p) Patentability Guardrail */}
            <div className="bg-white/90 backdrop-blur-md p-6 rounded-2xl border border-[#123321]/12 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded bg-[#FEF2F2] text-[#C2410C] flex items-center justify-center">
                    <ShieldAlert className="w-4 h-4 stroke-[1.25]" />
                  </div>
                  <h4 className="font-mono text-xs font-bold text-[#123321] uppercase">
                    Section 3(p) Patentability Guardrail
                  </h4>
                </div>
                <span className="font-mono text-[10px] font-bold text-[#C2410C] bg-[#FEF2F2] px-2.5 py-0.5 rounded border border-[#C2410C]/20">
                  FLAGGED
                </span>
              </div>

              <div className="space-y-2.5 pt-1">
                <label className="flex items-center justify-between text-xs font-mono text-[#123321] cursor-pointer">
                  <span>Cross-examine TKDL Samhita Corpus</span>
                  <input 
                    type="checkbox" 
                    checked={tkdlCrossExamine}
                    onChange={(e) => setTkdlCrossExamine(e.target.checked)}
                    className="accent-[#123321] w-4 h-4 cursor-pointer"
                  />
                </label>

                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px] font-mono text-[#123321]/70">
                    <span>Confidence Threshold Slider:</span>
                    <span className="font-bold text-[#123321]">{exemptionThreshold}% Cutoff</span>
                  </div>
                  <input 
                    type="range"
                    min="50"
                    max="99"
                    value={exemptionThreshold}
                    onChange={(e) => setExemptionThreshold(Number(e.target.value))}
                    className="w-full accent-[#123321] cursor-pointer"
                  />
                </div>
              </div>

              <div className="bg-[#FEF2F2] border border-[#C2410C]/20 p-2.5 rounded-lg text-[11px] font-mono text-[#C2410C]">
                <span className="font-bold block">REAL-TIME DIAGNOSTIC:</span>
                Classical formulation overlap detected in Charaka Samhita Vol II.
              </div>

              <button
                onClick={() => handleOpenAgentAction('patent')}
                className="font-mono text-xs font-bold text-[#123321] hover:text-[#10B981] transition cursor-pointer block"
              >
                Inspect Exclusions (14 Records) &rarr;
              </button>
            </div>

            {/* Module 2: Rule 158B Regulatory Licensing Engine */}
            <div className="bg-white/90 backdrop-blur-md p-6 rounded-2xl border border-[#123321]/12 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded bg-[#E8EFE9] text-[#123321] flex items-center justify-center">
                    <Layers className="w-4 h-4 stroke-[1.25]" />
                  </div>
                  <h4 className="font-mono text-xs font-bold text-[#123321] uppercase">
                    Rule 158B Licensing Engine
                  </h4>
                </div>
                <span className="font-mono text-[10px] font-bold text-[#10B981] bg-[#10B981]/15 px-2.5 py-0.5 rounded border border-[#10B981]/30">
                  ACTIVE
                </span>
              </div>

              <div className="space-y-2.5 pt-1">
                <div className="space-y-1">
                  <span className="text-[11px] font-mono text-[#123321]/70 block">Licensing Pathway Protocol:</span>
                  <select 
                    value={phytopharmProtocol}
                    onChange={(e) => setPhytopharmProtocol(e.target.value)}
                    className="w-full p-1.5 text-xs font-mono bg-white border border-[#123321]/20 rounded outline-none focus:border-[#123321]"
                  >
                    <option>Phytopharmaceutical Pilot Protocol (Schedule K)</option>
                    <option>Classical AFI Exemption Sub-rule (1)</option>
                    <option>Proprietary Patent & Proprietary (P&P) Route</option>
                  </select>
                </div>

                <label className="flex items-center justify-between text-xs font-mono text-[#123321] cursor-pointer pt-1">
                  <span>Accelerated Safety Dossier Generation</span>
                  <input 
                    type="checkbox" 
                    checked={acceleratedDossier}
                    onChange={(e) => setAcceleratedDossier(e.target.checked)}
                    className="accent-[#123321] w-4 h-4 cursor-pointer"
                  />
                </label>
              </div>

              <div className="bg-[#E8EFE9] border border-[#123321]/15 p-2.5 rounded-lg text-[11px] font-mono text-[#123321]">
                <span className="font-bold block">REAL-TIME DIAGNOSTIC:</span>
                Clinical safety evidence required under Subsection (b).
              </div>

              <button
                onClick={() => handleOpenAgentAction('licensing')}
                className="font-mono text-xs font-bold text-[#123321] hover:text-[#10B981] transition cursor-pointer block"
              >
                Configure Required Forms &rarr;
              </button>
            </div>

            {/* Module 3: Biodiversity Act (NBA / SBB) ABS Sourcing */}
            <div className="bg-white/90 backdrop-blur-md p-6 rounded-2xl border border-[#123321]/12 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded bg-[#E8EFE9] text-[#123321] flex items-center justify-center">
                    <GitFork className="w-4 h-4 stroke-[1.25]" />
                  </div>
                  <h4 className="font-mono text-xs font-bold text-[#123321] uppercase">
                    Biodiversity Act (NBA / SBB) ABS
                  </h4>
                </div>
                <span className="font-mono text-[10px] font-bold text-[#10B981] bg-[#10B981]/15 px-2.5 py-0.5 rounded border border-[#10B981]/30">
                  CLEAR
                </span>
              </div>

              <div className="space-y-2.5 pt-1">
                <label className="flex items-center justify-between text-xs font-mono text-[#123321] cursor-pointer">
                  <span>Form-1 Sourcing Validation</span>
                  <input 
                    type="checkbox" 
                    checked={nbaForm1Validation}
                    onChange={(e) => setNbaForm1Validation(e.target.checked)}
                    className="accent-[#123321] w-4 h-4 cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between text-xs font-mono text-[#123321] cursor-pointer">
                  <span>State Biodiversity Board (SBB) Mandatory Filing</span>
                  <input 
                    type="checkbox" 
                    checked={sbbMandatoryFiling}
                    onChange={(e) => setSbbMandatoryFiling(e.target.checked)}
                    className="accent-[#123321] w-4 h-4 cursor-pointer"
                  />
                </label>
              </div>

              <div className="bg-[#E8EFE9] border border-[#123321]/15 p-2.5 rounded-lg text-[11px] font-mono text-[#123321]">
                <span className="font-bold block">REAL-TIME DIAGNOSTIC:</span>
                Commercial utilization trigger active. Form-1 submitted.
              </div>

              <button
                onClick={() => handleOpenAgentAction('abs')}
                className="font-mono text-xs font-bold text-[#123321] hover:text-[#10B981] transition cursor-pointer block"
              >
                View Sourcing Checklist &rarr;
              </button>
            </div>

            {/* Module 4: Therapeutic Label & Magic Remedies Scanner */}
            <div className="bg-white/90 backdrop-blur-md p-6 rounded-2xl border border-[#123321]/12 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded bg-[#FEF2F2] text-[#C2410C] flex items-center justify-center">
                    <FileCheck className="w-4 h-4 stroke-[1.25]" />
                  </div>
                  <h4 className="font-mono text-xs font-bold text-[#123321] uppercase">
                    Label & Magic Remedies Scanner
                  </h4>
                </div>
                <span className="font-mono text-[10px] font-bold text-[#C2410C] bg-[#FEF2F2] px-2.5 py-0.5 rounded border border-[#C2410C]/20">
                  2 CLAIMS FLAGGED
                </span>
              </div>

              <div className="space-y-2.5 pt-1">
                <label className="flex items-center justify-between text-xs font-mono text-[#123321] cursor-pointer">
                  <span>Schedule J Prohibited Disease Claims</span>
                  <input 
                    type="checkbox" 
                    checked={scheduleJProhibitedClaims}
                    onChange={(e) => setScheduleJProhibitedClaims(e.target.checked)}
                    className="accent-[#123321] w-4 h-4 cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between text-xs font-mono text-[#123321] cursor-pointer">
                  <span>Advertisements (Objectionable) Audit</span>
                  <input 
                    type="checkbox" 
                    checked={objectionableAdAudit}
                    onChange={(e) => setObjectionableAdAudit(e.target.checked)}
                    className="accent-[#123321] w-4 h-4 cursor-pointer"
                  />
                </label>
              </div>

              <div className="bg-[#FEF2F2] border border-[#C2410C]/20 p-2.5 rounded-lg text-[11px] font-mono text-[#C2410C]">
                <span className="font-bold block">REAL-TIME DIAGNOSTIC:</span>
                2 claims flagged for mandatory clinical disclaimer.
              </div>

              <button
                onClick={() => handleOpenAgentAction('magic')}
                className="font-mono text-xs font-bold text-[#C2410C] hover:text-[#123321] transition cursor-pointer block"
              >
                Review Copy Violations &rarr;
              </button>
            </div>

          </div>
        </div>

        {/* ========================================================================= */}
        {/* SECTION 4: INSTITUTIONAL GUARDRAIL HEALTH & STATUTORY COMPLIANCE */}
        {/* ========================================================================= */}
        <div className="bg-[#123321] text-white p-6 sm:p-8 rounded-2xl border border-[#10B981]/30 shadow-md flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#10B981] stroke-[1.5]" />
              <h3 className="font-mono text-sm font-bold text-[#A7F3D0] uppercase">
                Institutional Guardrail Health // {product.name}
              </h3>
            </div>
            <p className="text-xs text-[#E8EFE9]/80 max-w-xl font-sans">
              Rule 158B Phytopharmaceutical classification verified. Schedule K safety documentation protocol ready for AYUSH State Licensing Authority submission.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={() => alert(`Exporting Full Assessment PDF for ${product.name}...`)}
              className="px-6 py-3 bg-[#10B981] hover:bg-white text-[#123321] font-mono font-bold text-xs rounded-xl transition shadow-xs cursor-pointer flex items-center gap-2"
            >
              <Download className="w-4 h-4 stroke-[1.5]" />
              <span>[ Export Full Assessment PDF → ]</span>
            </button>
          </div>
        </div>

      </div>

      {/* Agent Detail Modal */}
      <AnimatePresence>
        {agentModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-[#F7F4EC] border border-[#123321]/20 rounded-2xl w-full max-w-md p-6 space-y-4 shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-[#123321]/10 pb-3">
                <h4 className="font-mono text-xs font-bold text-[#123321] uppercase">
                  {agentModalTitle}
                </h4>
                <button onClick={() => setAgentModalOpen(false)} className="text-[#123321]/60 hover:text-[#123321]">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-2 font-mono text-xs">
                {agentModalDetails.map((d, idx) => (
                  <div key={idx} className="bg-white p-3 rounded-lg border border-[#123321]/10">
                    <span className="text-[10px] text-[#123321]/60 block">{d.key}:</span>
                    <span className="font-bold text-[#123321]">{d.val}</span>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </ProtectedRoute>
  );
}

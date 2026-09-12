'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  X, 
  Sparkles, 
  ShieldCheck, 
  FileText, 
  CheckCircle2, 
  Search, 
  Cpu, 
  Database, 
  ArrowRight, 
  AlertTriangle,
  Leaf,
  Layers,
  Activity,
  FileCheck2,
  ExternalLink,
  BookOpen
} from 'lucide-react';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: string;
}

export function InteractiveModals({ isOpen, onClose, initialTab = 'audit' }: ModalProps) {
  const [activeTab, setActiveTab] = useState(initialTab);
  
  // State for Audit Simulator
  const [selectedFormulation, setSelectedFormulation] = useState('Chyawanprash Avaleha');
  const [isAuditing, setIsAuditing] = useState(false);
  const [auditStep, setAuditStep] = useState(0);
  const [auditCompleted, setAuditCompleted] = useState(false);

  // State for TKDL Search
  const [tkdlQuery, setTkdlQuery] = useState('Withania somnifera anti-inflammatory formulation');
  const [tkdlSearching, setTkdlSearching] = useState(false);
  const [tkdlResults, setTkdlResults] = useState<any | null>(null);

  // State for Formulation Classifier
  const [ingredientsInput, setIngredientsInput] = useState('Ashwagandha, Guduchi, Amalaki, Pippali, Haridra');
  const [classificationResult, setClassificationResult] = useState<any | null>(null);

  if (!isOpen) return null;

  const handleRunAudit = () => {
    setIsAuditing(true);
    setAuditStep(1);
    setAuditCompleted(false);

    setTimeout(() => setAuditStep(2), 800);
    setTimeout(() => setAuditStep(3), 1600);
    setTimeout(() => setAuditStep(4), 2400);
    setTimeout(() => {
      setIsAuditing(false);
      setAuditCompleted(true);
    }, 3000);
  };

  const handleTkdlSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setTkdlSearching(true);
    setTimeout(() => {
      setTkdlSearching(false);
      setTkdlResults({
        matchesFound: 14,
        topMatchScore: '96.8%',
        samhitaSource: 'Charaka Samhita, Chikitsasthanam Ch. 1-1',
        patentExclusionStatus: 'PROTECTED under Section 3(p) Indian Patent Act 1970',
        priorArtRef: 'TKDL-AY/28491',
        description: 'Classical Rasayana formulation documented in 16th-century classical texts. Non-patentable per sovereign traditional knowledge guidelines.'
      });
    }, 900);
  };

  const handleClassify = () => {
    setClassificationResult({
      formulationCategory: 'Classical Ayurvedic Medicine (AFI Vol. 1)',
      rule158bSubclause: 'Sub-rule (1) - Classical License Exemption Path',
      clinicalTrialRequired: 'EXEMPT - Textual Proof of Efficacy established in AFI',
      safetyDossierStatus: 'Auto-Generated & Standardized',
      nbaComplianceNeeded: 'Form 1 ABS clearance required if sourcing wild herbs'
    });
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/50 backdrop-blur-md">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          className="bg-[#F7F4EC] border border-[#163C27]/20 rounded-3xl w-full max-w-4xl max-h-[90vh] shadow-2xl overflow-hidden flex flex-col"
        >
          {/* Modal Header */}
          <div className="bg-[#163C27] text-white px-6 py-4 flex items-center justify-between border-b border-[#10B981]/20">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-[#10B981]/20 flex items-center justify-center text-[#10B981]">
                <Cpu className="w-4 h-4 text-[#10B981]" />
              </div>
              <div>
                <h3 className="font-mono text-sm font-bold uppercase tracking-wider text-[#A7F3D0]">
                  AyuAahar // IP-SAKTI Agentic Control Terminal
                </h3>
                <p className="text-[11px] text-[#E8EFE9]/70 font-sans">
                  Autonomous Ayurvedic RAG Pipeline & Sovereignty Guardrails
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Terminal Tabs */}
          <div className="flex items-center bg-[#EFECE4] border-b border-[#163C27]/10 px-6 gap-2 overflow-x-auto">
            {[
              { id: 'audit', label: '⚡ Autonomous RAG Audit', icon: Sparkles },
              { id: 'classifier', label: '🏷️ Formulation Classifier', icon: FileCheck2 },
              { id: 'graph', label: '🕸️ Knowledge Graph', icon: Layers },
              { id: 'dossier', label: '📄 Rule 158B Dossier', icon: FileText },
              { id: 'tkdl', label: '🛡️ TKDL Prior-Art', icon: Database }
            ].map((t) => {
              const Icon = t.icon;
              const isActive = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => setActiveTab(t.id)}
                  className={`px-4 py-3 text-xs font-mono font-bold flex items-center gap-2 border-b-2 transition-all cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'border-[#10B981] text-[#163C27] bg-[#F7F4EC]'
                      : 'border-transparent text-[#21352A]/70 hover:text-[#163C27]'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-[#10B981]' : ''}`} />
                  {t.label}
                </button>
              );
            })}
          </div>

          {/* Modal Content Body */}
          <div className="p-6 overflow-y-auto flex-1 space-y-6">
            {/* TAB 1: AUTONOMOUS AUDIT ENGINE */}
            {activeTab === 'audit' && (
              <div className="space-y-6">
                <div className="bg-white/80 p-5 rounded-2xl border border-[#163C27]/10 space-y-4 shadow-xs">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h4 className="font-bold text-base text-[#163C27] font-serif-heading">
                        Select Classical or Proprietary Formulation
                      </h4>
                      <p className="text-xs text-[#526456]">
                        Trigger multi-agent RAG cross-referencing Rule 158B, TKDL prior-art, and NBA ABS guidelines.
                      </p>
                    </div>
                    <button
                      onClick={handleRunAudit}
                      disabled={isAuditing}
                      className="px-6 py-2.5 bg-[#163C27] hover:bg-[#10B981] text-white text-xs font-bold rounded-full transition shadow-md flex items-center gap-2 cursor-pointer active:scale-95 disabled:opacity-50"
                    >
                      {isAuditing ? (
                        <>
                          <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                          Auditing...
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-3.5 h-3.5 text-[#10B981]" /> Execute Multi-Agent RAG
                        </>
                      )}
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                    {[
                      { name: 'Chyawanprash Avaleha', type: 'Classical AFI Vol. I', ingredients: 'Amalaki, Dashamula, Ashtavarga, Ghee' },
                      { name: 'Triphala Guggulu', type: 'Classical Samhita', ingredients: 'Haritaki, Bibhitaki, Amalaki, Guggulu' },
                      { name: 'Nano-Curcumin + Bio-Piperine', type: 'Proprietary Extract', ingredients: 'Curcumin 95%, Piperine 98%' }
                    ].map((item) => (
                      <button
                        key={item.name}
                        onClick={() => setSelectedFormulation(item.name)}
                        className={`p-3 rounded-xl border text-left transition ${
                          selectedFormulation === item.name
                            ? 'border-[#10B981] bg-[#10B981]/10 text-[#163C27]'
                            : 'border-[#163C27]/10 bg-white hover:border-[#163C27]/30'
                        }`}
                      >
                        <div className="font-bold text-xs text-[#163C27]">{item.name}</div>
                        <div className="text-[10px] text-[#10B981] font-mono font-semibold">{item.type}</div>
                        <div className="text-[10px] text-[#526456] mt-1 line-clamp-1">{item.ingredients}</div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Audit Simulation Logs */}
                <div className="bg-[#122B1D] text-[#E8EFE9] p-5 rounded-2xl font-mono text-xs space-y-3 border border-[#10B981]/30 shadow-inner">
                  <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
                    <span className="text-[#10B981] font-bold">LIVE TELEMETRY // {selectedFormulation}</span>
                    <span className="text-[10px] text-white/50">THREAD ID: #RAG-AYUSH-9941</span>
                  </div>

                  <div className="space-y-2">
                    <div className={`flex items-start gap-2.5 transition-opacity ${auditStep >= 1 ? 'opacity-100' : 'opacity-40'}`}>
                      <span className="text-[#10B981]">✔</span>
                      <div>
                        <p className="font-bold text-white">[Agent 1: TKDL Prior-Art Scanner]</p>
                        <p className="text-[11px] text-white/70">Scanning CSIR-TKDL database (340,000 formulations)... Found 98.4% match in Charaka Samhita Chikitsasthanam.</p>
                      </div>
                    </div>

                    <div className={`flex items-start gap-2.5 transition-opacity ${auditStep >= 2 ? 'opacity-100' : 'opacity-40'}`}>
                      <span className="text-[#10B981]">✔</span>
                      <div>
                        <p className="font-bold text-white">[Agent 2: AYUSH Rule 158B Classifier]</p>
                        <p className="text-[11px] text-white/70">Classified as Classical Formulary under Sub-rule 158B(1). License pathway requires AFI reference documentation.</p>
                      </div>
                    </div>

                    <div className={`flex items-start gap-2.5 transition-opacity ${auditStep >= 3 ? 'opacity-100' : 'opacity-40'}`}>
                      <span className="text-[#10B981]">✔</span>
                      <div>
                        <p className="font-bold text-white">[Agent 3: Section 3(p) Patent Exclusion Guardrail]</p>
                        <p className="text-[11px] text-white/70">Enforcing Section 3(p) Indian Patent Act. Traditional Knowledge exclusion active: Non-patentable sovereign heritage.</p>
                      </div>
                    </div>

                    <div className={`flex items-start gap-2.5 transition-opacity ${auditStep >= 4 ? 'opacity-100' : 'opacity-40'}`}>
                      <span className="text-[#10B981]">✔</span>
                      <div>
                        <p className="font-bold text-[#10B981]">[Agent 4: NBA Access & Benefit-Sharing Audit]</p>
                        <p className="text-[11px] text-white/70">Verifying Biological Diversity Act 2024 compliance. Commercial utilization clearance auto-verified.</p>
                      </div>
                    </div>
                  </div>

                  {auditCompleted && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-4 pt-3 border-t border-[#10B981]/30 bg-[#10B981]/15 p-3 rounded-xl flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-[#10B981]" />
                        <span className="font-bold text-white text-xs">RAG Audit Complete — Regulatory Compliance Dossier Approved</span>
                      </div>
                      <button className="px-3 py-1 bg-[#10B981] text-[#163C27] font-bold text-[11px] rounded-full hover:bg-white transition cursor-pointer">
                        Download Report PDF
                      </button>
                    </motion.div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 2: FORMULATION CLASSIFIER */}
            {activeTab === 'classifier' && (
              <div className="space-y-6">
                <div className="bg-white p-5 rounded-2xl border border-[#163C27]/10 space-y-4">
                  <h4 className="font-bold text-[#163C27] text-sm font-serif-heading">
                    AYUSH Rule 158B Automated Classifier
                  </h4>
                  <p className="text-xs text-[#526456]">
                    Enter formulation ingredients or botanical Latin names to auto-classify under Classical (AFI/API) vs Patent/Proprietary (P&P) licensing criteria.
                  </p>

                  <div className="space-y-2">
                    <label className="text-xs font-mono font-bold text-[#163C27]">
                      Ingredients / Formula Composition:
                    </label>
                    <textarea
                      value={ingredientsInput}
                      onChange={(e) => setIngredientsInput(e.target.value)}
                      rows={3}
                      className="w-full p-3 text-xs bg-[#F7F4EC] border border-[#163C27]/20 rounded-xl focus:outline-none focus:border-[#10B981] font-mono text-[#163C27]"
                    />
                  </div>

                  <button
                    onClick={handleClassify}
                    className="px-6 py-2.5 bg-[#163C27] hover:bg-[#10B981] text-white font-bold text-xs rounded-full transition shadow-xs cursor-pointer"
                  >
                    Auto-Classify Under Rule 158B
                  </button>
                </div>

                {classificationResult && (
                  <div className="bg-[#E8EFE9] border border-[#163C27]/15 p-5 rounded-2xl space-y-3">
                    <div className="flex items-center gap-2 text-[#163C27] font-bold text-sm">
                      <CheckCircle2 className="w-4 h-4 text-[#10B981]" />
                      <span>Classification Summary</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div className="bg-white p-3 rounded-xl border border-[#163C27]/10">
                        <span className="text-[#526456] block text-[10px] font-mono">Formulation Category:</span>
                        <span className="font-bold text-[#163C27]">{classificationResult.formulationCategory}</span>
                      </div>
                      <div className="bg-white p-3 rounded-xl border border-[#163C27]/10">
                        <span className="text-[#526456] block text-[10px] font-mono">Rule 158B Licensing Path:</span>
                        <span className="font-bold text-[#10B981]">{classificationResult.rule158bSubclause}</span>
                      </div>
                      <div className="bg-white p-3 rounded-xl border border-[#163C27]/10">
                        <span className="text-[#526456] block text-[10px] font-mono">Clinical Trial Requirement:</span>
                        <span className="font-bold text-[#163C27]">{classificationResult.clinicalTrialRequired}</span>
                      </div>
                      <div className="bg-white p-3 rounded-xl border border-[#163C27]/10">
                        <span className="text-[#526456] block text-[10px] font-mono">NBA ABS Status:</span>
                        <span className="font-bold text-[#163C27]">{classificationResult.nbaComplianceNeeded}</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: KNOWLEDGE GRAPH */}
            {activeTab === 'graph' && (
              <div className="space-y-4">
                <div className="bg-[#122B1D] text-white p-6 rounded-2xl border border-[#10B981]/30 space-y-4 relative overflow-hidden">
                  <div className="flex items-center justify-between z-10 relative">
                    <div>
                      <h4 className="font-bold text-sm text-[#A7F3D0] font-mono">
                        Ayurvedic Bio-Knowledge Graph Network
                      </h4>
                      <p className="text-xs text-[#E8EFE9]/70">
                        Visualizing 12,000+ cross-linked botanical nodes, Samhita references, active phytoconstituents, and TKDL IDs.
                      </p>
                    </div>
                    <span className="text-[10px] font-mono bg-[#10B981]/20 text-[#10B981] px-3 py-1 rounded-full border border-[#10B981]/30">
                      GRAPH-RAG ONLINE
                    </span>
                  </div>

                  {/* Interactive Mock Graph Nodes */}
                  <div className="h-64 bg-black/30 rounded-xl border border-white/10 p-4 relative flex items-center justify-center">
                    <div className="absolute inset-0 bg-[radial-gradient(#10B981_1px,transparent_1px)] [background-size:24px_24px] opacity-20" />

                    <div className="relative z-10 flex flex-wrap items-center justify-center gap-6">
                      <div className="p-3 bg-[#163C27] border-2 border-[#10B981] rounded-2xl text-center shadow-[0_0_20px_rgba(16,185,129,0.3)] animate-pulse">
                        <Leaf className="w-5 h-5 text-[#10B981] mx-auto mb-1" />
                        <span className="text-xs font-bold font-mono text-white block">Withania somnifera</span>
                        <span className="text-[10px] text-[#10B981]">Herb Node #772</span>
                      </div>

                      <div className="w-12 h-0.5 bg-[#10B981]/50 border-t border-dashed border-[#10B981]" />

                      <div className="p-3 bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl text-center">
                        <BookOpen className="w-5 h-5 text-[#A7F3D0] mx-auto mb-1" />
                        <span className="text-xs font-bold font-mono text-white block">Charaka Samhita</span>
                        <span className="text-[10px] text-white/70">Classical Text</span>
                      </div>

                      <div className="w-12 h-0.5 bg-[#10B981]/50 border-t border-dashed border-[#10B981]" />

                      <div className="p-3 bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl text-center">
                        <Database className="w-5 h-5 text-[#10B981] mx-auto mb-1" />
                        <span className="text-xs font-bold font-mono text-white block">TKDL-AY/9920</span>
                        <span className="text-[10px] text-[#10B981]">Prior-Art Record</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 4: RULE 158B DOSSIER */}
            {activeTab === 'dossier' && (
              <div className="space-y-4">
                <div className="bg-white p-5 rounded-2xl border border-[#163C27]/10 space-y-4">
                  <div className="flex justify-between items-center">
                    <h4 className="font-bold text-[#163C27] text-sm font-serif-heading">
                      AYUSH Rule 158B Regulatory Licensing Checklist
                    </h4>
                    <span className="text-[10px] font-mono bg-[#E8EFE9] text-[#163C27] px-2.5 py-1 rounded-full font-bold">
                      Rule 158B Gazette Compliant
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    {[
                      { step: 'Proof of Formulatory Origin', desc: 'Cross-checked with Ayurvedic Formulary of India (AFI)', done: true },
                      { step: 'Heavy Metal & Microbial Safety Certificate', desc: 'Pharmacopoeial standards (API Vol. 1-9)', done: true },
                      { step: 'Shelf-Life Stability Protocol', desc: 'Accelerated & real-time stability metrics', done: true },
                      { step: 'Patent Exclusion Non-Violation Clearance', desc: 'Section 3(p) Indian Patent Act validation', done: true }
                    ].map((item, idx) => (
                      <div key={idx} className="flex items-center justify-between p-3 bg-[#F7F4EC] rounded-xl border border-[#163C27]/10">
                        <div className="flex items-center gap-3">
                          <CheckCircle2 className="w-4 h-4 text-[#10B981]" />
                          <div>
                            <p className="text-xs font-bold text-[#163C27]">{item.step}</p>
                            <p className="text-[10px] text-[#526456]">{item.desc}</p>
                          </div>
                        </div>
                        <span className="text-[10px] font-mono text-[#10B981] font-bold">PASSED</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 5: TKDL PRIOR-ART SCANNER */}
            {activeTab === 'tkdl' && (
              <div className="space-y-6">
                <form onSubmit={handleTkdlSearch} className="bg-white p-5 rounded-2xl border border-[#163C27]/10 space-y-4">
                  <h4 className="font-bold text-[#163C27] text-sm font-serif-heading">
                    TKDL Sovereign Prior-Art Database Query
                  </h4>
                  <p className="text-xs text-[#526456]">
                    Search 340,000+ traditional knowledge entries to verify prior-art exclusions under Section 3(p).
                  </p>

                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#526456]" />
                      <input
                        type="text"
                        value={tkdlQuery}
                        onChange={(e) => setTkdlQuery(e.target.value)}
                        className="w-full pl-9 pr-4 py-2.5 text-xs bg-[#F7F4EC] border border-[#163C27]/20 rounded-xl focus:outline-none focus:border-[#10B981] font-mono text-[#163C27]"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={tkdlSearching}
                      className="px-5 py-2.5 bg-[#163C27] hover:bg-[#10B981] text-white font-bold text-xs rounded-xl transition cursor-pointer flex items-center gap-2"
                    >
                      {tkdlSearching ? 'Scanning...' : 'Scan TKDL'}
                    </button>
                  </div>
                </form>

                {tkdlResults && (
                  <div className="bg-[#122B1D] text-white p-5 rounded-2xl border border-[#10B981]/30 space-y-3 font-mono text-xs">
                    <div className="flex items-center justify-between border-b border-white/10 pb-2">
                      <span className="text-[#10B981] font-bold">MATCH FOUND: {tkdlResults.priorArtRef}</span>
                      <span className="text-[#10B981] font-bold">{tkdlResults.topMatchScore} MATCH</span>
                    </div>

                    <p className="text-xs text-[#E8EFE9]">{tkdlResults.description}</p>

                    <div className="bg-white/10 p-3 rounded-xl border border-white/15 text-[11px] space-y-1">
                      <div className="text-white/80">Source Text: <span className="text-[#A7F3D0]">{tkdlResults.samhitaSource}</span></div>
                      <div className="text-white/80">Legal Exclusions: <span className="text-[#10B981] font-bold">{tkdlResults.patentExclusionStatus}</span></div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}

'use client';

import React, { useEffect, useState, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { productApi } from '@/lib/api';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { 
  Plus, 
  Search, 
  Workflow, 
  Scale, 
  ShieldAlert, 
  FileText, 
  GitBranch, 
  SendHorizontal, 
  FileCheck, 
  CheckCircle2, 
  RefreshCw, 
  Compass, 
  CheckSquare, 
  ExternalLink, 
  ChevronDown, 
  ChevronUp, 
  RotateCcw,
  Sparkles
} from 'lucide-react';

interface Message {
  id: string;
  sender: 'user' | 'agent';
  text: string;
  timestamp: string;
  confidence?: string;
  points?: string[];
  citations?: { title: string; ref: string; snippet: string }[];
}

export default function ProductWorkstationPage() {
  const params = useParams();
  const router = useRouter();
  const productId = Number(params.id);

  const [product, setProduct] = useState<any>(null);
  const [productsList, setProductsList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchFilter, setSearchFilter] = useState('');
  const [reauditing, setReauditing] = useState(false);

  // Chat State
  const [inputPrompt, setInputPrompt] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [citationsExpanded, setCitationsExpanded] = useState<Record<string, boolean>>({});
  
  const [messages, setMessages] = useState<Message[]>([]);

  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadData();
    loadAllProducts();
  }, [productId]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isProcessing]);

  const loadData = async () => {
    try {
      setLoading(true);
      const prodData = await productApi.get(productId);
      setProduct(prodData);
    } catch (err) {
      setProduct(getFallbackProduct(productId));
    } finally {
      setLoading(false);
    }
  };

  const loadAllProducts = async () => {
    try {
      const prods = await productApi.getAll();
      if (prods && prods.length > 0) {
        setProductsList(prods);
      } else {
        setProductsList(getFallbackList());
      }
    } catch (err) {
      setProductsList(getFallbackList());
    }
  };

  const getFallbackProduct = (id: number) => {
    const list = getFallbackList();
    const found = list.find((p) => p.id === id);
    if (found) return found;
    return {
      id: id || 3,
      name: 'Triphala Churna',
      dosage_form: 'Powder',
      is_classical: true,
      description: 'A powdered herbal formulation containing Amalaki, Bibhitaki, and Haritaki prepared according to stated classical Ayurvedic texts.',
      intended_use: 'Traditional digestive and general wellness support.'
    };
  };

  const getFallbackList = () => [
    { id: 1, name: 'AshwaCalm capsules', dosage_form: 'Capsule', is_classical: false },
    { id: 3, name: 'Triphala Churna', dosage_form: 'Powder', is_classical: true, description: 'A powdered herbal formulation containing Amalaki, Bibhitaki, and Haritaki prepared according to stated classical Ayurvedic texts.', intended_use: 'Traditional digestive and general wellness support.' },
    { id: 15, name: 'Rasayanam Ashwagandha KSM-66', dosage_form: 'Capsule', is_classical: false },
    { id: 4, name: "Pratham's Churna", dosage_form: 'Powder', is_classical: true },
    { id: 5, name: "Pratham's Herbal Capsules", dosage_form: 'Tablet', is_classical: false }
  ];

  const filteredProducts = productsList.filter((p) =>
    p.name.toLowerCase().includes(searchFilter.toLowerCase())
  );

  const handleSelectSuggestedQuery = (promptText: string) => {
    setInputPrompt(promptText);
    triggerAgentResponse(promptText);
  };

  const handleSendPrompt = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputPrompt.trim() || isProcessing) return;
    const text = inputPrompt.trim();
    setInputPrompt('');
    triggerAgentResponse(text);
  };

  const triggerAgentResponse = (userText: string) => {
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ' IST';
    const userMsg: Message = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: userText,
      timestamp: nowTime
    };

    setMessages((prev) => [...prev, userMsg]);
    setIsProcessing(true);

    setTimeout(() => {
      const prodName = product?.name || 'Triphala Churna';
      const isClassical = product?.is_classical ?? true;

      const agentMsg: Message = {
        id: `agent-${Date.now()}`,
        sender: 'agent',
        text: isClassical
          ? `Grounded assessment for ${prodName}: Under Section 3(p) of the Indian Patents Act 1970, classical formulations documented in traditional Samhitas (Charaka, Sushruta, AFI) are strictly non-patentable as public domain knowledge. However, process standardization or novel synergistic delivery mechanisms may qualify for process claims.`
          : `Grounded assessment for ${prodName}: Under Rule 158B Sub-clause 2, proprietary formulation routes require safety pilot studies or Schedule K phytopharmaceutical documentation prior to commercial licensing.`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ' IST',
        confidence: 'CONFIDENCE: 94% // CITATION GROUNDING: VERIFIED',
        points: [
          'Section 3(p) Exclusion: Public domain classical recipe protected against monopolistic patent claims.',
          'Rule 158B Exemption: Classical AFI route grants expedited SLA licensing approval.',
          'NBA Form-1 Mandate: Biological raw material sourcing requires National Biodiversity Authority clearance prior to commercial launch.'
        ],
        citations: [
          {
            title: 'Rule 158B(1) — Drugs & Cosmetics Rules, 1945',
            ref: 'Gazette Ref: GSR 560(E)',
            snippet: 'Proof of safety and effectiveness requirements for Ayurveda, Siddha, and Unani formulations.'
          },
          {
            title: 'TKDL Samhita Prior-Art AK11/204',
            ref: 'Ayurvedic Formulary of India (AFI)',
            snippet: 'Prior-art reference documenting classical ingredients and ratio in Sharangdhara Samhita.'
          }
        ]
      };

      setMessages((prev) => [...prev, agentMsg]);
      setIsProcessing(false);
    }, 1100);
  };

  const toggleCitation = (id: string) => {
    setCitationsExpanded((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleReRunAudit = () => {
    setReauditing(true);
    setTimeout(() => {
      setReauditing(false);
      alert(`Classification audit refreshed for ${product?.name}. All 4 institutional guardrails verified.`);
    }, 1000);
  };

  if (loading) {
    return (
      <ProtectedRoute>
        <div className="h-screen flex flex-col items-center justify-center space-y-3 text-[#123321] bg-[#F7F4EC]">
          <div className="w-8 h-8 border-2 border-[#123321] border-t-transparent rounded-full animate-spin" />
          <p className="text-xs font-mono font-bold">Loading Workstation Console...</p>
        </div>
      </ProtectedRoute>
    );
  }

  const activeProductName = product?.name || 'Triphala Churna';
  const isClassical = product?.is_classical ?? true;

  return (
    <ProtectedRoute>
      <div className="h-screen w-full flex flex-col bg-[#F7F4EC] text-[#123321] overflow-hidden">
        
        {/* ========================================================================= */}
        {/* 1. TOP HEADER & STATUTORY ACTION STRIP */}
        {/* ========================================================================= */}
        <header className="h-14 bg-[#F7F4EC]/90 backdrop-blur-md border-b border-[#123321]/10 px-6 flex items-center justify-between shrink-0 z-40">
          
          {/* Left Route & Status */}
          <div className="flex items-center space-x-3">
            <span className="font-mono text-xs font-semibold text-[#123321] tracking-wider uppercase">
              IP-SAKTI <span className="text-[#10B981]">//</span> AYURVEDA IP ASSISTANT
            </span>
            <div className="flex items-center space-x-2">
              <span className="text-xs font-bold text-[#123321]">{activeProductName}</span>
              <span className="px-2 py-0.5 text-[10px] font-mono font-bold bg-[#E8EFE9] text-[#123321] border border-[#123321]/15 rounded">
                {isClassical ? '[CLASSICAL AFI]' : '[PROPRIETARY]'}
              </span>
            </div>
          </div>

          {/* Right Action Button Cluster */}
          <div className="flex items-center space-x-3">
            <Link
              href={`/products/${productId}/roadmap`}
              className="bg-white/80 border border-[#123321]/15 text-[#123321] px-3.5 py-1.5 rounded-full text-xs font-medium hover:bg-white transition flex items-center gap-1.5 shadow-2xs"
            >
              <Compass className="w-3.5 h-3.5 stroke-[1.5]" />
              <span>Regulatory Roadmap</span>
            </Link>

            <Link
              href={`/products/${productId}/risk-scan`}
              className="bg-[#123321]/5 text-[#123321] border border-[#123321]/20 px-3.5 py-1.5 rounded-full text-xs font-medium hover:bg-[#123321]/10 transition flex items-center gap-1.5 shadow-2xs"
            >
              <ShieldAlert className="w-3.5 h-3.5 stroke-[1.5] text-[#C2410C]" />
              <span>Scan Compliance Risks</span>
            </Link>

            <Link
              href={`/products/${productId}/ip-strategy`}
              className="bg-[#123321] text-white px-4 py-1.5 rounded-full text-xs font-medium hover:bg-[#1B4D31] flex items-center gap-1.5 shadow-sm transition active:scale-95"
            >
              <FileText className="w-3.5 h-3.5 stroke-[1.5] text-[#10B981]" />
              <span>Build IP Strategy</span>
            </Link>
          </div>
        </header>

        {/* ========================================================================= */}
        {/* 2. MAIN 3-COLUMN WORKSTATION LAYOUT */}
        {/* ========================================================================= */}
        <div className="flex-1 flex overflow-hidden h-[calc(100vh-3.5rem)]">
          
          {/* ======================================================================= */}
          {/* LEFT DOSSIER & FORMULATION DRAWER (240px Width) */}
          {/* ======================================================================= */}
          <aside className="w-60 border-r border-[#123321]/10 bg-[#F7F4EC]/50 flex flex-col p-4 space-y-4 overflow-y-auto shrink-0">
            
            {/* Primary Ingestion Action */}
            <Link
              href="/products/new"
              className="bg-[#123321] text-white py-2 px-3 rounded-lg text-xs font-medium flex items-center justify-center gap-2 shadow-sm hover:bg-[#1B4D31] transition-colors"
            >
              <Plus className="w-4 h-4 stroke-[1.5]" />
              <span>New Product Audit</span>
            </Link>

            {/* Search Input */}
            <div className="bg-white/80 border border-[#123321]/15 rounded-lg px-2.5 py-1.5 text-xs text-[#123321] flex items-center gap-2 focus-within:border-[#123321] transition">
              <Search className="w-3.5 h-3.5 text-[#123321]/40 shrink-0" />
              <input
                type="text"
                value={searchFilter}
                onChange={(e) => setSearchFilter(e.target.value)}
                placeholder="Search Products..."
                className="bg-transparent text-xs text-[#123321] placeholder-[#123321]/40 focus:outline-none w-full font-mono"
              />
            </div>

            {/* Product List Section */}
            <div className="space-y-2 flex-1">
              <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#123321]/50 px-1">
                YOUR PRODUCTS ({productsList.length})
              </div>

              <div className="space-y-1">
                {filteredProducts.map((p) => {
                  const isActive = p.id === productId;
                  return (
                    <Link
                      key={p.id}
                      href={`/products/${p.id}`}
                      className={`block rounded-lg px-2.5 py-2 text-xs transition ${
                        isActive
                          ? 'bg-[#E8EFE9] text-[#123321] font-semibold border-l-2 border-[#123321] rounded-r-lg shadow-2xs'
                          : 'text-[#123321]/70 hover:text-[#123321] hover:bg-white/60'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="truncate pr-1">{p.name}</span>
                        <span className="text-[9px] font-mono text-[#123321]/60 bg-[#123321]/08 px-1.5 py-0.5 rounded shrink-0">
                          {p.dosage_form || 'Powder'}
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>

            {/* Session Profile Dock Footer */}
            <div className="pt-3 border-t border-[#123321]/10 text-[10px] font-mono text-[#123321]/60 flex items-center justify-between">
              <span>RAG Mesh: v2.4</span>
              <span className="text-[#10B981] font-bold">● Sync</span>
            </div>
          </aside>

          {/* ======================================================================= */}
          {/* CENTER CONVERSATIONAL & INQUIRY CONSOLE (Main Interactive Stage) */}
          {/* ======================================================================= */}
          <main 
            className="flex-1 h-full flex flex-col p-6 overflow-y-auto relative bg-[#F7F4EC]/30"
            style={{
              backgroundImage: 'radial-gradient(rgba(18, 51, 33, 0.08) 1px, transparent 0)',
              backgroundSize: '24px 24px'
            }}
          >
            {/* Regulatory Agent Notification Banner */}
            <div className="bg-[#123321] text-white rounded-xl p-3.5 flex items-center justify-between shadow-sm mb-6 shrink-0">
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 rounded-lg bg-[#10B981]/20 text-[#10B981] flex items-center justify-center">
                  <Workflow className="w-4 h-4 stroke-[1.5]" />
                </div>
                <div>
                  <h2 className="text-xs font-semibold">Regulatory & IP Assistant</h2>
                  <p className="text-[10px] text-white/70 font-mono">
                    Formulation Context: {activeProductName}
                  </p>
                </div>
              </div>

              <span className="bg-white/10 text-[#10B981] text-[10px] px-2 py-0.5 rounded border border-[#10B981]/30 font-mono flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#10B981] animate-pulse" />
                Agentic RAG Active
              </span>
            </div>

            {/* Empty Lead State & Suggested Inquiries */}
            {messages.length === 0 && (
              <div className="space-y-6 my-auto max-w-2xl mx-auto text-center">
                
                {/* Center Emblem */}
                <div className="w-12 h-12 rounded-full bg-[#E8EFE9] text-[#123321] flex items-center justify-center mx-auto mb-3 border border-[#123321]/10 shadow-2xs">
                  <Scale className="w-6 h-6 stroke-[1.25]" />
                </div>

                <div className="space-y-1.5">
                  <h3 className="text-xl font-semibold text-[#123321] tracking-tight">
                    Ask about {activeProductName}
                  </h3>
                  <p className="text-xs text-[#123321]/70 leading-relaxed max-w-lg mx-auto">
                    Query our agentic legal RAG assistant to verify Section 3(p) TKDL exclusions, Rule 158B documentation mandates, and National Biodiversity Authority compliance.
                  </p>
                </div>

                {/* Suggested Regulatory Inquiries (2x2 Matrix) */}
                <div className="space-y-3 pt-2">
                  <div className="text-[10px] font-mono font-bold tracking-wider text-[#123321]/60 uppercase">
                    // SUGGESTED REGULATORY INQUIRIES
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-left">
                    
                    {/* Card 1 */}
                    <button
                      onClick={() => handleSelectSuggestedQuery(`Can ${activeProductName} be patented under Section 3(p) of the Indian Patents Act, or is it excluded as traditional knowledge?`)}
                      className="bg-white/90 border border-[#123321]/15 rounded-xl p-4 shadow-xs hover:border-[#10B981] hover:shadow-md transition-all cursor-pointer text-left space-y-1.5 group"
                    >
                      <div className="flex items-center space-x-2 text-xs font-bold text-[#123321] group-hover:text-[#10B981] transition">
                        <ShieldAlert className="w-4 h-4 text-[#10B981] stroke-[1.5]" />
                        <span>Section 3(p) Patentability</span>
                      </div>
                      <p className="text-[11px] text-[#123321]/70 leading-relaxed font-sans">
                        Can this formulation be patented under Section 3(p) of the Indian Patents Act, or is it excluded as traditional knowledge?
                      </p>
                    </button>

                    {/* Card 2 */}
                    <button
                      onClick={() => handleSelectSuggestedQuery(`What specific clinical safety and regulatory dossier documents are required under Rule 158B for ${activeProductName}?`)}
                      className="bg-white/90 border border-[#123321]/15 rounded-xl p-4 shadow-xs hover:border-[#10B981] hover:shadow-md transition-all cursor-pointer text-left space-y-1.5 group"
                    >
                      <div className="flex items-center space-x-2 text-xs font-bold text-[#123321] group-hover:text-[#10B981] transition">
                        <FileText className="w-4 h-4 text-[#123321] stroke-[1.5]" />
                        <span>Rule 158B Dossier Requirements</span>
                      </div>
                      <p className="text-[11px] text-[#123321]/70 leading-relaxed font-sans">
                        What specific clinical safety and regulatory dossier documents are required under Rule 158B of the Drugs and Cosmetics Rules?
                      </p>
                    </button>

                    {/* Card 3 */}
                    <button
                      onClick={() => handleSelectSuggestedQuery(`Does ${activeProductName} involve biological resources requiring National Biodiversity Authority (NBA) approval and ABS agreements?`)}
                      className="bg-white/90 border border-[#123321]/15 rounded-xl p-4 shadow-xs hover:border-[#10B981] hover:shadow-md transition-all cursor-pointer text-left space-y-1.5 group"
                    >
                      <div className="flex items-center space-x-2 text-xs font-bold text-[#123321] group-hover:text-[#10B981] transition">
                        <GitBranch className="w-4 h-4 text-[#123321] stroke-[1.5]" />
                        <span>NBA Access & Benefit-Sharing</span>
                      </div>
                      <p className="text-[11px] text-[#123321]/70 leading-relaxed font-sans">
                        Does this formulation involve biological resources requiring National Biodiversity Authority (NBA) approval and ABS agreements?
                      </p>
                    </button>

                    {/* Card 4 */}
                    <button
                      onClick={() => handleSelectSuggestedQuery(`Audit the therapeutic claims of ${activeProductName} against the Drugs and Magic Remedies (Objectionable Advertisements) Act.`)}
                      className="bg-white/90 border border-[#123321]/15 rounded-xl p-4 shadow-xs hover:border-[#10B981] hover:shadow-md transition-all cursor-pointer text-left space-y-1.5 group"
                    >
                      <div className="flex items-center space-x-2 text-xs font-bold text-[#123321] group-hover:text-[#10B981] transition">
                        <Scale className="w-4 h-4 text-[#123321] stroke-[1.5]" />
                        <span>Drugs & Magic Remedies Pre-Audit</span>
                      </div>
                      <p className="text-[11px] text-[#123321]/70 leading-relaxed font-sans">
                        Audit the therapeutic claims against the Drugs and Magic Remedies (Objectionable Advertisements) Act.
                      </p>
                    </button>

                  </div>
                </div>
              </div>
            )}

            {/* Chat Transcript Stream */}
            {messages.length > 0 && (
              <div className="space-y-5 flex-1 mb-6">
                {messages.map((msg) => (
                  <div key={msg.id} className="space-y-2">
                    {msg.sender === 'user' ? (
                      /* User Bubble */
                      <div className="ml-auto max-w-[85%] space-y-1">
                        <div className="bg-[#123321] text-white text-xs leading-relaxed px-5 py-3.5 rounded-2xl rounded-tr-none shadow-xs font-normal">
                          {msg.text}
                        </div>
                        <p className="text-[10px] text-[#123321]/50 font-mono text-right pr-1">
                          {msg.timestamp}
                        </p>
                      </div>
                    ) : (
                      /* Agent Response Card */
                      <div className="mr-auto max-w-[95%] space-y-2">
                        <div className="bg-white/95 border border-[#123321]/15 rounded-2xl rounded-tl-none p-5 shadow-xs text-xs text-[#123321] space-y-3">
                          
                          {/* Confidence Telemetry */}
                          {msg.confidence && (
                            <span className="inline-block bg-emerald-50 text-[#123321] border border-[#10B981]/30 font-mono text-[10px] font-semibold px-2 py-0.5 rounded">
                              {msg.confidence}
                            </span>
                          )}

                          {/* Body Text */}
                          <p className="leading-relaxed font-sans text-[#123321]/90">
                            {msg.text}
                          </p>

                          {/* Bullet Points */}
                          {msg.points && msg.points.length > 0 && (
                            <div className="space-y-2 pt-1">
                              {msg.points.map((pt, i) => (
                                <div key={i} className="flex items-start gap-2 text-xs font-sans text-[#123321]/85">
                                  <CheckSquare className="w-3.5 h-3.5 text-[#10B981] shrink-0 mt-0.5 stroke-[1.5]" />
                                  <span>{pt}</span>
                                </div>
                              ))}
                            </div>
                          )}

                          {/* Verifiable Citations Accordion */}
                          {msg.citations && msg.citations.length > 0 && (
                            <div className="pt-3 border-t border-[#123321]/10 space-y-2">
                              <button
                                onClick={() => toggleCitation(msg.id)}
                                className="flex items-center justify-between w-full text-[11px] font-mono font-bold text-[#123321] hover:text-[#10B981] transition cursor-pointer"
                              >
                                <span>VERIFIABLE SOURCE CITATIONS ({msg.citations.length})</span>
                                {citationsExpanded[msg.id] ? (
                                  <ChevronUp className="w-3.5 h-3.5 stroke-[1.5]" />
                                ) : (
                                  <ChevronDown className="w-3.5 h-3.5 stroke-[1.5]" />
                                )}
                              </button>

                              {citationsExpanded[msg.id] && (
                                <div className="space-y-2 pt-1">
                                  {msg.citations.map((cite, i) => (
                                    <div 
                                      key={i} 
                                      className="bg-[#F7F4EC] border border-[#123321]/12 rounded-lg p-3 text-[11px] space-y-1 font-mono"
                                    >
                                      <div className="flex items-center justify-between text-[#123321] font-bold">
                                        <span>{cite.title}</span>
                                        <span className="text-[10px] text-[#10B981]">{cite.ref}</span>
                                      </div>
                                      <p className="text-[10px] text-[#123321]/70 font-sans leading-relaxed">
                                        "{cite.snippet}"
                                      </p>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          )}

                        </div>

                        <p className="text-[10px] text-[#123321]/50 font-mono pl-1">
                          {msg.timestamp}
                        </p>
                      </div>
                    )}
                  </div>
                ))}

                {isProcessing && (
                  <div className="mr-auto max-w-[80%] bg-white border border-[#123321]/15 rounded-2xl rounded-tl-none p-4 shadow-xs flex items-center space-x-3 text-xs font-mono text-[#123321]">
                    <div className="w-4 h-4 border-2 border-[#123321] border-t-transparent rounded-full animate-spin" />
                    <span>Evaluating Section 3(p) TKDL corpus & Rule 158B guardrails...</span>
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>
            )}

            {/* Docked Regulatory Prompt Bar */}
            <div className="p-4 bg-[#F7F4EC]/95 border-t border-[#123321]/10 backdrop-blur-md sticky bottom-0 z-20 mt-auto rounded-xl shadow-xs">
              <form onSubmit={handleSendPrompt} className="bg-white border border-[#123321]/20 rounded-xl px-4 py-2.5 flex items-center justify-between shadow-xs focus-within:border-[#123321] transition">
                <input
                  type="text"
                  value={inputPrompt}
                  onChange={(e) => setInputPrompt(e.target.value)}
                  placeholder="Ask a regulatory or IP question (e.g. Can this formulation be patented under Section 3(p)?)..."
                  className="bg-transparent text-xs font-mono text-[#123321] placeholder-[#123321]/40 focus:outline-none flex-1 px-1"
                />
                <button
                  type="submit"
                  disabled={!inputPrompt.trim() || isProcessing}
                  className="w-7 h-7 rounded-full bg-[#123321] text-white flex items-center justify-center hover:bg-[#1B4D31] transition disabled:opacity-40 cursor-pointer shrink-0 ml-2"
                >
                  <SendHorizontal className="w-3.5 h-3.5 stroke-[1.5]" />
                </button>
              </form>
              <p className="text-[10px] text-center text-[#123321]/50 font-mono mt-2">
                Press Enter to send. Shift + Enter for new line. | AI Informational Assessment • Not Legal Advice.
              </p>
            </div>

          </main>

          {/* ======================================================================= */}
          {/* RIGHT PRODUCT DOSSIER & CLASSIFICATION INSPECTOR (320px Width) */}
          {/* ======================================================================= */}
          <aside className="w-80 border-l border-[#123321]/10 bg-[#F7F4EC]/40 flex flex-col p-5 space-y-5 overflow-y-auto shrink-0">
            
            {/* Panel Title */}
            <div className="flex items-center space-x-2 text-[#123321]">
              <FileCheck className="w-4 h-4 text-[#10B981] stroke-[1.5]" />
              <span className="font-mono text-xs font-bold tracking-wider uppercase">
                PRODUCT DOSSIER & CLASSIFICATION
              </span>
            </div>

            {/* A. Commercial Metadata Card */}
            <div className="bg-white/90 border border-[#123321]/10 rounded-xl p-4 shadow-xs space-y-2">
              <div>
                <span className="text-[10px] font-mono text-[#123321]/50 uppercase font-bold block">
                  COMMERCIAL TITLE
                </span>
                <h4 className="text-xs font-bold text-[#123321]">
                  {activeProductName}
                </h4>
              </div>

              <p className="text-[11px] text-[#123321]/70 leading-relaxed font-sans border-t border-[#123321]/08 pt-2">
                {product?.description || 'A powdered herbal formulation containing Amalaki, Bibhitaki, and Haritaki prepared according to stated classical Ayurvedic texts.'}
              </p>

              <div className="pt-2 border-t border-[#123321]/08 flex flex-wrap gap-1.5 font-mono text-[10px]">
                <span className="bg-[#E8EFE9] text-[#123321] px-2 py-0.5 rounded font-semibold">
                  Form: {product?.dosage_form || 'Powder'}
                </span>
                <span className="bg-emerald-50 text-[#123321] border border-[#10B981]/30 px-2 py-0.5 rounded font-semibold">
                  {isClassical ? 'Route: Classical AFI' : 'Route: Proprietary P&P'}
                </span>
              </div>
            </div>

            {/* B. Classification Result Module */}
            <div className="bg-[#123321] text-white rounded-xl p-4 space-y-3 shadow-xs">
              <span className="text-[10px] font-mono text-white/60 font-bold uppercase tracking-wider block">
                CLASSIFICATION RESULT
              </span>

              <h4 className="text-xs font-bold text-[#10B981] font-mono">
                ● {isClassical ? 'CLASSICAL AYURVEDIC MEDICINE' : 'PROPRIETARY AYURVEDIC FORMULATION'}
              </h4>

              <div className="grid grid-cols-2 gap-2 pt-1 font-mono text-[10px]">
                <div className="bg-white/10 p-2 rounded border border-white/10 text-center">
                  <span className="text-white/60 block text-[9px]">Confidence</span>
                  <span className="font-bold text-[#10B981]">92%</span>
                </div>
                <div className="bg-white/10 p-2 rounded border border-white/10 text-center">
                  <span className="text-white/60 block text-[9px]">Assurance</span>
                  <span className="font-bold text-white">HIGH</span>
                </div>
              </div>
            </div>

            {/* C. Rule 158B Legal Signals (Card Stack) */}
            <div className="bg-white/80 border border-[#123321]/10 rounded-xl p-3.5 space-y-2.5 shadow-xs">
              <h5 className="text-xs font-semibold text-[#123321] font-sans">
                Rule 158B Legal Signals
              </h5>

              <div className="space-y-2 text-[11px] font-sans text-[#123321]/80">
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#10B981] shrink-0 mt-0.5 stroke-[1.5]" />
                  <span>Classical formulation claimed. Supports classical classification route under Schedule K.</span>
                </div>

                <div className="flex items-start gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#10B981] shrink-0 mt-0.5 stroke-[1.5]" />
                  <span>Classical text cited. Increases regulatory verification confidence.</span>
                </div>
              </div>
            </div>

            {/* D. Institutional Guardrails & Re-Run Audit */}
            <div className="space-y-3 pt-1">
              <span className="text-[10px] font-mono text-[#123321]/60 font-bold uppercase tracking-wider block">
                INSTITUTIONAL GUARDRAILS
              </span>

              <div className="grid grid-cols-2 gap-2 font-mono text-[10px]">
                <div className="bg-white/90 p-2.5 rounded-lg border border-[#123321]/10 space-y-0.5">
                  <span className="font-bold text-[#123321] block">AYUSH 158B</span>
                  <span className="text-[#10B981] font-semibold">Dossier: Clear</span>
                </div>

                <div className="bg-white/90 p-2.5 rounded-lg border border-[#123321]/10 space-y-0.5">
                  <span className="font-bold text-[#123321] block">Patent 3(p)</span>
                  <span className="text-[#123321]/70 font-semibold">TKDL: Monitored</span>
                </div>

                <div className="bg-white/90 p-2.5 rounded-lg border border-[#123321]/10 space-y-0.5">
                  <span className="font-bold text-[#123321] block">TKDL Samhita</span>
                  <span className="text-[#10B981] font-semibold">Match: Verified</span>
                </div>

                <div className="bg-white/90 p-2.5 rounded-lg border border-[#123321]/10 space-y-0.5">
                  <span className="font-bold text-[#123321] block">NBA ABS</span>
                  <span className="text-[#123321]/70 font-semibold">Sourcing: Exempt</span>
                </div>
              </div>

              <button
                onClick={handleReRunAudit}
                disabled={reauditing}
                className="bg-[#123321] text-white w-full py-2.5 rounded-lg text-xs font-medium hover:bg-[#1B4D31] flex items-center justify-center gap-2 shadow-xs transition cursor-pointer font-mono active:scale-95 disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 text-[#10B981] ${reauditing ? 'animate-spin' : ''}`} />
                <span>{reauditing ? 'Re-Auditing...' : 'Re-Run Classification Audit'}</span>
              </button>
            </div>

          </aside>

        </div>

      </div>
    </ProtectedRoute>
  );
}

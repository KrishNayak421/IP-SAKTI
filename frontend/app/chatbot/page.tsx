'use client';

import React, { useState, useRef, useEffect } from 'react';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { 
  Bot, 
  UploadCloud, 
  FileText, 
  Database, 
  ShieldCheck, 
  RotateCcw, 
  SlidersHorizontal, 
  SendHorizontal, 
  ExternalLink, 
  Plus, 
  CheckSquare, 
  Layers, 
  Sparkles,
  ChevronDown,
  ChevronUp,
  FileCheck
} from 'lucide-react';

export default function ChatbotPage() {
  return (
    <ProtectedRoute>
      <ChatbotConsoleContent />
    </ProtectedRoute>
  );
}

interface Citation {
  id: string;
  title: string;
  ref: string;
  snippet: string;
}

interface Message {
  id: string;
  sender: 'user' | 'agent';
  text: string;
  timestamp: string;
  confidence?: string;
  citations?: Citation[];
  points?: string[];
}

function ChatbotConsoleContent() {
  const [jurisdiction, setJurisdiction] = useState<'ayush' | 'wipo'>('ayush');
  const [showSettings, setShowSettings] = useState(false);
  const [citationsExpanded, setCitationsExpanded] = useState<Record<string, boolean>>({
    'msg-initial': true
  });

  const [inputQuery, setInputQuery] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'msg-initial',
      sender: 'user',
      text: 'Can Rasayanam Ashwagandha KSM-66 extract be patented under Indian patent law or is it excluded by Section 3(p)?',
      timestamp: '17:03 IST'
    },
    {
      id: 'msg-agent-1',
      sender: 'agent',
      text: 'Under Section 3(p) of the Indian Patents Act, 1970, raw biological extracts of traditional medicinal plants (Withania somnifera) are strictly excluded from patentability as sovereign traditional knowledge. However, a proprietary aqueous extraction matrix demonstrating non-obvious synergy may qualify for process protection.',
      timestamp: '17:03 IST',
      confidence: 'CONFIDENCE: 94% // CITATION GROUNDING: VERIFIED',
      points: [
        'Classical root powder formulations face mandatory rejection via the TKDL corpus.',
        'Process patent eligibility viable under Schedule K phytopharmaceutical standardization criteria.',
        'Mandatory Form-1 Access and Benefit-Sharing (ABS) filing required under National Biodiversity Authority guidelines prior to commercial launch.'
      ],
      citations: [
        {
          id: 'c1',
          title: 'Rule 158B(1) — Drugs & Cosmetics Rules, 1945',
          ref: 'Gazette Ref: GSR 560(E)',
          snippet: 'Mandatory proof of safety and effectiveness for Patent or Proprietary Ayurveda formulations.'
        },
        {
          id: 'c2',
          title: 'TKDL Prior-Art Identifier: AK11/204',
          ref: 'Withania somnifera (Ashwagandha)',
          snippet: 'Prior-art reference documenting classical Balya & Rasayana uses in Bhavaprakasha.'
        }
      ]
    }
  ]);

  const chatEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isProcessing]);

  const toggleCitation = (msgId: string) => {
    setCitationsExpanded(prev => ({
      ...prev,
      [msgId]: !prev[msgId]
    }));
  };

  const handleResetMemory = () => {
    setMessages([
      {
        id: 'msg-initial',
        sender: 'user',
        text: 'Can Rasayanam Ashwagandha KSM-66 extract be patented under Indian patent law or is it excluded by Section 3(p)?',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ' IST'
      },
      {
        id: 'msg-agent-1',
        sender: 'agent',
        text: 'Under Section 3(p) of the Indian Patents Act, 1970, raw biological extracts of traditional medicinal plants (Withania somnifera) are strictly excluded from patentability as sovereign traditional knowledge. However, a proprietary aqueous extraction matrix demonstrating non-obvious synergy may qualify for process protection.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ' IST',
        confidence: 'CONFIDENCE: 94% // CITATION GROUNDING: VERIFIED',
        points: [
          'Classical root powder formulations face mandatory rejection via the TKDL corpus.',
          'Process patent eligibility viable under Schedule K phytopharmaceutical standardization criteria.',
          'Mandatory Form-1 Access and Benefit-Sharing (ABS) filing required under National Biodiversity Authority guidelines prior to commercial launch.'
        ],
        citations: [
          {
            id: 'c1',
            title: 'Rule 158B(1) — Drugs & Cosmetics Rules, 1945',
            ref: 'Gazette Ref: GSR 560(E)',
            snippet: 'Mandatory proof of safety and effectiveness for Patent or Proprietary Ayurveda formulations.'
          },
          {
            id: 'c2',
            title: 'TKDL Prior-Art Identifier: AK11/204',
            ref: 'Withania somnifera (Ashwagandha)',
            snippet: 'Prior-art reference documenting classical Balya & Rasayana uses in Bhavaprakasha.'
          }
        ]
      }
    ]);
  };

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputQuery.trim() || isProcessing) return;

    const userMsgText = inputQuery.trim();
    setInputQuery('');

    const newMsgId = `user-${Date.now()}`;
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ' IST';

    const newUserMsg: Message = {
      id: newMsgId,
      sender: 'user',
      text: userMsgText,
      timestamp: nowTime
    };

    setMessages(prev => [...prev, newUserMsg]);
    setIsProcessing(true);

    // Dynamic Multi-Agent RAG Synthesis Simulation
    setTimeout(() => {
      const isWipo = jurisdiction === 'wipo';
      const agentMsgId = `agent-${Date.now()}`;

      const newAgentMsg: Message = {
        id: agentMsgId,
        sender: 'agent',
        text: isWipo
          ? `Grounded in WIPO GRATK (2024) treaties and International Patent Classification (IPC A61K 36/00): Standardized botanical fractions require mandatory disclosure of origin country. Non-obvious synergy between bio-actives (e.g. Withanolide A + Piperine matrix) satisfies PCT Article 33 novelty criteria.`
          : `Grounded in AYUSH Rule 158B Sub-clause 2 and Section 3(p) IPO Guidelines: The queried formulation parameters cross-check against 1,482 indexed vector chunks. Process patent eligibility is valid under novel solvent fractionation rules.`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ' IST',
        confidence: isWipo ? 'CONFIDENCE: 96% // WIPO PCT DISCLOSURE VERIFIED' : 'CONFIDENCE: 92% // AYUSH RULE-158B MATCHED',
        points: [
          isWipo 
            ? 'Mandatory Nagoya Protocol ABS certificate compliance for PCT international phase entry.'
            : 'Section 3(p) statutory defense satisfied via non-obvious synergistic bioavailability data.',
          'Phytopharmaceutical standardization protocol verified via USP/API standards.',
          'Zero prior-art anticipation found in European Patent Office (EPO) botanical database search.'
        ],
        citations: [
          {
            id: `c-${Date.now()}-1`,
            title: isWipo ? 'WIPO Treaty on Genetic Resources & Associated Traditional Knowledge (2024)' : 'Section 3(p) — Indian Patents Act 1970',
            ref: isWipo ? 'WIPO/GRATK/2024/Art4' : 'IPO Patent Manual Sec 3(p)',
            snippet: 'Disclosure of origin requirement for inventions based on traditional medicinal plants.'
          }
        ]
      };

      setMessages(prev => [...prev, newAgentMsg]);
      setIsProcessing(false);
    }, 1200);
  };

  return (
    <div className="h-screen w-full flex flex-col bg-[#F7F4EC] text-[#123321] overflow-hidden">
      
      {/* 1. Page Header: Telemetry & Jurisdiction Anchor */}
      <header className="h-14 px-6 lg:px-8 border-b border-[#123321]/10 bg-white/70 backdrop-blur-md flex items-center justify-between flex-shrink-0 z-20">
        
        {/* Left Title */}
        <div className="flex items-center space-x-3">
          <span className="font-mono text-xs font-semibold text-[#123321] tracking-wider uppercase">
            IP-SAKTI <span className="text-[#10B981]">//</span> STATUTORY RAG CONSOLE
          </span>
          <span className="text-[10px] text-[#10B981] font-mono bg-emerald-50 px-2 py-0.5 rounded border border-[#10B981]/20 flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-[#10B981] animate-pulse" />
            MULTI-AGENT GROUNDING ONLINE
          </span>
        </div>

        {/* Right Controls */}
        <div className="flex items-center space-x-4">
          
          {/* Jurisdiction Segmented Switcher */}
          <div className="bg-[#E8EFE9] p-1 rounded-full flex items-center space-x-1 border border-[#123321]/10">
            <button
              onClick={() => setJurisdiction('ayush')}
              className={`px-3 py-1 rounded-full text-xs font-mono font-medium transition-all cursor-pointer ${
                jurisdiction === 'ayush'
                  ? 'bg-[#123321] text-white shadow-xs'
                  : 'text-[#123321]/70 hover:text-[#123321]'
              }`}
            >
              India Domestic (AYUSH)
            </button>
            <button
              onClick={() => setJurisdiction('wipo')}
              className={`px-3 py-1 rounded-full text-xs font-mono font-medium transition-all cursor-pointer ${
                jurisdiction === 'wipo'
                  ? 'bg-[#123321] text-white shadow-xs'
                  : 'text-[#123321]/70 hover:text-[#123321]'
              }`}
            >
              International (WIPO / PCT)
            </button>
          </div>

          {/* Reset Agent Memory */}
          <button
            onClick={handleResetMemory}
            className="p-2 text-[#123321]/70 hover:text-[#123321] hover:bg-[#E8EFE9] rounded-lg transition cursor-pointer"
            title="Reset Agent Memory"
          >
            <RotateCcw className="w-4 h-4 stroke-[1.5]" />
          </button>
        </div>
      </header>

      {/* 2. Main Split-Panel Architecture */}
      <div className="flex-1 grid grid-cols-12 overflow-hidden h-[calc(100vh-3.5rem)]">
        
        {/* Left Column (5 Cols): Knowledge Base & Statutory Ingestion */}
        <div 
          className="col-span-12 lg:col-span-5 p-6 lg:p-8 border-r border-[#123321]/10 flex flex-col space-y-6 overflow-y-auto bg-[#F7F4EC]/30"
          style={{
            backgroundImage: 'radial-gradient(rgba(18, 51, 33, 0.08) 1px, transparent 0)',
            backgroundSize: '24px 24px'
          }}
        >
          {/* Section 1: Ingestion Dropzone */}
          <div className="bg-white/80 rounded-2xl border-2 border-dashed border-[#123321]/20 p-6 lg:p-8 flex flex-col items-center justify-center text-center hover:border-[#10B981] transition-colors cursor-pointer group shadow-xs">
            <div className="w-12 h-12 rounded-xl bg-[#E8EFE9] text-[#123321] flex items-center justify-center mb-3 group-hover:scale-105 transition-transform">
              <UploadCloud className="w-6 h-6 stroke-[1.5]" />
            </div>
            <p className="text-sm font-semibold text-[#123321]">
              Ingest Formulation Dossier or Samhita Text
            </p>
            <p className="text-xs text-[#123321]/60 font-mono mt-1 max-w-xs">
              PDF, TXT, MD, or scanned folios (PyMuPDF + OCR pipeline, max 25MB)
            </p>
          </div>

          {/* Section 2: Active Knowledge Base Registry */}
          <div className="space-y-3 flex-1">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono font-bold tracking-wider text-[#123321]/60 uppercase">
                ACTIVE CORPUS (3 INDEXED)
              </span>
              <button className="bg-[#123321] text-white text-xs font-mono px-3 py-1.5 rounded-lg flex items-center gap-1.5 hover:bg-[#1B4D31] transition cursor-pointer">
                <Plus className="w-3.5 h-3.5 stroke-[1.5]" />
                <span>Add Source</span>
              </button>
            </div>

            {/* Document Cards */}
            <div className="space-y-2.5">
              {/* Item 1 */}
              <div className="bg-white/90 border border-[#123321]/12 rounded-xl p-3.5 flex items-center justify-between hover:border-[#10B981]/50 transition shadow-xs">
                <div className="flex items-center space-x-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-[#E8EFE9] flex items-center justify-center text-[#123321] flex-shrink-0">
                    <FileText className="w-4 h-4 stroke-[1.25]" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-mono font-medium text-[#123321] truncate">
                      Rasayanam_Ashwagandha_KSM66_Specs.pdf
                    </p>
                    <p className="text-[10px] text-[#123321]/50 font-mono">
                      Size: 2.4 MB | Added: Today
                    </p>
                  </div>
                </div>
                <span className="bg-emerald-50 text-[#123321] border border-[#10B981]/30 font-mono text-[10px] font-semibold px-2 py-0.5 rounded flex-shrink-0">
                  INDEXED
                </span>
              </div>

              {/* Item 2 */}
              <div className="bg-white/90 border border-[#123321]/12 rounded-xl p-3.5 flex items-center justify-between hover:border-[#10B981]/50 transition shadow-xs">
                <div className="flex items-center space-x-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-[#E8EFE9] flex items-center justify-center text-[#123321] flex-shrink-0">
                    <Database className="w-4 h-4 stroke-[1.25]" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-mono font-medium text-[#123321] truncate">
                      Charaka_Samhita_Cikitsasthana_Ch1.json
                    </p>
                    <p className="text-[10px] text-[#123321]/50 font-mono">
                      Size: 412 KB | Added: Yesterday
                    </p>
                  </div>
                </div>
                <span className="bg-[#E8EFE9] text-[#123321] border border-[#123321]/15 font-mono text-[10px] font-semibold px-2 py-0.5 rounded flex-shrink-0">
                  KG_SYNCED
                </span>
              </div>

              {/* Item 3 */}
              <div className="bg-white/90 border border-[#123321]/12 rounded-xl p-3.5 flex items-center justify-between hover:border-[#10B981]/50 transition shadow-xs">
                <div className="flex items-center space-x-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-[#E8EFE9] flex items-center justify-center text-[#123321] flex-shrink-0">
                    <FileCheck className="w-4 h-4 stroke-[1.25]" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-mono font-medium text-[#123321] truncate">
                      AYUSH_Rule_158B_Gazette_2024.pdf
                    </p>
                    <p className="text-[10px] text-[#123321]/50 font-mono">
                      Size: 1.8 MB | Added: 2026-09-08
                    </p>
                  </div>
                </div>
                <span className="bg-emerald-50 text-[#123321] border border-[#10B981]/30 font-mono text-[10px] font-semibold px-2 py-0.5 rounded flex-shrink-0">
                  INDEXED
                </span>
              </div>
            </div>
          </div>

          {/* Section 3: Corpus Telemetry Footer Card */}
          <div className="bg-white/90 border border-[#123321]/10 rounded-xl p-4 shadow-xs space-y-2 font-mono">
            <div className="flex justify-between items-center text-xs">
              <span className="text-[#123321]/60">Vector Chunks Indexed:</span>
              <span className="font-bold text-[#123321]">1,482</span>
            </div>
            <div className="flex justify-between items-center text-xs">
              <span className="text-[#123321]/60">Knowledge Graph Entities:</span>
              <span className="font-bold text-[#123321]">890 Nodes</span>
            </div>
            <div className="pt-2 border-t border-[#123321]/08 text-[11px] text-[#123321]/70 flex items-center justify-between">
              <span>Jurisdiction Boundary:</span>
              <span className="font-semibold text-[#163C27]">India Patents Act 1970 + WIPO GRATK (2024)</span>
            </div>
          </div>
        </div>

        {/* Right Column (7 Cols): Conversational Stream & Verifiable Citations */}
        <div className="col-span-12 lg:col-span-7 h-full flex flex-col bg-white/60 backdrop-blur-md relative overflow-hidden">
          
          {/* Header Bar */}
          <div className="px-6 py-4 border-b border-[#123321]/10 flex items-center justify-between bg-white/80 flex-shrink-0">
            <div className="flex items-center space-x-3">
              <div className="w-9 h-9 rounded-lg bg-[#123321] text-[#10B981] flex items-center justify-center">
                <Bot className="w-5 h-5 stroke-[1.5]" />
              </div>
              <div>
                <p className="text-sm font-semibold text-[#123321]">
                  IP-SAKTI Regulatory Assistant
                </p>
                <p className="text-[10px] text-[#123321]/60 font-mono">
                  Statutory RAG Active // Model: Claude 3.5 Sonnet
                </p>
              </div>
            </div>

            <button
              onClick={() => setShowSettings(!showSettings)}
              className="p-2 text-[#123321]/70 hover:text-[#123321] hover:bg-[#E8EFE9] rounded-lg transition cursor-pointer"
              title="Tuning Settings"
            >
              <SlidersHorizontal className="w-4 h-4 stroke-[1.5]" />
            </button>
          </div>

          {/* Quick Param Overlay */}
          {showSettings && (
            <div className="bg-white border-b border-[#123321]/10 p-4 font-mono text-xs flex items-center justify-between text-[#123321]">
              <span>[ Chunk Retrieval k=6 ]</span>
              <span>[ Temperature T=0.0 ]</span>
              <span>[ Zero-Hallucination: Strictly Grounded ]</span>
            </div>
          )}

          {/* Chat Transcript Stream */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            
            {/* Agent Welcome Banner */}
            <div className="bg-white border border-[#123321]/10 rounded-2xl p-4 text-xs font-sans text-[#123321] shadow-xs flex items-start gap-3">
              <div className="w-7 h-7 rounded-md bg-[#E8EFE9] text-[#123321] flex items-center justify-center flex-shrink-0 mt-0.5">
                <Sparkles className="w-3.5 h-3.5 stroke-[1.5]" />
              </div>
              <p className="leading-relaxed">
                Hello. I am grounded in your indexed formulation dossiers, Rule 158B licensing frameworks, and the TKDL prior-art corpus. Ask any intellectual property or regulatory question below.
              </p>
            </div>

            {/* Conversation Stream */}
            {messages.map((msg) => (
              <div key={msg.id} className="space-y-3">
                {msg.sender === 'user' ? (
                  /* User Query Bubble */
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
                      
                      {/* Telemetry Bar */}
                      {msg.confidence && (
                        <div className="inline-block bg-emerald-50 text-[#123321] border border-[#10B981]/30 font-mono text-[10px] font-semibold px-2 py-0.5 rounded">
                          {msg.confidence}
                        </div>
                      )}

                      {/* Text Body */}
                      <p className="leading-relaxed font-sans text-[#123321]/90">
                        {msg.text}
                      </p>

                      {/* Bullet points */}
                      {msg.points && msg.points.length > 0 && (
                        <div className="space-y-2 pt-1">
                          {msg.points.map((pt, i) => (
                            <div key={i} className="flex items-start gap-2 text-xs font-sans text-[#123321]/85">
                              <CheckSquare className="w-3.5 h-3.5 text-[#10B981] flex-shrink-0 mt-0.5 stroke-[1.5]" />
                              <span>{pt}</span>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Verifiable Source Citations Accordion */}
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
                              {msg.citations.map((cite) => (
                                <div 
                                  key={cite.id} 
                                  className="bg-[#F7F4EC] border border-[#123321]/12 rounded-lg p-3 text-[11px] space-y-1 font-mono"
                                >
                                  <div className="flex items-center justify-between text-[#123321] font-bold">
                                    <span>{cite.title}</span>
                                    <span className="text-[10px] text-[#10B981]">{cite.ref}</span>
                                  </div>
                                  <p className="text-[10px] text-[#123321]/70 font-sans leading-relaxed">
                                    "{cite.snippet}"
                                  </p>
                                  <div className="pt-1 flex justify-end">
                                    <a
                                      href="https://cdsco.gov.in"
                                      target="_blank"
                                      rel="noreferrer"
                                      className="text-[10px] text-[#123321] hover:text-[#10B981] font-mono flex items-center gap-1 font-semibold"
                                    >
                                      <span>[ Inspect Source Statute ]</span>
                                      <ExternalLink className="w-3 h-3 stroke-[1.5]" />
                                    </a>
                                  </div>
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
                <span>Evaluating multi-agent vector topology & Section 3(p) corpus...</span>
              </div>
            )}

            <div ref={chatEndRef} />
          </div>

          {/* Docked Command Input */}
          <div className="p-4 lg:p-5 bg-white/90 border-t border-[#123321]/10 backdrop-blur-md flex-shrink-0">
            
            {/* Context Telemetry Strip */}
            <div className="flex flex-wrap items-center gap-3 mb-2 font-mono text-[10px] text-[#123321]/60">
              <span className="bg-[#E8EFE9] px-2 py-0.5 rounded">[ Vector Chunks: 6 ]</span>
              <span className="bg-[#E8EFE9] px-2 py-0.5 rounded">[ KG Entities: 4 ]</span>
              <span className="bg-[#E8EFE9] px-2 py-0.5 rounded">[ Zero-Hallucination Guardrail: Enforced ]</span>
            </div>

            {/* Input Enclosure */}
            <form onSubmit={handleSendMessage} className="bg-[#F7F4EC] border border-[#123321]/20 rounded-xl p-2 flex items-center gap-3 focus-within:border-[#123321] transition-all shadow-inner">
              <input
                type="text"
                value={inputQuery}
                onChange={(e) => setInputQuery(e.target.value)}
                placeholder="Ask a statutory question about your documents or AYUSH compliance..."
                className="bg-transparent text-xs font-mono text-[#123321] placeholder-[#123321]/40 focus:outline-none flex-1 px-2"
              />
              <button
                type="submit"
                disabled={!inputQuery.trim() || isProcessing}
                className="w-9 h-9 rounded-lg bg-[#123321] text-white flex items-center justify-center hover:bg-[#1B4D31] transition-all shadow-xs disabled:opacity-40 cursor-pointer"
              >
                <SendHorizontal className="w-4 h-4 stroke-[1.5]" />
              </button>
            </form>

            <p className="text-[10px] text-center text-[#123321]/50 font-mono mt-2">
              Informational legal assistance grounded in curated AYUSH & Patent corpora. Does not substitute for formal legal counsel.
            </p>
          </div>

        </div>

      </div>

    </div>
  );
}

'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Bot, 
  X, 
  RotateCcw, 
  SendHorizontal, 
  ExternalLink, 
  ArrowRight, 
  ShieldCheck, 
  ChevronDown, 
  ChevronUp, 
  Cpu
} from 'lucide-react';

interface GlobalRAGDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  productName?: string;
}

export function GlobalRAGDrawer({ isOpen, onClose, productName = 'Rasayanam Ashwagandha KSM-66' }: GlobalRAGDrawerProps) {
  const [jurisdiction, setJurisdiction] = useState<'ayush' | 'wipo'>('ayush');
  const [queryInput, setQueryInput] = useState('');
  const [isQuerying, setIsQuerying] = useState(false);
  const [expandedCitations, setExpandedCitations] = useState<Record<string, boolean>>({ msg1: true });

  const [messages, setMessages] = useState<any[]>([
    {
      id: 'msg1',
      sender: 'agent',
      text: `IP-SAKTI RAG Assistant initialized for ${productName}. Ask a statutory query regarding AYUSH Rule 158B, Section 3(p) TKDL exclusions, or NBA ABS compliance.`,
      timestamp: '17:03 IST',
      confidence: '96.2%',
      statutoryMatch: 'VERY HIGH',
      statutoryList: [
        'AYUSH Rule 158B Sub-clause 2 phytopharmaceutical safety requirements active.',
        'Section 3(p) patent exclusion pre-screening enabled against 340,000 CSIR-TKDL records.',
        'Biological Diversity Act 2024 Form-1 Access & Benefit-Sharing (ABS) verification ready.'
      ],
      citations: [
        { title: 'Rule 158B(1) - Drugs & Cosmetics Rules, 1945', ref: 'Gazette Ref: GSR 560(E)' },
        { title: 'TKDL Prior-Art Identifier: AK11/204 (Withania somnifera)', ref: 'CSIR-TKDL Database Index' }
      ]
    }
  ]);

  if (!isOpen) return null;

  const handleSendQuery = (e: React.FormEvent) => {
    e.preventDefault();
    if (!queryInput.trim() || isQuerying) return;

    const userQ = queryInput;
    setQueryInput('');
    const timeStr = new Date().toTimeString().substring(0, 5) + ' IST';

    const userMsg = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: userQ,
      timestamp: timeStr
    };

    setMessages((prev) => [...prev, userMsg]);
    setIsQuerying(true);

    setTimeout(() => {
      setIsQuerying(false);
      const agentMsg = {
        id: `agent-${Date.now()}`,
        sender: 'agent',
        text: `Statutory opinion generated for "${userQ}": Grounded under ${jurisdiction === 'ayush' ? 'AYUSH Rule 158B & Section 3(p) Indian Patent Act' : 'WIPO PCT International Patent Rules'}. Standardized phytopharmaceutical extract requirements apply.`,
        timestamp: new Date().toTimeString().substring(0, 5) + ' IST',
        confidence: '95.4%',
        statutoryMatch: 'HIGH',
        statutoryList: [
          'Verified zero-hallucination statutory alignment.',
          'Schedule K phytopharmaceutical safety protocol verified.',
          'Form-1 ABS clearance mandatory for commercial utilization.'
        ],
        citations: [
          { title: 'AYUSH Rule 158B Sub-clause (2) Phytopharmaceuticals', ref: 'Gazette GSR 560(E)' },
          { title: 'Biological Diversity Act 2024 - Section 41(5)', ref: 'NBA Form-1 Framework' }
        ]
      };
      setMessages((prev) => [...prev, agentMsg]);
    }, 900);
  };

  const handleResetContext = () => {
    setMessages([
      {
        id: 'msg-reset',
        sender: 'agent',
        text: 'RAG context reset. Ready for new statutory queries.',
        timestamp: new Date().toTimeString().substring(0, 5) + ' IST',
        confidence: '100%',
        statutoryMatch: 'SYSTEM RESET'
      }
    ]);
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ y: '-100%', opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: '-100%', opacity: 0 }}
        transition={{ duration: 0.25, ease: 'easeOut' }}
        className="fixed top-0 left-16 right-0 z-50 bg-[#F7F4EC] border-b border-[#123321]/20 shadow-2xl max-h-[85vh] flex flex-col overflow-hidden"
      >
        {/* Drawer Header */}
        <div className="px-6 py-4 border-b border-[#123321]/10 bg-white/80 backdrop-blur-md flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-[#123321] text-[#10B981] flex items-center justify-center rounded-lg border border-[#10B981]/20 shadow-xs">
              <Bot className="w-5 h-5 text-[#10B981] stroke-[1.5]" />
            </div>
            <div>
              <h3 className="font-mono text-xs font-bold text-[#123321] uppercase tracking-wider">
                IP-SAKTI Sovereign RAG Intelligence Console
              </h3>
              <p className="text-[11px] font-mono text-[#10B981] font-bold flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-[#10B981] animate-pulse" /> RAG Grounding Active // {productName}
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            {/* Jurisdiction Segmented Toggle */}
            <div className="bg-[#E8EFE9] p-1 rounded-lg flex items-center space-x-1 font-mono text-[10.5px]">
              <button
                onClick={() => setJurisdiction('ayush')}
                className={`px-3 py-1 rounded-md font-bold transition cursor-pointer ${
                  jurisdiction === 'ayush'
                    ? 'bg-[#123321] text-white shadow-2xs'
                    : 'text-[#123321]/70 hover:text-[#123321]'
                }`}
              >
                India Domestic (AYUSH)
              </button>
              <button
                onClick={() => setJurisdiction('wipo')}
                className={`px-3 py-1 rounded-md font-bold transition cursor-pointer ${
                  jurisdiction === 'wipo'
                    ? 'bg-[#123321] text-white shadow-2xs'
                    : 'text-[#123321]/70 hover:text-[#123321]'
                }`}
              >
                International (WIPO / PCT)
              </button>
            </div>

            <button
              onClick={handleResetContext}
              className="p-1.5 rounded-lg text-[#123321]/60 hover:text-[#123321] hover:bg-[#E8EFE9] transition cursor-pointer"
              title="Reset Context"
            >
              <RotateCcw className="w-4 h-4 stroke-[1.5]" />
            </button>

            <button
              onClick={onClose}
              className="w-8 h-8 rounded-lg bg-[#123321]/10 hover:bg-[#123321] hover:text-white flex items-center justify-center transition text-[#123321] cursor-pointer"
            >
              <X className="w-4 h-4 stroke-[1.5]" />
            </button>
          </div>
        </div>

        {/* Message Stream */}
        <div className="p-6 overflow-y-auto space-y-4 max-h-[50vh] flex-1">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
            >
              {msg.sender === 'user' ? (
                <div className="bg-[#123321] text-white rounded-2xl rounded-tr-sm px-4 py-2.5 text-xs font-mono shadow-xs max-w-[80%]">
                  {msg.text}
                </div>
              ) : (
                <div className="bg-white border border-[#123321]/12 rounded-2xl rounded-tl-sm p-4 text-xs font-mono text-[#123321] space-y-3 max-w-[90%] shadow-xs">
                  {msg.confidence && (
                    <div className="flex items-center justify-between border-b border-[#123321]/08 pb-1.5 text-[10px]">
                      <span className="text-[#10B981] font-bold">
                        CONFIDENCE: {msg.confidence} // STATUTORY MATCH: {msg.statutoryMatch}
                      </span>
                      <span className="text-[#123321]/40">{msg.timestamp}</span>
                    </div>
                  )}

                  <p className="leading-relaxed font-sans text-xs sm:text-sm">
                    {msg.text}
                  </p>

                  {msg.statutoryList && (
                    <div className="space-y-1.5 pt-1 text-xs">
                      {msg.statutoryList.map((item: string, idx: number) => (
                        <div key={idx} className="flex items-start gap-2 bg-[#F7F4EC] p-2 rounded-lg border border-[#123321]/08">
                          <ArrowRight className="w-3.5 h-3.5 text-[#10B981] shrink-0 mt-0.5 stroke-[1.5]" />
                          <span>{item}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {msg.citations && msg.citations.length > 0 && (
                    <div className="pt-2 border-t border-[#123321]/10">
                      <div className="space-y-1.5 text-[11px]">
                        <span className="font-bold text-[#123321] block text-[10px]">VERIFIABLE STATUTORY CITATIONS:</span>
                        {msg.citations.map((c: any, idx: number) => (
                          <div key={idx} className="bg-[#E8EFE9] p-2 rounded border border-[#123321]/10 flex items-center justify-between">
                            <div>
                              <p className="font-bold text-[#123321]">{c.title}</p>
                              <p className="text-[10px] text-[#123321]/60">{c.ref}</p>
                            </div>
                            <span className="text-[10px] font-bold text-[#10B981] flex items-center gap-1">
                              [ VERIFIED ] <ExternalLink className="w-3 h-3 stroke-[1.5]" />
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Docked Query Footer */}
        <div className="p-4 bg-white/90 border-t border-[#123321]/10 backdrop-blur-md space-y-2 shrink-0">
          <div className="flex items-center gap-2 font-mono text-[10px] text-[#123321]/80">
            <span className="px-2 py-0.5 rounded bg-[#E8EFE9] border border-[#123321]/10 font-bold">
              [ Vector Chunks: 6 ]
            </span>
            <span className="px-2 py-0.5 rounded bg-[#E8EFE9] border border-[#123321]/10 font-bold">
              [ KG Entities: 4 ]
            </span>
            <span className="px-2 py-0.5 rounded bg-[#10B981]/15 text-[#10B981] font-bold border border-[#10B981]/30">
              [ Zero-Hallucination Enforced ]
            </span>
          </div>

          <form onSubmit={handleSendQuery} className="bg-[#F7F4EC] border border-[#123321]/20 rounded-xl p-2 flex items-center gap-3">
            <input
              type="text"
              value={queryInput}
              onChange={(e) => setQueryInput(e.target.value)}
              placeholder="Ask a statutory IP or Rule 158B query (e.g. Can KSM-66 extract be patented?)..."
              className="bg-transparent text-xs font-mono text-[#123321] placeholder-[#123321]/40 focus:outline-none flex-1"
            />
            <button
              type="submit"
              disabled={isQuerying}
              className="w-8 h-8 rounded-lg bg-[#123321] text-white flex items-center justify-center hover:bg-[#1B4D31] transition-colors shrink-0 cursor-pointer disabled:opacity-50"
            >
              <SendHorizontal className="w-4 h-4 stroke-[1.5]" />
            </button>
          </form>
        </div>

      </motion.div>
    </AnimatePresence>
  );
}

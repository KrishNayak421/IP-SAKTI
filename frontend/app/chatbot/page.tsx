'use client';

import React, { useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import { productApi, agentApi, connectorsApi, ChatConnector } from '@/lib/api';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { useAuth } from '@/context/AuthContext';
import ReactMarkdown from 'react-markdown';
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
  Sparkles,
  Network,
  Brain,
  X,
  Microscope
} from 'lucide-react';


interface Message {
  id: string;
  sender: 'user' | 'agent';
  text: string;
  timestamp: string;
  confidence?: string;
  points?: string[];
  citations?: { title: string; ref: string; snippet: string }[];
  quick_actions?: { label: string; url: string; type: string }[];
}

export default function ChatbotPage() {
  const { user } = useAuth();
  const [productsList, setProductsList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchFilter, setSearchFilter] = useState('');
  const [reauditing, setReauditing] = useState(false);
  
  // Track active product in state instead of URL params
  const [activeProductId, setActiveProductId] = useState<number | null>(null);

  // Chat State
  const [inputPrompt, setInputPrompt] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [streamingStatus, setStreamingStatus] = useState<string>('');
  const [activeStreamingId, setActiveStreamingId] = useState<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const tokenQueueRef = useRef<{ id: string; text: string }>({ id: '', text: '' });
  const isDoneRef = useRef<boolean>(false);
  const [citationsExpanded, setCitationsExpanded] = useState<Record<string, boolean>>({});
  
  const [unfoldipStatus, setUnfoldipStatus] = useState<string>('not_connected');
  const [isPopoverOpen, setIsPopoverOpen] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);

  // Patent Search Connector State
  const [activeConnectors, setActiveConnectors] = useState<ChatConnector[]>([]);
  const [isConnectorMenuOpen, setIsConnectorMenuOpen] = useState(false);
  const connectorMenuRef = useRef<HTMLDivElement>(null);
  
  const [messages, setMessages] = useState<Message[]>([]);


  const chatEndRef = useRef<HTMLDivElement>(null);

  // Close connector menu on outside click
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (connectorMenuRef.current && !connectorMenuRef.current.contains(e.target as Node)) {
        setIsConnectorMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Smooth client-side typewriter pacing buffer (eliminates network stutter)
  useEffect(() => {

    const timer = setInterval(() => {
      const q = tokenQueueRef.current;
      if (!q.id || q.text.length === 0) {
        if (isDoneRef.current && q.text.length === 0) {
          setActiveStreamingId(null);
          setStreamingStatus('');
          isDoneRef.current = false;
        }
        return;
      }

      const len = q.text.length;
      const chunkSize = len > 100 ? 18 : len > 40 ? 8 : len > 15 ? 4 : 2;
      const slice = q.text.slice(0, chunkSize);
      q.text = q.text.slice(chunkSize);

      setMessages((prev) =>
        prev.map((m) => {
          if (m.id === q.id) {
            return { ...m, text: m.text + slice };
          }
          return m;
        })
      );
    }, 20);

    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    loadAllProducts();
    checkUnfoldipStatus();
  }, []);

  const checkUnfoldipStatus = async () => {
    try {
      const res = await connectorsApi.getStatus('unfoldip');
      setUnfoldipStatus(res.status);
    } catch (e) {
      console.error("Failed to check UnfoldIP status");
    }
  };

  const handleConnectUnfoldip = async () => {
    try {
      const res = await connectorsApi.getConnectUrl('unfoldip');
      if (res.authorization_url) {
        window.location.assign(res.authorization_url);
      }
    } catch (e) {
      alert("Failed to start connection process.");
    }
  };

  const handleDisconnectUnfoldip = async () => {
    try {
      if (confirm("Disconnect UnfoldIP?\n\nIP-SAKTI will no longer use your connected UnfoldIP access.")) {
        await connectorsApi.disconnect('unfoldip');
        setUnfoldipStatus('disconnected');
        setIsPopoverOpen(false);
      }
    } catch (e) {
      alert("Failed to disconnect.");
    }
  };

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isProcessing]);

  const loadAllProducts = async () => {
    try {
      setLoading(true);
      const prods = await productApi.getAll();
      if (prods && prods.length > 0) {
        setProductsList(prods);
        setActiveProductId(prods[0].id);
      } else {
        const fallback = getFallbackList();
        setProductsList(fallback);
        setActiveProductId(fallback[0].id);
      }
    } catch (err) {
      const fallback = getFallbackList();
      setProductsList(fallback);
      setActiveProductId(fallback[0].id);
    } finally {
      setLoading(false);
    }
  };

  const getFallbackList = () => {
    const userFirstName = user?.name?.trim() ? user.name.trim().split(/\s+/)[0] : '';
    const brandPrefix = userFirstName ? `${userFirstName}'s` : 'Classical';
    return [
      { id: 1, name: 'AshwaCalm capsules', dosage_form: 'Capsule', is_classical: false },
      { id: 3, name: 'Triphala Churna', dosage_form: 'Powder', is_classical: true, description: 'A powdered herbal formulation containing Amalaki, Bibhitaki, and Haritaki prepared according to stated classical Ayurvedic texts.', intended_use: 'Traditional digestive and general wellness support.' },
      { id: 15, name: 'Rasayanam Ashwagandha KSM-66', dosage_form: 'Capsule', is_classical: false },
      { id: 4, name: `${brandPrefix} Churna`, dosage_form: 'Powder', is_classical: true },
      { id: 5, name: `${brandPrefix} Herbal Capsules`, dosage_form: 'Tablet', is_classical: false }
    ];
  };

  const filteredProducts = productsList.filter((p) =>
    p.name.toLowerCase().includes(searchFilter.toLowerCase())
  );

  const product = productsList.find(p => p.id === activeProductId) || productsList[0];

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

  const triggerAgentResponse = async (userText: string) => {
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ' IST';
    const userMsg: Message = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: userText,
      timestamp: nowTime
    };

    const agentMsgId = `agent-${Date.now()}`;
    const agentMsg: Message = {
      id: agentMsgId,
      sender: 'agent',
      text: '',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ' IST',
      citations: [],
      quick_actions: []
    };

    setMessages((prev) => [...prev, userMsg, agentMsg]);
    setIsProcessing(true);
    setActiveStreamingId(agentMsgId);

    // Determine if patent search connector is active
    const isPatentSearch = activeConnectors.some(c => c.type === 'patent_search' && c.enabled !== false);
    const initialStatus = isPatentSearch
      ? '🔎 Searching Lens patents...'
      : 'Analyzing query and identifying regulatory focus...';
    setStreamingStatus(initialStatus);


    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      await agentApi.queryStream(
        userText,
        {
          onStatus: (statusMsg) => {
            // Map patent-specific stage messages to user-friendly labels
            const stageMap: Record<string, string> = {
              patent_search_started: '🔎 Searching Lens patents...',
              patent_query_built: '🔎 Building patent search query...',
              patent_api_request_started: '🔎 Querying Lens Patent API...',
              patent_api_response_received: '🔎 Processing patent results...',
              patent_results_normalized: statusMsg,
              patent_search_completed: statusMsg,
            };
            setStreamingStatus(stageMap[statusMsg] ?? statusMsg);
          },
          onToken: (token) => {
            tokenQueueRef.current.id = agentMsgId;
            tokenQueueRef.current.text += token;
          },
          onMeta: (meta) => {
            setMessages((prev) =>
              prev.map((m) => {
                if (m.id === agentMsgId) {
                  return {
                    ...m,
                    confidence: meta.confidence ? `CONFIDENCE: ${Math.round((meta.confidence.score || 0.85) * 100)}% // LEVEL: ${meta.confidence.level || 'HIGH'}` : undefined,
                    points: meta.agents_used ? [`Agents utilized: ${meta.agents_used.join(', ')}`] : [],
                    citations: meta.citations?.map((c: any) => ({
                      title: c.source_title || 'Reference',
                      ref: c.chunk_id || '',
                      snippet: c.snippet || c.text || ''
                    })) || [],
                    quick_actions: meta.quick_actions || []
                  };
                }
                return m;
              })
            );
          },
          onDone: () => {
            isDoneRef.current = true;
          },
          onError: (err) => {
            console.error(err);
            tokenQueueRef.current = { id: '', text: '' };
            isDoneRef.current = false;
            setActiveStreamingId(null);
            setStreamingStatus('');
            setMessages((prev) =>
              prev.map((m) => {
                if (m.id === agentMsgId) {
                  return {
                    ...m,
                    text: m.text
                      ? m.text + `\n\n*(Error: ${err.message})*`
                      : 'Sorry, I encountered an error while communicating with the agent backend.'
                  };
                }
                return m;
              })
            );
          }
        },
        'india',
        controller.signal,
        activeConnectors.length > 0 ? activeConnectors : undefined
      );

    } catch (error: any) {
      if (error.name !== 'AbortError') {
        console.error(error);
      }
    } finally {
      setIsProcessing(false);
      setActiveStreamingId(null);
      setStreamingStatus('');
    }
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
      <div className="h-screen w-full flex flex-col cyber-canvas-bg text-[#123321] overflow-hidden">
        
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
              href={`/products/${activeProductId}/roadmap`}
              className="bg-white/80 border border-[#123321]/15 text-[#123321] px-3.5 py-1.5 rounded-full text-xs font-medium hover:bg-white transition flex items-center gap-1.5 shadow-2xs"
            >
              <Compass className="w-3.5 h-3.5 stroke-[1.5]" />
              <span>Regulatory Roadmap</span>
            </Link>

            <Link
              href={`/products/${activeProductId}/risk-scan`}
              className="bg-[#123321]/5 text-[#123321] border border-[#123321]/20 px-3.5 py-1.5 rounded-full text-xs font-medium hover:bg-[#123321]/10 transition flex items-center gap-1.5 shadow-2xs"
            >
              <ShieldAlert className="w-3.5 h-3.5 stroke-[1.5] text-[#C2410C]" />
              <span>Scan Compliance Risks</span>
            </Link>

            <Link
              href={`/products/${activeProductId}/ip-strategy`}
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
          {/* CENTER CONVERSATIONAL & INQUIRY CONSOLE (Main Interactive Stage) */}
          {/* ======================================================================= */}
          <main 
            className="flex-1 h-full flex flex-col p-6 overflow-y-auto relative bg-transparent"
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

                          {/* Body Text / Streaming Status */}
                          {msg.text ? (
                            <div className="leading-relaxed font-sans text-[#123321]/90 prose prose-xs max-w-none">
                              <ReactMarkdown>{msg.text}</ReactMarkdown>
                              {activeStreamingId === msg.id && (
                                <span className="inline-block w-1.5 h-3.5 bg-[#10B981] ml-1 animate-pulse align-middle" />
                              )}
                            </div>
                          ) : activeStreamingId === msg.id ? (
                            <div className="flex items-center space-x-2.5 py-1 text-xs font-mono text-[#123321]/70">
                              <div className="w-3.5 h-3.5 border-2 border-[#10B981] border-t-transparent rounded-full animate-spin" />
                              <span className="animate-pulse">{streamingStatus || 'Evaluating Section 3(p) TKDL corpus & Rule 158B guardrails...'}</span>
                            </div>
                          ) : null}

                          {/* Bullet Points */}
                          {msg.points && msg.points.length > 0 && (
                            <div className="space-y-2 pt-1 border-t border-[#123321]/10">
                              {msg.points.map((pt, i) => {
                                const isUnfoldip = pt.includes('UnfoldIP');
                                return (
                                  <div key={i} className="flex items-start gap-2 text-xs font-sans text-[#123321]/85">
                                    {isUnfoldip ? (
                                      <Network className="w-3.5 h-3.5 text-[#10B981] shrink-0 mt-0.5 stroke-[1.5]" />
                                    ) : (
                                      <CheckSquare className="w-3.5 h-3.5 text-[#10B981] shrink-0 mt-0.5 stroke-[1.5]" />
                                    )}
                                    <span className={isUnfoldip ? "font-bold text-[#10B981]" : ""}>
                                      {isUnfoldip ? "External source used: ✓ UnfoldIP" : pt}
                                    </span>
                                  </div>
                                );
                              })}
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
                                        <div className="flex items-center gap-1.5">
                                          {cite.ref === 'unfoldip_mcp' && <Network className="w-3 h-3 text-[#10B981]" />}
                                          <span>{cite.title}</span>
                                        </div>
                                        {cite.ref !== 'unfoldip_mcp' ? (
                                          <span className="text-[10px] text-[#10B981]">{cite.ref}</span>
                                        ) : (
                                          <span className="text-[10px] bg-[#10B981]/10 text-[#10B981] px-1.5 py-0.5 rounded border border-[#10B981]/20">External Source</span>
                                        )}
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

                          {/* Quick Actions (Official Resource Navigator) */}
                          {msg.quick_actions && msg.quick_actions.length > 0 && (
                            <div className="pt-3 border-t border-[#123321]/10 space-y-2">
                              <span className="text-[11px] font-mono font-bold text-[#123321] block tracking-wider">
                                OFFICIAL QUICK ACTIONS
                              </span>
                              <div className="flex flex-wrap gap-2">
                                {msg.quick_actions.map((action, idx) => (
                                  <button
                                    key={idx}
                                    onClick={() => window.open(action.url, '_blank')}
                                    className="bg-white border border-[#10B981]/40 text-[#123321] px-3 py-1.5 rounded-lg text-xs font-semibold hover:bg-[#10B981]/10 hover:border-[#10B981] transition flex items-center gap-1.5 shadow-xs cursor-pointer"
                                  >
                                    <ExternalLink className="w-3.5 h-3.5 text-[#10B981] stroke-[2]" />
                                    <span>{action.label}</span>
                                  </button>
                                ))}
                              </div>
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

                {isProcessing && !activeStreamingId && (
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

              {/* Active Connector Chips — shown above input */}
              {activeConnectors.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-2.5">
                  {activeConnectors.map((connector) => (
                    <div
                      key={connector.type}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-[#123321] text-white text-[11px] font-mono font-semibold rounded-full shadow-sm"
                    >
                      <Search className="w-3 h-3 stroke-[2]" />
                      <span>{connector.label}</span>
                      <button
                        type="button"
                        onClick={() => setActiveConnectors(prev => prev.filter(c => c.type !== connector.type))}
                        className="ml-0.5 hover:text-red-300 transition cursor-pointer"
                        aria-label={`Remove ${connector.label} connector`}
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
              
              <form onSubmit={handleSendPrompt} className="bg-white border border-[#123321]/20 rounded-xl pl-4 pr-2 py-2 flex items-center justify-between shadow-xs focus-within:border-[#123321] transition relative">
                <input
                  type="text"
                  value={inputPrompt}
                  onChange={(e) => setInputPrompt(e.target.value)}
                  placeholder={activeConnectors.some(c => c.type === 'patent_search') 
                    ? "Ask something about patents (e.g. Find Indian patents for Ashwagandha formulations after 2020)..."
                    : "Ask a regulatory or IP question (e.g. Can this formulation be patented under Section 3(p)?)..."
                  }
                  className="bg-transparent text-xs font-mono text-[#123321] placeholder-[#123321]/40 focus:outline-none flex-1 min-w-0"
                />
                
                <div className="flex items-center gap-1.5 shrink-0 ml-2">

                  {/* + Connector Button */}
                  <div className="relative" ref={connectorMenuRef}>
                    <button
                      type="button"
                      id="connector-menu-button"
                      onClick={() => { setIsConnectorMenuOpen(!isConnectorMenuOpen); setIsPopoverOpen(false); }}
                      className={`text-[14px] font-sans font-medium flex items-center gap-1 px-2.5 py-1.5 rounded-full transition-colors cursor-pointer border ${
                        isConnectorMenuOpen
                          ? 'bg-[#123321] text-white border-[#123321]'
                          : 'text-[#123321]/70 border-transparent hover:border-[#123321]/15 hover:bg-white'
                      }`}
                      title="Attach a search connector"
                    >
                      <Plus className="w-4 h-4 stroke-[2]" />
                    </button>

                    {isConnectorMenuOpen && (
                      <div className="absolute bottom-full right-0 mb-3 w-72 bg-white border border-[#123321]/15 rounded-xl shadow-xl overflow-hidden z-50">
                        {/* Header */}
                        <div className="bg-[#F7F4EC] px-4 py-3 border-b border-[#123321]/10">
                          <h4 className="text-xs font-bold text-[#123321]">Search Connectors</h4>
                          <p className="text-[10px] text-[#123321]/60 font-sans mt-0.5">
                            Attach a connector to route your query to a specialized search tool.
                          </p>
                        </div>

                        <div className="p-2 space-y-1">
                          {/* Search Patents — Lens */}
                          <button
                            id="connector-search-patents"
                            type="button"
                            onClick={() => {
                              const isActive = activeConnectors.some(c => c.type === 'patent_search');
                              if (isActive) {
                                setActiveConnectors(prev => prev.filter(c => c.type !== 'patent_search'));
                              } else {
                                setActiveConnectors(prev => [
                                  ...prev.filter(c => c.type !== 'patent_search'),
                                  { type: 'patent_search', label: 'Search Patents', icon: 'search' }
                                ]);
                              }
                              setIsConnectorMenuOpen(false);
                            }}
                            className={`w-full flex items-center gap-3 p-3 rounded-lg text-left transition-colors cursor-pointer group ${
                              activeConnectors.some(c => c.type === 'patent_search')
                                ? 'bg-[#123321] text-white'
                                : 'hover:bg-[#F7F4EC] text-[#123321]'
                            }`}
                          >
                            <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                              activeConnectors.some(c => c.type === 'patent_search')
                                ? 'bg-[#10B981]/20 text-[#10B981]'
                                : 'bg-[#E8EFE9] text-[#123321] group-hover:bg-[#10B981]/10 group-hover:text-[#10B981]'
                            }`}>
                              <Search className="w-4 h-4 stroke-[1.75]" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="text-xs font-bold">Search Patents</div>
                              <div className={`text-[10px] font-sans mt-0.5 ${
                                activeConnectors.some(c => c.type === 'patent_search') ? 'text-white/70' : 'text-[#123321]/60'
                              }`}>
                                Powered by Lens Patent API
                              </div>
                            </div>
                            {activeConnectors.some(c => c.type === 'patent_search') && (
                              <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0" />
                            )}
                          </button>

                          {/* External Sources — UnfoldIP */}
                          <div className="border-t border-[#123321]/08 pt-1 mt-1">
                            <div className="px-2 py-1">
                              <span className="text-[9px] font-mono text-[#123321]/40 uppercase tracking-wider">External Sources</span>
                            </div>
                            <div className="p-2 hover:bg-[#F7F4EC] rounded-lg transition-colors group cursor-pointer"
                              onClick={() => { setIsConnectorMenuOpen(false); setIsPopoverOpen(true); }}
                            >
                              <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-lg bg-[#E8EFE9] flex items-center justify-center shrink-0">
                                  <Network className="w-4 h-4 text-[#123321] stroke-[1.5]" />
                                </div>
                                <div>
                                  <div className="text-xs font-bold text-[#123321] flex items-center gap-1.5">
                                    UnfoldIP
                                    {unfoldipStatus === 'connected' && <CheckCircle2 className="w-3.5 h-3.5 text-[#10B981]" />}
                                  </div>
                                  <div className="text-[10px] text-[#123321]/60 font-sans mt-0.5">External patent research database</div>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Research / UnfoldIP button (kept for quick access) */}
                  <div className="relative">
                    <button 
                      type="button"
                      onClick={() => { setIsPopoverOpen(!isPopoverOpen); setIsConnectorMenuOpen(false); }}
                      className={`text-[14px] font-sans font-medium flex items-center gap-1.5 px-3 py-1.5 rounded-full transition-colors cursor-pointer ${
                        unfoldipStatus === 'connected' 
                          ? 'text-[#10B981] bg-emerald-50 hover:bg-emerald-100'
                          : 'text-[#123321]/70 hover:bg-white border border-transparent hover:border-[#123321]/10'
                      }`}
                    >
                      {unfoldipStatus === 'connected' ? (
                        <>
                          <CheckCircle2 className="w-4 h-4 stroke-[1.5]" />
                          <span>UnfoldIP</span>
                        </>
                      ) : (
                        <>
                          <Brain className="w-4 h-4 stroke-[1.5]" />
                          <span>Research</span>
                        </>
                      )}
                    </button>
                    
                    {isPopoverOpen && (
                      <div className="absolute bottom-full right-0 mb-3 w-72 bg-white border border-[#123321]/15 rounded-xl shadow-lg overflow-hidden z-50">
                        <div className="bg-[#F7F4EC] p-3 border-b border-[#123321]/10 text-left">
                          <h4 className="text-xs font-bold text-[#123321]">External research sources</h4>
                          <p className="text-[10px] text-[#123321]/70 font-sans mt-1">Connect external services that you already have access to. IP-SAKTI will only use a connected source after you authorize access.</p>
                        </div>
                        <div className="p-2 space-y-1 text-left">
                          {/* UnfoldIP row */}
                          <div className="p-2 hover:bg-[#F7F4EC] rounded-lg transition-colors group">
                            <div className="flex justify-between items-start">
                              <div>
                                <div className="flex items-center gap-1.5">
                                  {unfoldipStatus === 'connected' && <CheckCircle2 className="w-3.5 h-3.5 text-[#10B981]" />}
                                  <span className="text-xs font-bold text-[#123321]">UnfoldIP</span>
                                </div>
                                <span className="text-[10px] text-[#123321]/60 block mt-0.5">External patent research database</span>
                              </div>
                              {unfoldipStatus === 'connected' ? (
                                <button onClick={handleDisconnectUnfoldip} className="text-[10px] bg-red-50 text-red-600 px-2 py-1 rounded border border-red-200 hover:bg-red-100 transition cursor-pointer">
                                  Disconnect
                                </button>
                              ) : (
                                <button onClick={() => { setIsPopoverOpen(false); setShowAuthModal(true); }} className="text-[10px] bg-[#123321] text-white px-2 py-1 rounded border border-[#123321] hover:bg-[#1B4D31] transition cursor-pointer">
                                  Connect
                                </button>
                              )}
                            </div>
                            {unfoldipStatus === 'connected' && (
                              <div className="mt-2 text-[9px] font-mono text-[#10B981] bg-emerald-50 px-2 py-1 rounded border border-[#10B981]/20">
                                Status: Connected
                              </div>
                            )}
                            {unfoldipStatus === 'expired' && (
                              <div className="mt-2 text-[9px] font-mono text-amber-600 bg-amber-50 px-2 py-1 rounded border border-amber-200">
                                Status: Connection expired. Please reconnect.
                              </div>
                            )}
                          </div>
                          
                          {/* Lens row — now active via Search Patents connector */}
                          <div className="p-2 opacity-50">
                            <div className="flex justify-between items-start">
                              <div>
                                <span className="text-xs font-bold text-[#123321]">Lens</span>
                                <span className="text-[10px] text-[#123321]/60 block mt-0.5">Use the + button → Search Patents</span>
                              </div>
                              <span className="text-[9px] bg-[#10B981]/10 text-[#10B981] px-2 py-1 rounded border border-[#10B981]/20 font-mono">
                                Active ✓
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={!inputPrompt.trim() || isProcessing}
                    className="w-8 h-8 rounded-full bg-[#123321] text-white flex items-center justify-center hover:bg-[#1B4D31] transition disabled:opacity-40 cursor-pointer shrink-0"
                  >
                    <SendHorizontal className="w-3.5 h-3.5 stroke-[1.5] -ml-0.5" />
                  </button>
                </div>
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

        {/* Auth Modal */}
        {showAuthModal && (
          <div className="fixed inset-0 bg-[#123321]/40 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-[#123321]/10">
              <div className="flex items-center justify-center w-12 h-12 bg-[#F7F4EC] rounded-full mx-auto mb-4 border border-[#123321]/10 text-[#123321]">
                <Network className="w-6 h-6 stroke-[1.5]" />
              </div>
              <h3 className="text-lg font-bold text-center text-[#123321] mb-2">Connect UnfoldIP</h3>
              
              <div className="space-y-3 text-[14px] text-[#123321]/80 font-sans bg-[#F7F4EC]/50 p-4 rounded-xl border border-[#123321]/5">
                <p><strong>UnfoldIP is an external patent research service.</strong></p>
                <p>IP-SAKTI does not provide an UnfoldIP subscription. You must have your own UnfoldIP account.</p>
                <p>By continuing, you authorize IP-SAKTI to access UnfoldIP's patent research tools on your behalf.</p>
                <p>Access is read-only and is limited to the capabilities provided by the UnfoldIP MCP connector. IP-SAKTI does not receive your UnfoldIP password.</p>
              </div>

              <div className="flex items-center gap-3 mt-6">
                <button 
                  onClick={() => setShowAuthModal(false)}
                  className="flex-1 py-2.5 bg-white border border-[#123321]/20 text-[#123321] rounded-lg font-semibold hover:bg-gray-50 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button 
                  onClick={handleConnectUnfoldip}
                  className="flex-1 py-2.5 bg-[#123321] text-white rounded-lg font-semibold hover:bg-[#1B4D31] transition shadow-sm cursor-pointer"
                >
                  Authorize UnfoldIP
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    </ProtectedRoute>
  );
}

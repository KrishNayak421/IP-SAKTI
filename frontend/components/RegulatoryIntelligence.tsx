'use client';

import { useState, useRef, useEffect } from 'react';
import { regulatoryApi, voiceApi } from '@/lib/api';
import ReactMarkdown from 'react-markdown';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Scale, 
  Send, 
  Sparkles, 
  BookOpen, 
  CheckCircle2, 
  AlertTriangle, 
  Info, 
  ShieldAlert, 
  Copy, 
  Check, 
  RotateCcw, 
  ThumbsUp, 
  ThumbsDown,
  ChevronDown,
  ChevronUp,
  FileText,
  HelpCircle,
  Leaf,
  ShieldCheck,
  Compass,
  Mic,
  Square
} from 'lucide-react';

interface Citation {
  citation_id: string;
  status: string;
  doc_id: string;
  title: string;
  authority: string;
  page?: number;
  section?: string;
  supported_text: string;
}

interface RegulatoryResponse {
  answer: string;
  confidence: string;
  evidence_sufficient: boolean;
  evidence_reason: string;
  citations: Citation[];
  verification_needed: string[];
  disclaimer: string;
}

interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: string;
  data?: RegulatoryResponse;
  isError?: boolean;
}

interface RegulatoryIntelligenceProps {
  productId: number;
  productName?: string;
  classification?: string;
  className?: string;
}

const SAMPLE_PROMPTS = [
  {
    icon: '🛡️',
    label: 'Section 3(p) Patentability',
    query: 'Can this formulation be patented under Section 3(p) of the Indian Patents Act, or is it excluded as traditional knowledge?'
  },
  {
    icon: '📋',
    label: 'Rule 158B Dossier Requirements',
    query: 'What specific clinical safety and regulatory dossier documents are required under Rule 158B of the Drugs and Cosmetics Rules?'
  },
  {
    icon: '🌿',
    label: 'NBA Access & Benefit-Sharing',
    query: 'Does this formulation involve biological resources requiring National Biodiversity Authority (NBA) approval and ABS compliance?'
  },
  {
    icon: '⚖️',
    label: 'Drugs & Magic Remedies Pre-Audit',
    query: 'Audit the therapeutic claims against the Drugs and Magic Remedies (Objectionable Advertisements) Act.'
  }
];

export function RegulatoryIntelligence({ productId, productName, classification, className }: RegulatoryIntelligenceProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [expandedCitations, setExpandedCitations] = useState<{ [key: string]: boolean }>({});
  const [feedback, setFeedback] = useState<{ [key: string]: 'up' | 'down' | null }>({});
  
  const [isRecording, setIsRecording] = useState(false);
  const [inputLanguage, setInputLanguage] = useState('en');
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<BlobPart[]>([]);

  // Auto scroll to latest message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  // Adjust textarea height dynamically
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 140)}px`;
    }
  }, [input]);

  const handleMicClick = async () => {
    if (isRecording) {
      mediaRecorderRef.current?.stop();
      setIsRecording(false);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          audioChunksRef.current.push(e.data);
        }
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        try {
          setLoading(true);
          const result = await voiceApi.transcribe(audioBlob, 'hi');
          if (result.transcript) {
            setInput(result.transcript);
            setInputLanguage('hi');
          }
        } catch (error) {
          console.error("Transcription error:", error);
          alert("Failed to transcribe audio. Please try again.");
        } finally {
          setLoading(false);
          stream.getTracks().forEach(track => track.stop());
        }
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (err) {
      console.error("Microphone access denied:", err);
      alert("Please allow microphone access to use voice typing.");
    }
  };

  const handleSend = async (queryText?: string) => {
    const textToSend = (queryText || input).trim();
    if (!textToSend || loading) return;

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      sender: 'user',
      text: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
    setLoading(true);

    try {
      // Use the explicitly passed queryText language (which is English for chips) or the inputLanguage for typed/spoken text
      const langToUse = queryText ? 'en' : inputLanguage;
      const result: RegulatoryResponse = await regulatoryApi.query(productId, textToSend, langToUse);
      
      // Reset input language after sending
      if (!queryText) setInputLanguage('en');
      
      const assistantMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        sender: 'assistant',
        text: result.answer,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        data: result
      };

      setMessages((prev) => [...prev, assistantMessage]);
    } catch (err: any) {
      const errorMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        sender: 'assistant',
        text: `Unable to retrieve regulatory analysis: ${err.message || 'The server encountered an error processing your query.'}`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        isError: true
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const toggleCitations = (msgId: string) => {
    setExpandedCitations((prev) => ({
      ...prev,
      [msgId]: !prev[msgId]
    }));
  };

  const handleFeedback = (msgId: string, type: 'up' | 'down') => {
    setFeedback((prev) => ({
      ...prev,
      [msgId]: prev[msgId] === type ? null : type
    }));
  };

  const handleResetChat = () => {
    if (messages.length > 0 && window.confirm('Clear current chat conversation history?')) {
      setMessages([]);
    }
  };

  return (
    <div className={`glass-panel border-0 flex flex-col min-h-0 ${className || 'h-full min-h-[580px]'}`}>
      {/* Botanical Hero / Assistant Header */}
      <div className="botanical-gradient-hero p-4 text-white flex items-center justify-between border-b border-[#163C27]/20 shrink-0">
        <div className="flex items-center space-x-3.5 relative z-10">
          <div className="w-9 h-9 rounded-2xl bg-white/12 backdrop-blur-md flex items-center justify-center border border-white/20 text-[#10B981] shadow-xs shrink-0">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center space-x-2.5">
              <h2 className="text-sm sm:text-base font-bold tracking-tight text-white flex items-center gap-1.5 font-serif-heading">
                Regulatory & IP Assistant
              </h2>
              <span className="inline-flex items-center gap-1.5 text-[10px] font-bold bg-white/12 text-[#E8EFE9] px-2.5 py-0.5 rounded-full border border-white/15 backdrop-blur-md">
                <span className="w-1.5 h-1.5 rounded-full bg-[#10B981] animate-pulse" />
                AI Agentic RAG Active
              </span>
            </div>
            <p className="text-[11px] text-[#E8EFE9]/80 truncate max-w-[240px] sm:max-w-xs mt-0.5">
              {productName ? `Formulation Context: ${productName}` : 'Grounding in AYUSH Statutes & TKDL Corpus'}
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2 relative z-10">
          {messages.length > 0 && (
            <button
              onClick={handleResetChat}
              title="Reset Conversation"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-xs font-semibold text-white transition cursor-pointer border border-white/15 backdrop-blur-md"
            >
              <RotateCcw className="w-3 h-3" />
              <span className="hidden sm:inline text-[11px]">New Session</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Message Canvas */}
      <div className="flex-1 p-4 sm:p-6 overflow-y-auto space-y-5 overscroll-contain min-h-0 relative">
        <div className="max-w-3xl mx-auto w-full space-y-5 pb-24">
          {/* Welcome view when thread is empty */}
          {messages.length === 0 && (
            <motion.div 
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              className="py-8 text-center space-y-6"
            >
              <div className="w-16 h-16 rounded-3xl bg-[#E8EFE9] border border-[#163C27]/12 mx-auto flex items-center justify-center text-[#163C27] shadow-sm">
                <Scale className="w-8 h-8 text-[#163C27]" />
              </div>

              <div className="space-y-2">
                <h3 className="text-xl sm:text-2xl font-bold text-[#14281D] tracking-tight font-serif-heading">
                  Regulatory Intelligence for {productName || 'Formulation'}
                </h3>
                <p className="text-xs sm:text-sm text-[#526456] max-w-lg mx-auto leading-relaxed">
                  Screen Section 3(p) TKDL exclusions, generate Rule 158B licensing roadmaps, and audit biological resource sourcing under NBA guidelines.
                </p>
              </div>

              {/* Suggested Query Tags */}
              <div className="text-left space-y-3 pt-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#637365] px-1 block text-center">
                  Recommended Agent Audits
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {SAMPLE_PROMPTS.map((prompt, idx) => (
                    <motion.button
                      key={idx}
                      whileHover={{ y: -2 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => handleSend(prompt.query)}
                      className="p-4 rounded-2xl border border-[#163C27]/08 bg-white/90 hover:bg-white hover:border-[#163C27]/20 transition-all text-left shadow-xs cursor-pointer group"
                    >
                      <div className="flex items-center space-x-2 mb-1.5">
                        <span className="text-base">{prompt.icon}</span>
                        <span className="text-xs font-bold text-[#163C27] group-hover:text-[#10B981] transition-colors">
                          {prompt.label}
                        </span>
                      </div>
                      <p className="text-xs text-[#526456] line-clamp-2 leading-relaxed">
                        {prompt.query}
                      </p>
                    </motion.button>
                  ))}
                </div>
              </div>
            </motion.div>
          )}

          {/* Messages Stream */}
          <AnimatePresence initial={false}>
            {messages.map((msg) => (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2, ease: 'easeOut' }}
                className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'} space-y-2`}
              >
                {/* User Message Bubble */}
                {msg.sender === 'user' ? (
                  <div className="max-w-[85%] sm:max-w-[75%] rounded-2xl rounded-tr-xs bg-[#163C27] text-white p-4 shadow-sm border border-[#163C27]">
                    <p className="text-xs sm:text-sm leading-relaxed whitespace-pre-wrap font-sans">{msg.text}</p>
                    <div className="mt-1 text-right">
                      <span className="text-[10px] text-[#E8EFE9]/70">{msg.timestamp}</span>
                    </div>
                  </div>
                ) : (
                  /* Assistant Response Card */
                  <div className="w-full max-w-[98%] sm:max-w-[95%] rounded-2xl bg-white/95 backdrop-blur-md border border-[#163C27]/10 p-5 sm:p-6 shadow-md space-y-4">
                    {/* Header Strip */}
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#163C27]/08 pb-3.5">
                      <div className="flex items-center space-x-2">
                        <div className="w-6 h-6 rounded-lg bg-[#163C27] text-white flex items-center justify-center shadow-xs">
                          <Leaf className="w-3.5 h-3.5 text-[#10B981]" />
                        </div>
                        <span className="text-xs font-bold text-[#14281D]">IP-SAKTI Intelligence</span>
                      </div>

                      {msg.data && (
                        <div className="flex items-center space-x-2">
                          <span className="text-[11px] text-[#637365] font-semibold hidden sm:inline">Confidence:</span>
                          <span className={`px-2.5 py-0.5 text-[11px] font-bold rounded-full border ${
                            msg.data.confidence === 'HIGH' 
                              ? 'bg-[#E8EFE9] text-[#163C27] border-[#10B981]/30' 
                              : msg.data.confidence === 'MEDIUM' 
                              ? 'bg-[#FEFAF0] text-[#C98A2C] border-[#F2DEB1]' 
                              : 'bg-[#FDF2F0] text-[#E05D44] border-[#E05D44]/25'
                          }`}>
                            {msg.data.confidence} CONFIDENCE
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Markdown Body */}
                    <div className="prose prose-sm max-w-none text-[#14281D] leading-relaxed">
                      <ReactMarkdown
                        components={{
                          h1: ({node, ...props}) => <h3 className="text-base font-bold text-[#163C27] mt-3 mb-2 font-serif-heading" {...props} />,
                          h2: ({node, ...props}) => <h4 className="text-sm font-bold text-[#163C27] mt-3 mb-1.5 font-serif-heading" {...props} />,
                          h3: ({node, ...props}) => <h5 className="text-xs font-bold text-[#2D6A4F] mt-2 mb-1" {...props} />,
                          p: ({node, ...props}) => <p className="mb-2.5 leading-relaxed text-xs sm:text-sm text-[#14281D]" {...props} />,
                          ul: ({node, ...props}) => <ul className="list-disc pl-5 space-y-1 my-2 text-xs sm:text-sm text-[#27382C]" {...props} />,
                          ol: ({node, ...props}) => <ol className="list-decimal pl-5 space-y-1 my-2 text-xs sm:text-sm text-[#27382C]" {...props} />,
                          li: ({node, ...props}) => <li className="leading-relaxed" {...props} />,
                          strong: ({node, ...props}) => <strong className="font-semibold text-[#163C27]" {...props} />,
                          blockquote: ({node, ...props}) => (
                            <blockquote className="border-l-3 border-[#10B981] bg-[#E8EFE9]/40 pl-3 py-1.5 my-2 italic text-xs text-[#27382C] rounded-r-lg" {...props} />
                          ),
                        }}
                      >
                        {msg.text}
                      </ReactMarkdown>
                    </div>

                    {/* Evidence & Reasoning Note */}
                    {msg.data?.evidence_reason && (
                      <div className="rounded-xl bg-[#E8EFE9]/50 border border-[#163C27]/10 p-3.5 text-xs text-[#27382C] flex items-start space-x-2.5">
                        <Info className="w-4 h-4 text-[#163C27] shrink-0 mt-0.5" />
                        <div className="leading-relaxed">
                          <span className="font-bold text-[#163C27]">Evidence Evaluation: </span>
                          {msg.data.evidence_reason}
                        </div>
                      </div>
                    )}

                    {/* Human Verification Notice */}
                    {msg.data?.verification_needed && msg.data.verification_needed.length > 0 && (
                      <div className="rounded-xl bg-[#FDF2F0] border border-[#E05D44]/20 p-3.5 text-xs text-[#E05D44] space-y-1.5">
                        <div className="flex items-center font-bold space-x-1.5">
                          <ShieldAlert className="w-4 h-4 text-[#E05D44]" />
                          <span>Recommended Legal & Technical Verification:</span>
                        </div>
                        <ul className="list-disc pl-5 space-y-1 text-[#C04832]">
                          {msg.data.verification_needed.map((item, idx) => (
                            <li key={idx}>{item}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Expandable Citations Drawer */}
                    {msg.data?.citations && msg.data.citations.length > 0 && (
                      <div className="border-t border-[#163C27]/08 pt-3">
                        <button
                          onClick={() => toggleCitations(msg.id)}
                          className="flex items-center justify-between w-full text-xs font-semibold text-[#163C27] hover:text-[#10B981] py-1 transition cursor-pointer"
                        >
                          <div className="flex items-center space-x-1.5">
                            <BookOpen className="w-4 h-4 text-[#163C27]" />
                            <span>Grounding Legal Citations ({msg.data.citations.length})</span>
                          </div>
                          {expandedCitations[msg.id] ? (
                            <ChevronUp className="w-4 h-4 text-[#637365]" />
                          ) : (
                            <ChevronDown className="w-4 h-4 text-[#637365]" />
                          )}
                        </button>

                        {expandedCitations[msg.id] && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3"
                          >
                            {msg.data.citations.map((c, cIdx) => (
                              <div key={cIdx} className="rounded-xl bg-[#F7F4EC] border border-[#163C27]/10 p-3 text-xs space-y-1.5 shadow-2xs">
                                <div className="flex items-center justify-between">
                                  <span className="font-bold text-[#163C27] bg-[#E8EFE9] px-2 py-0.5 rounded-full text-[10px]">
                                    [{c.citation_id}]
                                  </span>
                                  <span className="text-[10px] font-mono text-[#637365]">
                                    {c.doc_id}
                                  </span>
                                </div>
                                <h6 className="font-bold text-[#14281D] leading-snug">{c.title}</h6>
                                <p className="text-[11px] text-[#526456] line-clamp-3 bg-white/60 p-2 rounded-lg border border-[#163C27]/05 italic">
                                  "{c.supported_text}"
                                </p>
                                <div className="text-[10px] font-semibold text-[#163C27]">
                                  Authority: {c.authority} {c.section ? `• Section ${c.section}` : ''}
                                </div>
                              </div>
                            ))}
                          </motion.div>
                        )}
                      </div>
                    )}

                    {/* Footer Bar: Copy & Feedback */}
                    <div className="flex items-center justify-between pt-2 border-t border-[#163C27]/05 text-xs text-[#637365]">
                      <span className="text-[10px] font-mono text-[#637365]">
                        {msg.timestamp}
                      </span>

                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => handleCopy(msg.id, msg.text)}
                          className="p-1 rounded-md hover:bg-[#E8EFE9] text-[#637365] hover:text-[#163C27] transition cursor-pointer"
                          title="Copy response"
                        >
                          {copiedId === msg.id ? <Check className="w-3.5 h-3.5 text-[#10B981]" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                        <button
                          onClick={() => handleFeedback(msg.id, 'up')}
                          className={`p-1 rounded-md hover:bg-[#E8EFE9] transition cursor-pointer ${feedback[msg.id] === 'up' ? 'text-[#10B981]' : 'text-[#637365]'}`}
                        >
                          <ThumbsUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleFeedback(msg.id, 'down')}
                          className={`p-1 rounded-md hover:bg-[#FDF2F0] transition cursor-pointer ${feedback[msg.id] === 'down' ? 'text-[#E05D44]' : 'text-[#637365]'}`}
                        >
                          <ThumbsDown className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </motion.div>
            ))}
          </AnimatePresence>

          {/* Typing Indicator */}
          {loading && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-center space-x-3 p-4 rounded-2xl bg-white/90 border border-[#163C27]/10 w-max"
            >
              <div className="w-6 h-6 rounded-lg bg-[#163C27] flex items-center justify-center">
                <Sparkles className="w-3.5 h-3.5 text-[#10B981] animate-spin" />
              </div>
              <div className="flex items-center space-x-1.5">
                <span className="w-2 h-2 rounded-full bg-[#10B981] animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="w-2 h-2 rounded-full bg-[#10B981] animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-2 h-2 rounded-full bg-[#10B981] animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
              <span className="text-xs font-semibold text-[#163C27]">Analyzing Statutes & TKDL Corpus...</span>
            </motion.div>
          )}

          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Floating Chat Input Dock (24px floating base) */}
      <div className="p-4 bg-transparent shrink-0 relative z-20">
        <div className="max-w-3xl mx-auto space-y-2">
          {/* Quick Action Tag Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            {SAMPLE_PROMPTS.map((item, idx) => (
              <motion.button
                key={idx}
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.96 }}
                onClick={() => handleSend(item.query)}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/90 backdrop-blur-md border border-[#163C27]/10 hover:border-[#163C27]/25 hover:bg-white text-[11px] font-semibold text-[#163C27] shadow-2xs whitespace-nowrap cursor-pointer transition-all"
              >
                <span>{item.icon}</span>
                <span>{item.label}</span>
              </motion.button>
            ))}
          </div>

          {/* Frosted Glass Input Container */}
          <div className="relative rounded-2xl bg-white/85 backdrop-blur-md border border-[#163C27]/12 shadow-lg focus-within:border-[#163C27] focus-within:ring-2 focus-within:ring-[#10B981]/20 transition-all">
            <textarea
              ref={textareaRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={`Ask about ${productName || 'formulation'} regulatory compliance, Section 3(p), or TKDL...`}
              rows={1}
              className="w-full py-3.5 pl-4 pr-24 text-xs sm:text-sm bg-transparent text-[#14281D] placeholder-[#637365] outline-none resize-none min-h-[46px] max-h-[140px]"
            />

            <div className="absolute right-2 bottom-2 flex items-center gap-1">
              <button
                onClick={handleMicClick}
                className={`p-2 rounded-xl transition-all shadow-xs cursor-pointer flex items-center justify-center ${
                  isRecording 
                    ? 'bg-red-500 hover:bg-red-600 text-white animate-pulse' 
                    : 'bg-transparent text-[#163C27] hover:bg-[#10B981]/10'
                }`}
                title={isRecording ? "Stop Recording" : "Speak in Hindi"}
              >
                {isRecording ? <Square className="w-4 h-4 fill-current" /> : <Mic className="w-4 h-4" />}
              </button>

              <button
                onClick={() => handleSend()}
                disabled={!input.trim() || loading || isRecording}
                className="p-2 rounded-xl bg-[#163C27] hover:bg-[#10B981] disabled:opacity-40 disabled:hover:bg-[#163C27] text-white transition-all shadow-xs cursor-pointer"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

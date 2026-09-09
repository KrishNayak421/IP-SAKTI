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
  Mic,
  MicOff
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
    <div className={`rounded-2xl border border-[#dacdb7] bg-[#fbf7ee] shadow-xs overflow-hidden flex flex-col min-h-0 ${className || 'h-full min-h-[580px]'}`}>
      {/* ChatGPT / Gemini Style Top Header */}
      <div className="bg-gradient-to-r from-[#12442d] via-[#1b5e3a] to-[#246b43] p-4 text-white flex items-center justify-between border-b border-[#0f3b27] shrink-0">
        <div className="flex items-center space-x-3">
          <div className="w-9 h-9 rounded-xl bg-white/10 backdrop-blur-xs flex items-center justify-center border border-white/20 text-[#f5ebd7] shadow-xs shrink-0">
            <Sparkles className="w-4 h-4 text-[#f6d89b]" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h2 className="text-sm sm:text-base font-bold tracking-tight text-white flex items-center gap-1.5 font-serif-heading">
                Regulatory & IP Assistant
              </h2>
              <span className="text-[10px] font-bold bg-[#ffffff]/15 text-[#e5f4eb] px-1.5 py-0.2 rounded-full border border-white/10">
                Agentic RAG
              </span>
            </div>
            <p className="text-[11px] text-[#cce5d6] truncate max-w-[220px] sm:max-w-xs">
              {productName ? `Context: ${productName}` : 'Trained on AYUSH Rules & TKDL Corpus'}
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          {messages.length > 0 && (
            <button
              onClick={handleResetChat}
              title="Reset Conversation"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-white transition cursor-pointer border border-white/15"
            >
              <RotateCcw className="w-3 h-3" />
              <span className="hidden sm:inline text-[11px]">New</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Conversation Canvas with isolated scrolling */}
      <div className="flex-1 p-4 sm:p-6 overflow-y-auto space-y-4 bg-[#f7f2e6] overscroll-contain min-h-0">
        <div className="max-w-3xl mx-auto w-full space-y-4">
        {/* Welcome greeting if no messages yet */}
        {messages.length === 0 && (
          <motion.div 
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="py-10 text-center space-y-6"
          >
            <div className="w-16 h-16 rounded-2xl bg-[#e5efe8] border border-[#c4e0ce] mx-auto flex items-center justify-center text-[#1b5e3a] shadow-xs">
              <Scale className="w-8 h-8" />
            </div>

            <div className="space-y-2">
              <h3 className="text-xl sm:text-2xl font-bold text-[#18261b] tracking-tight font-serif-heading">
                Ask about {productName || 'this Ayurvedic Product'}
              </h3>
              <p className="text-xs sm:text-sm text-[#5a6b5d] max-w-lg mx-auto leading-relaxed">
                Query our agentic legal RAG assistant to verify Section 3(p) TKDL exclusions, Rule 158B documentation mandates, and National Biodiversity Authority compliance.
              </p>
            </div>

            {/* Quick suggested chips */}
            <div className="text-left space-y-3 pt-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#697a6c] px-1 block text-center">
                Suggested Regulatory Inquiries
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {SAMPLE_PROMPTS.map((prompt, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleSend(prompt.query)}
                    className="p-3.5 rounded-xl border border-[#dacdb7] bg-[#fcfaf6] hover:bg-[#f3ece0] hover:border-[#b8a78e] transition-all text-left group shadow-xs cursor-pointer"
                  >
                    <div className="flex items-center space-x-2 mb-1">
                      <span className="text-base">{prompt.icon}</span>
                      <span className="text-xs font-bold text-[#1b5e3a] group-hover:text-[#12442d]">
                        {prompt.label}
                      </span>
                    </div>
                    <p className="text-xs text-[#526356] line-clamp-2 leading-relaxed">
                      {prompt.query}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          </motion.div>
        )}

        {/* Message Thread */}
        <AnimatePresence initial={false}>
          {messages.map((msg) => (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
              className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'} space-y-2`}
            >
              {/* User Message Bubble */}
              {msg.sender === 'user' ? (
                <div className="max-w-[85%] sm:max-w-[75%] rounded-2xl rounded-tr-xs bg-[#1b5e3a] text-white p-4 shadow-sm border border-[#144a2e]">
                  <p className="text-sm sm:text-base leading-relaxed whitespace-pre-wrap">{msg.text}</p>
                  <div className="mt-1 text-right">
                    <span className="text-[10px] text-[#c0decb]">{msg.timestamp}</span>
                  </div>
                </div>
              ) : (
                /* Assistant Message Bubble (Gemini/ChatGPT Style) */
                <div className="w-full max-w-[95%] sm:max-w-[90%] rounded-2xl rounded-tl-xs bg-[#fcfaf6] border border-[#dacdb7] p-5 sm:p-6 shadow-xs space-y-4">
                  {/* Top Bar: Bot badge, Confidence, Timestamp */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#eee7da] pb-3">
                    <div className="flex items-center space-x-2">
                      <div className="w-6 h-6 rounded-md bg-[#1b5e3a] text-[#f7f3e8] flex items-center justify-center">
                        <Leaf className="w-3.5 h-3.5" />
                      </div>
                      <span className="text-xs font-bold text-[#144e34]">IP-SAKTI Regulatory Intelligence</span>
                    </div>

                    {msg.data && (
                      <div className="flex items-center space-x-2">
                        <span className="text-xs text-[#6e7e72] font-medium hidden sm:inline">Confidence:</span>
                        <span className={`px-2 py-0.5 text-xs font-bold rounded-full border ${
                          msg.data.confidence === 'HIGH' 
                            ? 'bg-[#e7f6ec] text-[#136639] border-[#b9e5c7]' 
                            : msg.data.confidence === 'MEDIUM' 
                            ? 'bg-[#fef7ea] text-[#9c6a15] border-[#fae2b6]' 
                            : 'bg-[#fef0f0] text-[#a82929] border-[#fac7c7]'
                        }`}>
                          {msg.data.confidence} CONFIDENCE
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Main Answer Markdown Content */}
                  <div className="prose prose-sm max-w-none text-[#1e2e22] leading-relaxed">
                    <ReactMarkdown
                      components={{
                        h1: ({node, ...props}) => <h3 className="text-lg font-bold text-[#144e34] mt-3 mb-2" {...props} />,
                        h2: ({node, ...props}) => <h4 className="text-base font-bold text-[#144e34] mt-3 mb-1.5" {...props} />,
                        h3: ({node, ...props}) => <h5 className="text-sm font-bold text-[#1b5e3a] mt-2 mb-1" {...props} />,
                        p: ({node, ...props}) => <p className="mb-2.5 leading-relaxed text-sm sm:text-base text-[#243628]" {...props} />,
                        ul: ({node, ...props}) => <ul className="list-disc pl-5 space-y-1 my-2 text-sm text-[#2b3c2f]" {...props} />,
                        ol: ({node, ...props}) => <ol className="list-decimal pl-5 space-y-1 my-2 text-sm text-[#2b3c2f]" {...props} />,
                        li: ({node, ...props}) => <li className="leading-relaxed" {...props} />,
                        strong: ({node, ...props}) => <strong className="font-semibold text-[#12442d]" {...props} />,
                        blockquote: ({node, ...props}) => (
                          <blockquote className="border-l-3 border-[#2d7a4f] bg-[#f8f5ee] pl-3 py-1.5 my-2 italic text-xs sm:text-sm text-[#46574a] rounded-r" {...props} />
                        ),
                      }}
                    >
                      {msg.text}
                    </ReactMarkdown>
                  </div>

                  {/* Evidence & Reasoning Note */}
                  {msg.data?.evidence_reason && (
                    <div className="rounded-xl bg-[#f7f4ed] border border-[#e5dccf] p-3 text-xs text-[#4b5c4f] flex items-start space-x-2.5">
                      <Info className="w-4 h-4 text-[#1b5e3a] shrink-0 mt-0.5" />
                      <div className="leading-relaxed">
                        <span className="font-semibold text-[#1a291e]">Evidence Evaluation: </span>
                        {msg.data.evidence_reason}
                      </div>
                    </div>
                  )}

                  {/* Human Verification Notice */}
                  {msg.data?.verification_needed && msg.data.verification_needed.length > 0 && (
                    <div className="rounded-xl bg-[#fff8eb] border border-[#f5deaa] p-3.5 text-xs text-[#8c590b] space-y-1.5">
                      <div className="flex items-center font-semibold text-[#7c4f08] space-x-1.5">
                        <ShieldAlert className="w-4 h-4" />
                        <span>Recommended Legal & Technical Verification:</span>
                      </div>
                      <ul className="list-disc pl-5 space-y-1 text-[#8c590b]">
                        {msg.data.verification_needed.map((item, idx) => (
                          <li key={idx}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Expandable Citations Drawer */}
                  {msg.data?.citations && msg.data.citations.length > 0 && (
                    <div className="border-t border-[#eee7da] pt-3">
                      <button
                        onClick={() => toggleCitations(msg.id)}
                        className="flex items-center justify-between w-full text-xs font-semibold text-[#1b5e3a] hover:text-[#12442d] py-1 transition cursor-pointer"
                      >
                        <div className="flex items-center space-x-1.5">
                          <BookOpen className="w-4 h-4 text-[#1b5e3a]" />
                          <span>Grounding Legal Citations ({msg.data.citations.length})</span>
                        </div>
                        {expandedCitations[msg.id] ? (
                          <ChevronUp className="w-4 h-4 text-[#667768]" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-[#667768]" />
                        )}
                      </button>

                      {expandedCitations[msg.id] && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3"
                        >
                          {msg.data.citations.map((c, cIdx) => (
                            <div key={cIdx} className="rounded-xl bg-[#faf7f0] border border-[#ded5c5] p-3 text-xs space-y-1.5 shadow-2xs">
                              <div className="flex items-center justify-between">
                                <span className="font-bold text-[#144e34] bg-[#e7f3ec] px-1.5 py-0.5 rounded text-[11px]">
                                  [{c.citation_id}]
                                </span>
                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold flex items-center gap-1 ${
                                  c.status === 'SUPPORTED' ? 'bg-[#e5f6eb] text-[#136639]' :
                                  c.status === 'UNSUPPORTED' ? 'bg-[#fef0f0] text-[#a82929]' : 'bg-[#fef7ea] text-[#9c6a15]'
                                }`}>
                                  {c.status === 'SUPPORTED' && <CheckCircle2 className="w-3 h-3" />}
                                  {c.status}
                                </span>
                              </div>
                              <h5 className="font-semibold text-[#1c291e]">{c.title}</h5>
                              <p className="text-[11px] text-[#637365]">
                                {c.authority} {c.section ? `• ${c.section}` : ''} {c.page ? `• p. ${c.page}` : ''}
                              </p>
                              {c.supported_text && (
                                <p className="italic text-[#4a5a4d] border-l-2 border-[#b8ab97] pl-2 mt-1 text-[11px] bg-white/50 p-1 rounded-r">
                                  "{c.supported_text}"
                                </p>
                              )}
                            </div>
                          ))}
                        </motion.div>
                      )}
                    </div>
                  )}

                  {/* Message Bottom Action Bar: Copy, Feedback, Disclaimer */}
                  <div className="flex flex-wrap items-center justify-between pt-2 border-t border-[#f0e9dc] text-xs text-[#708073]">
                    <div className="flex items-center space-x-3">
                      <button
                        onClick={() => handleCopy(msg.id, msg.text)}
                        className="inline-flex items-center gap-1 hover:text-[#1b5e3a] transition cursor-pointer text-[11px] font-medium"
                      >
                        {copiedId === msg.id ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-[#1b5e3a]" />
                            <span className="text-[#1b5e3a]">Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>

                      <div className="h-3 w-[1px] bg-[#dcd2c2]" />

                      <div className="flex items-center space-x-1">
                        <button
                          onClick={() => handleFeedback(msg.id, 'up')}
                          className={`p-1 rounded hover:bg-[#efe8da] transition cursor-pointer ${
                            feedback[msg.id] === 'up' ? 'text-[#1b5e3a]' : ''
                          }`}
                          title="Helpful response"
                        >
                          <ThumbsUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleFeedback(msg.id, 'down')}
                          className={`p-1 rounded hover:bg-[#efe8da] transition cursor-pointer ${
                            feedback[msg.id] === 'down' ? 'text-[#a82929]' : ''
                          }`}
                          title="Needs improvement"
                        >
                          <ThumbsDown className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <span className="text-[10px] text-[#869689]">{msg.timestamp}</span>
                  </div>
                </div>
              )}
            </motion.div>
          ))}
        </AnimatePresence>

        {/* Loading / Thinking State */}
        {loading && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-start space-x-3"
          >
            <div className="w-8 h-8 rounded-lg bg-[#1b5e3a] text-white flex items-center justify-center shrink-0 shadow-xs">
              <Leaf className="w-4 h-4" />
            </div>
            <div className="rounded-2xl rounded-tl-xs bg-[#ffffff] border border-[#ded5c5] p-4 shadow-xs space-y-2">
              <div className="flex items-center space-x-2">
                <div className="w-2 h-2 rounded-full bg-[#1b5e3a] animate-ping" />
                <span className="text-xs font-semibold text-[#144e34]">
                  Analyzing query against Pinecone AYUSH legal corpus & TKDL exclusions...
                </span>
              </div>
              <div className="flex space-x-1.5 pt-1">
                <div className="w-2 h-2 rounded-full bg-[#2d7a4f] animate-bounce [animation-delay:-0.3s]"></div>
                <div className="w-2 h-2 rounded-full bg-[#2d7a4f] animate-bounce [animation-delay:-0.15s]"></div>
                <div className="w-2 h-2 rounded-full bg-[#2d7a4f] animate-bounce"></div>
              </div>
            </div>
          </motion.div>
        )}

        <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Suggested chips row if conversation is underway */}
      {messages.length > 0 && !loading && (
        <div className="px-4 sm:px-6 py-2 bg-[#ede5d4] border-t border-[#dacdb7] flex items-center space-x-2 overflow-x-auto text-xs no-scrollbar">
          <span className="text-[11px] font-semibold text-[#5e6e61] shrink-0">Quick Ask:</span>
          {SAMPLE_PROMPTS.map((p, idx) => (
            <button
              key={idx}
              onClick={() => handleSend(p.query)}
              className="shrink-0 px-2.5 py-1 rounded-full bg-[#fcfaf6] border border-[#dacdb7] hover:border-[#1b5e3a] text-[#1b5e3a] hover:bg-[#eaf3ed] transition text-[11px] font-medium cursor-pointer"
            >
              {p.icon} {p.label}
            </button>
          ))}
        </div>
      )}

      {/* ChatGPT / Gemini Floating Bottom Input Area */}
      <div className="p-4 sm:p-5 bg-[#f6efe1] border-t border-[#dacdb7]">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="relative max-w-4xl mx-auto"
        >
          <div className="relative rounded-2xl border-2 border-[#d0c2ad] bg-[#faf6ec] focus-within:border-[#1b5e3a] focus-within:bg-[#ffffff] transition shadow-xs">
            <textarea
              ref={textareaRef}
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={loading}
              placeholder="Ask a regulatory or IP question (e.g. Can this formulation be patented under Section 3(p)?)..."
              className="w-full px-4 py-3.5 pr-24 text-sm text-[#1b2a1f] placeholder-[#809082] bg-transparent outline-none resize-none min-h-[50px] max-h-[140px]"
            />

            <div className="absolute right-2.5 bottom-2.5 flex items-center space-x-2">
              <button
                type="button"
                onClick={handleMicClick}
                className={`w-9 h-9 rounded-xl flex items-center justify-center transition shadow-xs cursor-pointer ${
                  isRecording 
                    ? 'bg-red-500 hover:bg-red-600 text-white animate-pulse' 
                    : 'bg-[#ede5d4] hover:bg-[#e0d5c0] text-[#1b5e3a]'
                }`}
                title={isRecording ? "Stop recording" : "Start voice input (Hindi)"}
              >
                {isRecording ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="w-9 h-9 rounded-xl bg-[#1b5e3a] hover:bg-[#134e34] disabled:bg-[#d5cbbe] disabled:cursor-not-allowed text-white flex items-center justify-center transition shadow-xs cursor-pointer"
                title="Send query"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between mt-2 px-1 text-[11px] text-[#78887a]">
            <span>Press <kbd className="px-1 py-0.5 bg-[#f0e9dc] rounded text-[10px] text-[#4d5c50] border border-[#dcd2c2]">Enter</kbd> to send, <kbd className="px-1 py-0.5 bg-[#f0e9dc] rounded text-[10px] text-[#4d5c50] border border-[#dcd2c2]">Shift + Enter</kbd> for new line</span>
            <span className="hidden sm:inline italic">AI Informational Assessment • Not Legal Advice</span>
          </div>
        </form>
      </div>
    </div>
  );
}

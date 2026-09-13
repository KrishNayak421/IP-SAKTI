'use client';

import React, { useEffect, useState, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { productApi, agentApi, chatApi, connectorsApi, voiceApi, ChatConnector } from '@/lib/api';
import ProductDossier from '@/components/ProductDossier';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { useAuth } from '@/context/AuthContext';
import ReactMarkdown from 'react-markdown';
import {
  Plus,
  MessageSquare,
  SendHorizontal,
  Bot,
  User,
  LayoutGrid,
  Compass,
  AlertTriangle,
  Shield,
  ArrowLeft,
  Mic,
  Square,
  X,
  RotateCcw,
  Sparkles,
  Network,
  Brain,
  CheckCircle2,
  Pencil,
  Trash2,
  Check,
  Search
} from 'lucide-react';

interface Message {
  id: string;
  sender: 'user' | 'agent';
  text: string;
  timestamp: string;
  citations?: { title: string; ref: string; snippet: string }[];
  quick_actions?: { label: string; url: string; type: string }[];
}

export default function ProductWorkstationPage() {
  const { user } = useAuth();
  const params = useParams();
  const productId = Number(params.id);

  const getGreetingName = () => {
    if (!user?.name?.trim()) {
      return user?.email ? user.email.split('@')[0] : '';
    }
    const parts = user.name.trim().split(/\s+/);
    if (['dr.', 'dr', 'mr.', 'mr', 'ms.', 'ms', 'mrs.', 'mrs', 'prof.', 'prof'].includes(parts[0].toLowerCase()) && parts.length > 1) {
      return `${parts[0]} ${parts[1]}`;
    }
    return parts[0];
  };
  const displayName = getGreetingName();

  const [product, setProduct] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Chat State
  const [sessions, setSessions] = useState<any[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<number | null>(null);
  
  // Dossier State
  const [showDossier, setShowDossier] = useState(false);

  // Chat Session Rename / Delete State
  const [editingSessionId, setEditingSessionId] = useState<number | null>(null);
  const [editingTitle, setEditingTitle] = useState('');
  const [deletingSessionId, setDeletingSessionId] = useState<number | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const renameInputRef = useRef<HTMLInputElement>(null);

  const [unfoldipStatus, setUnfoldipStatus] = useState<string>('not_connected');
  const [isPopoverOpen, setIsPopoverOpen] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);

  // Patent Search Connector State
  const [activeConnectors, setActiveConnectors] = useState<ChatConnector[]>([]);
  const [isConnectorMenuOpen, setIsConnectorMenuOpen] = useState(false);
  const connectorMenuRef = useRef<HTMLDivElement>(null);

  const [inputPrompt, setInputPrompt] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [activeStreamingId, setActiveStreamingId] = useState<string | null>(null);
  const [streamingStatus, setStreamingStatus] = useState<string>('');
  const abortControllerRef = useRef<AbortController | null>(null);
  const tokenQueueRef = useRef<{ id: string; text: string }>({ id: '', text: '' });
  const isDoneRef = useRef<boolean>(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [isRecording, setIsRecording] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<BlobPart[]>([]);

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

  // Citation Sidebar State
  const [activeCitation, setActiveCitation] = useState<any>(null);

  const [loadingStep, setLoadingStep] = useState(0);
  const loadingSteps = [
    "Analyzing question...",
    "Converting to vectors...",
    "Passing through Agents...",
    "Searching Vector DB...",
    "Synthesizing LLM response..."
  ];

  const chatEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    loadData();
    loadSessions();
    checkUnfoldipStatus();
  }, [productId]);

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
      const res = await connectorsApi.getConnectUrl('unfoldip', window.location.href);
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
  }, [messages, isProcessing, loadingStep]);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isProcessing) {
      setLoadingStep(0);
      interval = setInterval(() => {
        setLoadingStep(prev => (prev < loadingSteps.length - 1 ? prev + 1 : prev));
      }, 1500);
    }
    return () => clearInterval(interval);
  }, [isProcessing]);

  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.style.height = 'auto';
      const scrollHeight = inputRef.current.scrollHeight;
      inputRef.current.style.height = `${Math.max(44, Math.min(scrollHeight, 200))}px`;
    }
  }, [inputPrompt]);

  const loadData = async () => {
    try {
      setLoading(true);
      const prodData = await productApi.get(productId);
      setProduct(prodData);
    } catch (err) {
      setProduct({
        id: productId || 3,
        name: 'Triphala Churna',
      });
    } finally {
      setLoading(false);
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  };

  const loadSessions = async () => {
    try {
      const sess = await chatApi.getSessions(productId);
      setSessions(sess || []);
    } catch (err) {
      console.error("Failed to load sessions", err);
    }
  };

  const selectSession = async (sessionId: number) => {
    setActiveSessionId(sessionId);
    setShowDossier(false);
    setMessages([]); // Clear while loading
    try {
      const msgs = await chatApi.getMessages(sessionId);
      if (msgs) {
        setMessages(msgs.map((m: any) => ({
          id: `db-${m.id}`,
          sender: m.sender,
          text: m.text,
          timestamp: new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ' IST',
          citations: m.citations
        })));
      }
    } catch (err) {
      console.error("Failed to load messages", err);
    }
    setTimeout(() => inputRef.current?.focus(), 100);
  };

  const handleNewChat = () => {
    setActiveSessionId(null);
    setMessages([]);
    setEditingSessionId(null);
    setDeletingSessionId(null);
    setShowDossier(false);
    setTimeout(() => inputRef.current?.focus(), 100);
  };

  const handleStartRename = (sess: any, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setEditingSessionId(sess.id);
    setEditingTitle(sess.title);
    setDeletingSessionId(null);
    setTimeout(() => renameInputRef.current?.focus(), 50);
  };

  const handleSaveRename = async (sessionId: number, e?: React.FormEvent | React.MouseEvent) => {
    if (e) e.stopPropagation();
    const trimmed = editingTitle.trim();
    if (!trimmed) return;
    try {
      const updated = await chatApi.updateSession(sessionId, trimmed);
      setSessions(prev => prev.map(s => s.id === sessionId ? { ...s, title: updated.title } : s));
      setEditingSessionId(null);
      setEditingTitle('');
    } catch (err: any) {
      console.error("Failed to rename session", err);
      alert(err.message || "Failed to rename chat");
    }
  };

  const handleCancelRename = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setEditingSessionId(null);
    setEditingTitle('');
  };

  const handleDeleteSession = async (sessionId: number, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setIsDeleting(true);
    try {
      await chatApi.deleteSession(sessionId);
      setSessions(prev => prev.filter(s => s.id !== sessionId));
      if (activeSessionId === sessionId) {
        handleNewChat();
      }
      setDeletingSessionId(null);
    } catch (err: any) {
      console.error("Failed to delete session", err);
      alert(err.message || "Failed to delete chat");
    } finally {
      setIsDeleting(false);
    }
  };

  const handleSendPrompt = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!inputPrompt.trim() || isProcessing) return;

    const text = inputPrompt.trim();
    setInputPrompt('');

    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ' IST';
    const tempUserMsgId = `user-temp-${Date.now()}`;
    const userMsg: Message = {
      id: tempUserMsgId,
      sender: 'user',
      text: text,
      timestamp: nowTime
    };

    const tempAgentMsgId = `agent-temp-${Date.now()}`;
    const tempAgentMsg: Message = {
      id: tempAgentMsgId,
      sender: 'agent',
      text: '',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ' IST',
      citations: [],
      quick_actions: []
    };

    setMessages((prev) => [...prev, userMsg, tempAgentMsg]);
    setIsProcessing(true);
    setActiveStreamingId(tempAgentMsgId);

    const isPatentSearch = activeConnectors.some(c => c.type === 'patent_search' && c.enabled !== false);
    const initialStatus = isPatentSearch
      ? '🔎 Searching Lens patents...'
      : 'Analyzing question...';
    setStreamingStatus(initialStatus);

    try {
      let currentSessionId: number;
      if (!activeSessionId) {
        // Create a new session
        const title = text.slice(0, 30) + (text.length > 30 ? "..." : "");
        const newSess = await chatApi.createSession(productId, title);
        currentSessionId = newSess.id;
        setActiveSessionId(newSess.id);
        // Add to session list locally
        setSessions(prev => [newSess, ...prev]);
      } else {
        currentSessionId = activeSessionId;
      }

      if (!currentSessionId) {
        throw new Error("Failed to create or determine chat session");
      }

      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      const controller = new AbortController();
      abortControllerRef.current = controller;

      await chatApi.sendMessageStream(
        currentSessionId,
        text,
        {
          onStatus: (statusMsg) => {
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
            if (isPatentSearch) {
              setMessages((prev) =>
                prev.map((m) => {
                  if (m.id === tempAgentMsgId) {
                    return { ...m, text: m.text + token };
                  }
                  return m;
                })
              );
            } else {
              tokenQueueRef.current.id = tempAgentMsgId;
              tokenQueueRef.current.text += token;
            }
          },
          onMeta: (meta) => {
            setMessages((prev) =>
              prev.map((m) => {
                if (m.id === tempAgentMsgId) {
                  return {
                    ...m,
                    citations: meta.citations || [],
                    quick_actions: meta.quick_actions || []
                  };
                }
                return m;
              })
            );
          },
          onUserMessage: (userEvent) => {
            setMessages((prev) =>
              prev.map((m) => {
                if (m.id === tempUserMsgId) {
                  return {
                    ...m,
                    id: `user-db-${userEvent.id}`,
                    timestamp: userEvent.created_at
                      ? new Date(userEvent.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ' IST'
                      : m.timestamp
                  };
                }
                return m;
              })
            );
          },
          onDone: (doneEvent) => {
            isDoneRef.current = true;
            setMessages((prev) =>
              prev.map((m) => {
                if (m.id === tempAgentMsgId) {
                  return {
                    ...m,
                    id: doneEvent.agent_message_id ? `agent-db-${doneEvent.agent_message_id}` : m.id,
                    timestamp: doneEvent.created_at
                      ? new Date(doneEvent.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ' IST'
                      : m.timestamp,
                    citations: doneEvent.citations || m.citations
                  };
                }
                return m;
              })
            );
          },
          onError: (err) => {
            console.error(err);
            tokenQueueRef.current = { id: '', text: '' };
            isDoneRef.current = false;
            setActiveStreamingId(null);
            setStreamingStatus('');
            setMessages((prev) =>
              prev.map((m) => {
                if (m.id === tempAgentMsgId) {
                  return {
                    ...m,
                    text: m.text
                      ? m.text + `\n\n*(Error: ${err.message})*`
                      : 'Sorry, I encountered an error while communicating with the agent backend. Please try again.'
                  };
                }
                return m;
              })
            );
          }
        },
        controller.signal,
        activeConnectors.length > 0 ? activeConnectors : undefined
      );
    } catch (error: any) {
      if (error.name !== 'AbortError') {
        console.error(error);
        tokenQueueRef.current = { id: '', text: '' };
        isDoneRef.current = false;
        const errorMsg: Message = {
          id: `agent-err-${Date.now()}`,
          sender: 'agent',
          text: 'Sorry, I encountered an error while communicating with the agent backend. Please try again.',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ' IST'
        };
        setMessages((prev) => [...prev, errorMsg]);
      }
    } finally {
      setIsProcessing(false);
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  };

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
          const result = await voiceApi.transcribe(audioBlob, 'hi');
          if (result.transcript) {
            setInputPrompt(result.transcript);
          }
        } catch (error) {
          console.error("Transcription error:", error);
          alert("Failed to transcribe audio. Please try again.");
        } finally {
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

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendPrompt();
    }
  };

  const handleCitationClick = (refId: string, citations?: any[]) => {
    if (!citations) return;
    const cite = citations.find(c => c.ref === refId);
    if (cite) {
      setActiveCitation(cite);
    } else {
      setActiveCitation({
        title: "General Regulatory Reference",
        ref: refId,
        snippet: "This is a generic or implicitly inferred provision. Please consult the full text of relevant guidelines like the Drugs & Cosmetics Act or Biological Diversity Act for detailed legal text."
      });
    }
  };

  const preprocessText = (text: string, citations?: any[]) => {
    if (!text) return text;
    // We can have multiple chunk_ids back-to-back: [chunk_id: x][chunk_id: y]
    return text.replace(/\[chunk_id:\s*(.*?)\s*\]/g, (match, refId) => {
      const idx = citations?.findIndex((c: any) => c.ref === refId);
      if (idx !== -1 && idx !== undefined) {
        return `[[${idx + 1}]](citation:${refId})`;
      }
      return `[[*]](citation:${refId})`;
    });
  };

  if (loading) {
    return (
      <ProtectedRoute>
        <div className="h-screen flex flex-col items-center justify-center space-y-3 text-[#123321] bg-[#F7F4EC]">
          <div className="w-8 h-8 border-2 border-[#123321] border-t-transparent rounded-full animate-spin" />
          <p className="text-xs font-mono font-bold">Loading Workstation...</p>
        </div>
      </ProtectedRoute>
    );
  }

  const activeProductName = product?.name || 'Triphala Churna';
  const activeSession = sessions.find(s => s.id === activeSessionId);

  return (
    <ProtectedRoute>
      <div className="h-screen w-full flex bg-[#F7F4EC] text-[#123321] overflow-hidden">

        {/* ======================================================================= */}
        {/* LEFT CHAT HISTORY SIDEBAR */}
        {/* ======================================================================= */}
        <aside className="w-[260px] bg-[#F7F4EC]/80 border-r border-[#123321]/10 flex flex-col shrink-0">

          {/* Top Actions */}
          <div className="p-3 space-y-2">
            <button
              onClick={() => { setShowDossier(true); setActiveSessionId(null); setMessages([]); }}
              className={`w-full text-[#123321] py-2.5 px-3 rounded-lg text-sm font-medium flex items-center gap-2 shadow-sm transition-colors border ${
                showDossier ? 'bg-white border-[#123321]/20 font-bold' : 'bg-transparent hover:bg-white/50 border-transparent'
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
              <span>Product Dossier</span>
            </button>
            <button
              onClick={handleNewChat}
              className={`w-full py-2.5 px-3 rounded-lg text-sm font-medium flex items-center gap-2 shadow-sm transition-colors ${
                !showDossier && activeSessionId === null
                  ? 'bg-[#123321] text-white border border-[#123321]'
                  : 'bg-white text-[#123321] border border-[#123321]/20 hover:bg-[#1B4D31] hover:text-white hover:border-[#1B4D31]'
              }`}
            >
              <Plus className="w-4 h-4" />
              <span>New chat</span>
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-3 py-2 space-y-6">

            <div className="space-y-1">
              <div className="text-sm font-semibold text-[#123321]/50 px-2 py-1 mb-1">Previous Chats</div>
              {sessions.length === 0 ? (
                <div className="text-xs text-[#123321]/40 px-2 italic">No past chats</div>
              ) : (
                sessions.map(sess => {
                  if (editingSessionId === sess.id) {
                    return (
                      <div
                        key={sess.id}
                        className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg bg-white border border-[#10B981] shadow-xs"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <MessageSquare className="w-3.5 h-3.5 shrink-0 text-[#10B981]" />
                        <input
                          ref={renameInputRef}
                          type="text"
                          value={editingTitle}
                          onChange={(e) => setEditingTitle(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleSaveRename(sess.id);
                            } else if (e.key === 'Escape') {
                              e.preventDefault();
                              handleCancelRename();
                            }
                          }}
                          autoFocus
                          className="flex-1 min-w-0 bg-transparent text-[13px] text-[#123321] font-medium outline-none py-0.5 px-1 border-b border-[#123321]/20 focus:border-[#10B981]"
                        />
                        <button
                          type="button"
                          onClick={(e) => handleSaveRename(sess.id, e)}
                          title="Save title"
                          className="p-1 text-emerald-700 hover:text-emerald-900 hover:bg-emerald-50 rounded transition cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => handleCancelRename(e)}
                          title="Cancel"
                          className="p-1 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded transition cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={sess.id}
                      onClick={() => selectSession(sess.id)}
                      className={`group w-full text-left px-2.5 py-2 rounded-lg text-[14px] flex items-center justify-between gap-2 transition cursor-pointer ${activeSessionId === sess.id
                        ? 'bg-[#123321]/10 text-[#123321] font-semibold'
                        : 'hover:bg-[#123321]/5 text-[#123321]/80'
                        }`}
                    >
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <MessageSquare className="w-3.5 h-3.5 shrink-0 opacity-50 group-hover:opacity-75" />
                        <span className="truncate">{sess.title}</span>
                      </div>
                      <div className={`items-center gap-1 shrink-0 ${activeSessionId === sess.id ? 'flex' : 'hidden group-hover:flex'
                        }`}>
                        <button
                          type="button"
                          onClick={(e) => handleStartRename(sess, e)}
                          title="Rename chat"
                          className="p-1 rounded text-[#123321]/50 hover:text-[#123321] hover:bg-[#123321]/10 transition cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setDeletingSessionId(sess.id);
                          }}
                          title="Delete chat"
                          className="p-1 rounded text-[#123321]/50 hover:text-red-600 hover:bg-red-50 transition cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

          </div>

          {/* Bottom Nav / Projects */}
          <div className="p-3 border-t border-[#123321]/10 space-y-1">
            <Link href="/" className="w-full text-left px-2 py-2 rounded-lg hover:bg-[#123321]/5 text-sm text-[#123321]/80 flex items-center gap-2">
              <LayoutGrid className="w-4 h-4 shrink-0 opacity-70" />
              <span>All Products</span>
            </Link>
          </div>
        </aside>

        {/* ======================================================================= */}
        {/* CENTER CONVERSATIONAL STAGE */}
        {/* ======================================================================= */}
        <main className="flex-1 flex flex-col relative cyber-canvas-bg bg-fixed">

          {/* Header Strip */}
          <header className="h-20 shrink-0 w-full z-10 border-b border-[#163C27]/10 bg-white/60 backdrop-blur-md flex items-center justify-between px-6">
            <div className="flex items-center gap-4">
              <Link href="/" className="w-8 h-8 rounded-full bg-white/80 border border-[#163C27]/10 flex items-center justify-center text-[#163C27] hover:bg-white hover:text-[#10B981] hover:shadow-md transition-all backdrop-blur-sm">
                <ArrowLeft className="w-4 h-4" />
              </Link>
              <span className="font-mono text-[13px] font-semibold text-[#123321] tracking-wider uppercase bg-white/60 px-3 py-1.5 rounded-md backdrop-blur-md flex items-center gap-2 border border-[#123321]/5 shadow-sm">
                IP-SAKTI // AYURVEDA IP ASSISTANT <span className="font-bold text-[#10B981] text-[14px]">{activeProductName}</span> {product?.is_classical ? '[CLASSICAL]' : '[PROPRIETARY]'}
              </span>
            </div>
            <div className="flex items-center gap-3">
              <Link href={`/products/${productId}/roadmap`} className="flex items-center gap-2 px-4 py-2 bg-white/80 backdrop-blur-md border border-[#163C27]/15 rounded-xl text-[13px] font-bold text-[#14281D] hover:bg-white hover:border-[#10B981]/50 hover:shadow-md transition-all shadow-sm group">
                <Compass className="w-4 h-4 text-[#10B981] group-hover:scale-110 transition-transform" />
                Regulatory Roadmap
              </Link>
              <Link href={`/products/${productId}/risk-scan`} className="flex items-center gap-2 px-4 py-2 bg-[#FDF2F0] border border-[#E05D44]/20 rounded-xl text-[13px] font-bold text-[#14281D] hover:bg-[#FCE6E2] hover:border-[#E05D44]/40 hover:shadow-md transition-all shadow-sm group">
                <AlertTriangle className="w-4 h-4 text-[#E05D44] group-hover:scale-110 transition-transform" />
                Scan Compliance Risks
              </Link>
              <Link href={`/products/${productId}/ip-strategy`} className="flex items-center gap-2 px-4 py-2 bg-[#163C27] border border-[#123321] rounded-xl text-[13px] font-bold text-white hover:bg-[#1B4D31] hover:shadow-lg transition-all shadow-md group">
                <Shield className="w-4 h-4 text-[#10B981] group-hover:scale-110 transition-transform" />
                Build IP Strategy
              </Link>
            </div>
          </header>

          {/* Active Session Status Bar */}
          {activeSession && (
            <div className="w-full shrink-0 border-b border-[#123321]/08 bg-[#F7F4EC]/80 backdrop-blur-md px-6 py-2 flex items-center justify-between z-10">
              <div className="flex items-center gap-2 min-w-0 flex-1 mr-4">
                <MessageSquare className="w-4 h-4 text-[#10B981] shrink-0" />
                {editingSessionId === activeSession.id ? (
                  <div className="flex items-center gap-1.5 flex-1 max-w-md">
                    <input
                      type="text"
                      value={editingTitle}
                      onChange={(e) => setEditingTitle(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleSaveRename(activeSession.id);
                        } else if (e.key === 'Escape') {
                          e.preventDefault();
                          handleCancelRename();
                        }
                      }}
                      autoFocus
                      className="flex-1 bg-white text-xs text-[#123321] font-semibold px-2 py-1 rounded border border-[#10B981] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={(e) => handleSaveRename(activeSession.id, e)}
                      className="p-1 text-emerald-700 hover:text-emerald-900 bg-white border border-[#10B981]/30 rounded cursor-pointer"
                      title="Save"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => handleCancelRename(e)}
                      className="p-1 text-gray-500 hover:text-gray-700 bg-white border border-gray-200 rounded cursor-pointer"
                      title="Cancel"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <span className="text-xs font-semibold text-[#123321] truncate font-sans">
                    {activeSession.title}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {editingSessionId !== activeSession.id && (
                  <button
                    type="button"
                    onClick={(e) => handleStartRename(activeSession, e)}
                    className="px-2.5 py-1 rounded-md text-[11px] font-medium text-[#123321]/70 hover:text-[#123321] hover:bg-white/80 border border-transparent hover:border-[#123321]/10 flex items-center gap-1 transition cursor-pointer"
                    title="Rename this conversation"
                  >
                    <Pencil className="w-3 h-3" />
                    <span>Rename</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setDeletingSessionId(activeSession.id);
                  }}
                  className="px-2.5 py-1 rounded-md text-[11px] font-medium text-red-600/80 hover:text-red-700 hover:bg-red-50 border border-transparent hover:border-red-200 flex items-center gap-1 transition cursor-pointer"
                  title="Delete this conversation"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Delete</span>
                </button>
              </div>
            </div>
          )}

          <div className="flex-1 flex flex-col items-center w-full max-w-4xl mx-auto h-full px-4 pt-6 pb-4 overflow-hidden">

            {/* Center Area */}
            {showDossier ? (
              <ProductDossier 
                product={product} 
                onChatWithCopilot={(prompt) => {
                  setShowDossier(false);
                  setInputPrompt(prompt);
                  setTimeout(() => handleSendPrompt({ preventDefault: () => {} } as any), 100);
                }} 
              />
            ) : messages.length === 0 ? (
              <div className="flex-1 w-full flex flex-col items-center justify-center -mt-10">
                <h2 className="text-3xl font-serif text-[#123321] mb-8 tracking-tight">
                  How can I help{displayName ? `, ${displayName}` : ''}?
                </h2>

                {/* Search / Input Box - Empty State */}
                <div className="w-full max-w-2xl relative">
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
                  <div className="w-full bg-white border border-[#123321]/20 rounded-full shadow-lg flex items-center p-2 focus-within:border-[#10B981] focus-within:ring-2 focus-within:ring-[#10B981]/20 transition-all z-20">
                    <div className="relative flex items-center shrink-0 mr-1 gap-1">
                      {/* + Connector Button */}
                      <div className="relative" ref={connectorMenuRef}>
                        <button
                          type="button"
                          id="connector-menu-button"
                          onClick={() => { setIsConnectorMenuOpen(!isConnectorMenuOpen); setIsPopoverOpen(false); }}
                          className={`text-[14px] font-sans font-medium flex items-center gap-1 px-2.5 py-1.5 rounded-full transition-colors cursor-pointer border ${
                            isConnectorMenuOpen
                              ? 'bg-[#123321] text-white border-[#123321]'
                              : 'text-[#123321]/70 border-transparent hover:border-[#123321]/15 hover:bg-[#F7F4EC]'
                          }`}
                          title="Attach a search connector"
                        >
                          <Plus className="w-4 h-4 stroke-[2]" />
                        </button>

                        {isConnectorMenuOpen && (
                          <div className="absolute bottom-full left-0 mb-3 w-72 bg-white border border-[#123321]/15 rounded-xl shadow-xl overflow-hidden z-50 text-left">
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

                      <button
                        onClick={handleMicClick}
                        className={`w-10 h-10 rounded-full flex items-center justify-center transition-all shrink-0 ${isRecording
                          ? 'bg-red-500 hover:bg-red-600 text-white animate-pulse'
                          : 'bg-transparent text-[#123321] hover:bg-[#10B981]/10 border border-transparent'
                          }`}
                        title={isRecording ? "Stop Recording" : "Speak in Hindi"}
                      >
                        {isRecording ? <Square className="w-4 h-4 fill-current" /> : <Mic className="w-4 h-4" />}
                      </button>
                    </div>

                    <textarea
                      ref={inputRef}
                      value={inputPrompt}
                      onChange={(e) => setInputPrompt(e.target.value)}
                      onKeyDown={handleKeyDown}
                      placeholder={activeConnectors.some(c => c.type === 'patent_search') 
                        ? "Ask something about patents (e.g. Find Indian patents for Ashwagandha formulations after 2020)..."
                        : `Ask anything about ${activeProductName}...`
                      }
                      className="flex-1 bg-transparent border-none focus:ring-0 resize-none max-h-32 min-h-[44px] py-3 px-2 text-[#123321] placeholder-[#123321]/50 focus:outline-none"
                      rows={1}
                    />

                    <div className="relative flex items-center shrink-0">

                      {/* Research / UnfoldIP button */}
                      <button
                        type="button"
                        onClick={() => { setIsPopoverOpen(!isPopoverOpen); setIsConnectorMenuOpen(false); }}
                        className={`text-[14px] font-sans font-medium flex items-center justify-center gap-1.5 px-3 py-1.5 h-10 rounded-full transition-colors cursor-pointer mr-1 ${unfoldipStatus === 'connected'
                          ? 'text-[#10B981] bg-emerald-50 hover:bg-emerald-100'
                          : 'text-[#123321]/70 hover:bg-[#F7F4EC]'
                          }`}
                      >
                      {unfoldipStatus === 'connected' ? (
                        <>
                          <CheckCircle2 className="w-4 h-4 stroke-[2]" />
                          <span>UnfoldIP</span>
                        </>
                      ) : (
                        <>
                          <Brain className="w-4 h-4 stroke-[2]" />
                          <span>Research</span>
                        </>
                      )}
                    </button>

                    {isPopoverOpen && (
                      <div className="absolute bottom-full right-0 mb-3 w-72 bg-white border border-[#123321]/15 rounded-xl shadow-lg overflow-hidden z-[60]">
                        <div className="bg-[#F7F4EC] p-3 border-b border-[#123321]/10 text-left">
                          <h4 className="text-xs font-bold text-[#123321]">External research sources</h4>
                          <p className="text-[10px] text-[#123321]/70 font-sans mt-1">Connect external services that you already have access to.</p>
                        </div>
                        <div className="p-2 space-y-1 text-left">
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
                        </div>
                      </div>
                    )}
                  </div>

                    {/* Mic button moved to left */}
                  <button
                    onClick={() => handleSendPrompt()}
                    disabled={!inputPrompt.trim() || isProcessing || isRecording}
                    className="w-10 h-10 rounded-full bg-[#123321] text-white flex items-center justify-center hover:bg-[#1B4D31] transition disabled:opacity-40 shrink-0 mr-1"
                  >
                    <SendHorizontal className="w-4 h-4" />
                  </button>
                </div>
                </div>

                {/* Elegant Suggested Questions with Connection Arrows */}
                <div className="relative mt-10 w-full max-w-2xl flex justify-between gap-6 px-8 h-24">
                  {/* Left Connection SVG */}
                  <svg className="absolute left-[20%] -top-10 w-24 h-12 text-[#123321]/20 stroke-current fill-none" viewBox="0 0 100 100" preserveAspectRatio="none">
                    <path d="M100,0 C50,20 50,80 0,100" strokeWidth="1.5" strokeDasharray="4 4" />
                    <polygon points="0,100 8,95 8,105" fill="currentColor" stroke="none" />
                  </svg>

                  {/* Right Connection SVG */}
                  <svg className="absolute right-[20%] -top-10 w-24 h-12 text-[#123321]/20 stroke-current fill-none" viewBox="0 0 100 100" preserveAspectRatio="none">
                    <path d="M0,0 C50,20 50,80 100,100" strokeWidth="1.5" strokeDasharray="4 4" />
                    <polygon points="100,100 92,95 92,105" fill="currentColor" stroke="none" />
                  </svg>

                  {/* Left Suggestion */}
                  <button
                    onClick={() => setInputPrompt("What are the specific clinical safety dossier documents required under Rule 158B?")}
                    className="flex-1 bg-white/70 backdrop-blur-md border border-[#123321]/10 rounded-xl p-4 hover:bg-white/95 hover:border-[#10B981] hover:shadow-md transition-all text-left group shadow-sm flex flex-col justify-center"
                  >
                    <p className="text-[14px] font-semibold text-[#123321] group-hover:text-[#10B981] transition">Rule 158B Requirements</p>
                    <p className="text-[13px] text-[#123321]/60 mt-1 line-clamp-2">What are the specific clinical safety dossier documents required?</p>
                  </button>

                  {/* Right Suggestion */}
                  <button
                    onClick={() => setInputPrompt("Is this formulation excluded from patents under Section 3(p) as traditional knowledge?")}
                    className="flex-1 bg-white/70 backdrop-blur-md border border-[#123321]/10 rounded-xl p-4 hover:bg-white/95 hover:border-[#10B981] hover:shadow-md transition-all text-left group shadow-sm flex flex-col justify-center"
                  >
                    <p className="text-[14px] font-semibold text-[#123321] group-hover:text-[#10B981] transition">Section 3(p) Patentability</p>
                    <p className="text-[13px] text-[#123321]/60 mt-1 line-clamp-2">Is this formulation excluded from patents under Section 3(p)?</p>
                  </button>
                </div>
              </div>
            ) : (
              /* Chat Stream */
              <div className="flex-1 w-full overflow-y-auto pr-2 space-y-6 pb-6 scroll-smooth">
                {messages.map((msg) => (
                  <div key={msg.id} className={`flex gap-4 ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>

                    {/* Agent Avatar */}
                    {msg.sender === 'agent' && (
                      <div className="w-8 h-8 rounded-full bg-[#123321] text-white flex items-center justify-center shrink-0 shadow-sm mt-1">
                        <Bot className="w-4 h-4" />
                      </div>
                    )}

                    <div className={`max-w-[85%] ${msg.sender === 'user' ? 'bg-[#123321] text-white' : 'bg-white/90 border border-[#123321]/15'} px-5 py-4 rounded-2xl shadow-sm text-sm leading-relaxed`}>

                      {/* Markdown Content */}
                      <div className={`prose prose-sm max-w-none ${msg.sender === 'user' ? 'prose-invert' : 'prose-emerald'}
                        prose-p:my-1 prose-headings:mb-2 prose-headings:mt-4 prose-li:my-0.5
                      `}>
                        {msg.text ? (
                          <>
                            <ReactMarkdown
                              components={{
                                a: ({ node, ...props }) => {
                                  if (props.href?.startsWith('citation:')) {
                                    const ref = props.href.replace('citation:', '');
                                    return (
                                      <button
                                        onClick={() => handleCitationClick(ref, msg.citations)}
                                        className="inline-flex items-center justify-center bg-emerald-100/80 text-emerald-800 text-[10px] font-bold px-1.5 py-0.5 rounded ml-1 border border-emerald-200 hover:bg-emerald-500 hover:text-white transition-colors align-text-bottom"
                                        title="View Citation"
                                      >
                                        {props.children}
                                      </button>
                                    );
                                  }
                                  return <a {...props} className="text-emerald-600 hover:underline" />;
                                }
                              }}
                            >
                              {msg.sender === 'agent' ? preprocessText(msg.text, msg.citations) : msg.text}
                            </ReactMarkdown>
                            {activeStreamingId === msg.id && (
                              <span className="inline-block w-1.5 h-3.5 bg-[#10B981] ml-1 animate-pulse align-middle" />
                            )}
                          </>
                        ) : activeStreamingId === msg.id ? (
                          <div className="flex items-center gap-2 py-1 text-xs font-medium text-[#163C27]">
                            <div className="w-3.5 h-3.5 border-2 border-[#10B981] border-t-transparent rounded-full animate-spin shrink-0" />
                            <span className="animate-pulse">{streamingStatus || loadingSteps[loadingStep] || 'Evaluating Section 3(p) & Rule 158B...'}</span>
                          </div>
                        ) : null}
                      </div>

                      {/* Citations Footer */}
                      {msg.citations && msg.citations.length > 0 && (
                        <div className="mt-4 pt-3 border-t border-black/10 flex flex-wrap gap-2">
                          {msg.citations.map((cite, idx) => (
                            <button
                              key={idx}
                              onClick={() => handleCitationClick(cite.ref, msg.citations)}
                              className="group relative cursor-pointer inline-flex items-center justify-center bg-[#E8EFE9] text-[#123321] text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border border-[#123321]/10 hover:bg-[#10B981] hover:text-white transition"
                            >
                              [{idx + 1}] {cite.title}
                            </button>
                          ))}
                        </div>
                      )}

                      {/* Quick Actions (Official Resource Navigator) */}
                      {msg.quick_actions && msg.quick_actions.length > 0 && (
                        <div className="mt-3 pt-3 border-t border-black/10">
                          <span className="text-[11px] font-mono font-bold text-[#123321] block tracking-wider mb-2">
                            QUICK ACTIONS
                          </span>
                          <div className="flex flex-wrap gap-2">
                            {msg.quick_actions.map((action, idx) => (
                              <button
                                key={idx}
                                onClick={() => window.open(action.url, '_blank')}
                                className="bg-white border border-[#10B981]/40 text-[#123321] px-3 py-1.5 rounded-lg text-xs font-semibold hover:bg-[#10B981]/10 hover:border-[#10B981] transition flex items-center gap-1.5 shadow-sm cursor-pointer"
                              >
                                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#10B981" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><polyline points="15 3 21 3 21 9"></polyline><line x1="10" y1="14" x2="21" y2="3"></line></svg>
                                <span>{action.label}</span>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* User Avatar */}
                    {msg.sender === 'user' && (
                      <div className="w-8 h-8 rounded-full bg-[#E8EFE9] text-[#123321] border border-[#123321]/20 flex items-center justify-center shrink-0 shadow-sm mt-1">
                        <User className="w-4 h-4" />
                      </div>
                    )}
                  </div>
                ))}

                {isProcessing && !activeStreamingId && (
                  <div className="flex gap-4 justify-start">
                    <div className="w-8 h-8 rounded-full bg-[#163C27] text-white flex items-center justify-center shrink-0 shadow-sm mt-1">
                      <Bot className="w-4 h-4 animate-pulse" />
                    </div>
                    <div className="bg-white/90 border border-[#163C27]/15 px-5 py-3 rounded-2xl shadow-sm flex items-center gap-3">
                      <div className="flex items-center gap-2">
                        <div className="w-4 h-4 border-2 border-[#10B981] border-t-transparent rounded-full animate-spin shrink-0" />
                        <span className="text-sm font-medium text-[#163C27] animate-pulse">
                          {loadingSteps[loadingStep]}
                        </span>
                      </div>
                    </div>
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>
            )}

            {/* Sticky Bottom Input Box (Only when messages exist) */}
            {messages.length > 0 && (
              <div className="w-full max-w-3xl shrink-0">
                <div className="w-full relative">
                  {/* Active Connector Chips */}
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

                  <div className="bg-white border border-[#123321]/20 rounded-3xl shadow-lg flex items-end p-2 focus-within:border-[#10B981] focus-within:ring-2 focus-within:ring-[#10B981]/20 transition-all">
                    <div className="relative flex items-center shrink-0 mr-1 gap-1 mb-1">
                      {/* + Connector Button */}
                      <div className="relative" ref={connectorMenuRef}>
                        <button
                          type="button"
                          id="connector-menu-button-bottom"
                          onClick={() => { setIsConnectorMenuOpen(!isConnectorMenuOpen); setIsPopoverOpen(false); }}
                          className={`text-[14px] font-sans font-medium flex items-center gap-1 px-2.5 py-1.5 rounded-full transition-colors cursor-pointer border ${
                            isConnectorMenuOpen
                              ? 'bg-[#123321] text-white border-[#123321]'
                              : 'text-[#123321]/70 border-transparent hover:border-[#123321]/15 hover:bg-[#F7F4EC]'
                          }`}
                          title="Attach a search connector"
                        >
                          <Plus className="w-4 h-4 stroke-[2]" />
                        </button>

                        {isConnectorMenuOpen && (
                          <div className="absolute bottom-full left-0 mb-3 w-72 bg-white border border-[#123321]/15 rounded-xl shadow-xl overflow-hidden z-[60] text-left">
                            <div className="bg-[#F7F4EC] px-4 py-3 border-b border-[#123321]/10">
                              <h4 className="text-xs font-bold text-[#123321]">Search Connectors</h4>
                              <p className="text-[10px] text-[#123321]/60 font-sans mt-0.5">
                                Attach a connector to route your query to a specialized search tool.
                              </p>
                            </div>
                            <div className="p-2 space-y-1">
                              <button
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
                                  }`}>Powered by Lens Patent API</div>
                                </div>
                                {activeConnectors.some(c => c.type === 'patent_search') && <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0" />}
                              </button>
                            </div>
                          </div>
                        )}
                      </div>

                      <button
                        onClick={handleMicClick}
                        className={`w-10 h-10 rounded-full flex items-center justify-center transition-all shrink-0 ${isRecording
                          ? 'bg-red-500 hover:bg-red-600 text-white animate-pulse'
                          : 'bg-transparent text-[#123321] hover:bg-[#10B981]/10 border border-transparent'
                          }`}
                        title={isRecording ? "Stop Recording" : "Speak in Hindi"}
                      >
                        {isRecording ? <Square className="w-4 h-4 fill-current" /> : <Mic className="w-4 h-4" />}
                      </button>
                    </div>

                    <textarea
                      ref={inputRef}
                      value={inputPrompt}
                      onChange={(e) => setInputPrompt(e.target.value)}
                      onKeyDown={handleKeyDown}
                      placeholder={activeConnectors.some(c => c.type === 'patent_search') 
                        ? "Ask something about patents (e.g. Find Indian patents for Ashwagandha formulations after 2020)..."
                        : "Message IP-SAKTI..."
                      }
                      className="flex-1 bg-transparent border-none focus:ring-0 resize-none max-h-48 min-h-[44px] py-3 px-2 text-[#123321] placeholder-[#123321]/50 focus:outline-none"
                      rows={1}
                    />

                    <div className="relative flex items-center shrink-0 mb-1">

                      {/* Research / UnfoldIP button */}
                      <button
                        type="button"
                        onClick={() => { setIsPopoverOpen(!isPopoverOpen); setIsConnectorMenuOpen(false); }}
                        className={`text-[14px] font-sans font-medium flex items-center justify-center gap-1.5 px-3 py-1.5 h-10 rounded-full transition-colors cursor-pointer mr-1 ${unfoldipStatus === 'connected'
                          ? 'text-[#10B981] bg-emerald-50 hover:bg-emerald-100'
                          : 'text-[#123321]/70 hover:bg-[#F7F4EC]'
                          }`}
                      >
                      {unfoldipStatus === 'connected' ? (
                        <>
                          <CheckCircle2 className="w-4 h-4 stroke-[2]" />
                          <span>UnfoldIP</span>
                        </>
                      ) : (
                        <>
                          <Brain className="w-4 h-4 stroke-[2]" />
                          <span>Research</span>
                        </>
                      )}
                    </button>

                    {isPopoverOpen && (
                      <div className="absolute bottom-full right-0 mb-3 w-72 bg-white border border-[#123321]/15 rounded-xl shadow-lg overflow-hidden z-[60]">
                        <div className="bg-[#F7F4EC] p-3 border-b border-[#123321]/10 text-left">
                          <h4 className="text-xs font-bold text-[#123321]">External research sources</h4>
                          <p className="text-[10px] text-[#123321]/70 font-sans mt-1">Connect external services that you already have access to.</p>
                        </div>
                        <div className="p-2 space-y-1 text-left">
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
                        </div>
                      </div>
                    )}
                  </div>

                    {/* Mic button moved to left */}
                  <button
                    onClick={() => handleSendPrompt()}
                    disabled={!inputPrompt.trim() || isProcessing || isRecording}
                    className="w-10 h-10 rounded-full bg-[#123321] text-white flex items-center justify-center hover:bg-[#1B4D31] transition disabled:opacity-40 shrink-0 mb-1 mr-1"
                  >
                    <SendHorizontal className="w-4 h-4" />
                  </button>
                </div>
                </div>
                <div className="text-center mt-2 text-[10px] text-[#123321]/50">
                  AI can make mistakes. Verify important legal or regulatory information.
                </div>
              </div>
            )}

          </div>
        </main>

        {/* ======================================================================= */}
        {/* RIGHT CITATION SIDEBAR */}
        {/* ======================================================================= */}
        {activeCitation && (
          <aside className="w-[320px] bg-white border-l border-[#123321]/10 flex flex-col shrink-0 shadow-[-4px_0_15px_rgba(0,0,0,0.03)] z-20">
            <div className="p-4 border-b border-[#123321]/10 flex items-center justify-between sticky top-0 bg-white">
              <h3 className="font-bold text-[#123321] text-sm flex items-center gap-2">
                <Shield className="w-4 h-4 text-[#10B981]" />
                Citation Details
              </h3>
              <button onClick={() => setActiveCitation(null)} className="p-1.5 hover:bg-[#F7F4EC] rounded-md text-[#123321]/60 hover:text-[#123321] transition-colors">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-6 overflow-y-auto">
              <div>
                <h4 className="text-[10px] font-bold text-[#123321]/40 uppercase tracking-widest mb-1.5">Source Document</h4>
                <p className="text-sm font-semibold text-[#123321] leading-snug">{activeCitation.title}</p>
              </div>

              <div>
                <h4 className="text-[10px] font-bold text-[#123321]/40 uppercase tracking-widest mb-1.5">Reference ID</h4>
                <div className="bg-[#F7F4EC] border border-[#123321]/5 p-2 rounded-md">
                  <p className="text-[11px] font-mono text-[#123321]/70 break-all">{activeCitation.ref}</p>
                </div>
              </div>

              <div>
                <h4 className="text-[10px] font-bold text-[#123321]/40 uppercase tracking-widest mb-1.5">Evidence Snippet</h4>
                <div className="text-sm text-[#123321]/90 bg-emerald-50/60 p-4 rounded-xl border border-emerald-100 italic leading-relaxed shadow-sm">
                  &quot;{activeCitation.snippet}&quot;
                </div>
              </div>

              {/* Sidebar Header */}
              <div className="p-4 border-b border-[#123321]/10 shrink-0">
                <h2 className="text-sm font-black uppercase tracking-widest text-[#123321]">
                  {product?.name || 'Loading...'}
                </h2>
              </div>
              
              {/* Dossier Toggle */}
              <div className="px-4 py-3">
                <button
                  onClick={handleNewChat}
                  className={`w-full flex items-center justify-start px-4 py-3 rounded-xl transition-all font-bold text-sm border ${
                    activeSessionId === null 
                      ? 'bg-[#123321] text-white border-[#123321] shadow-md'
                      : 'bg-white text-[#123321] border-[#123321]/20 hover:border-[#10B981] hover:bg-emerald-50'
                  }`}
                >
                  <LayoutGrid className="w-4 h-4 mr-3" />
                  Product Dossier
                </button>
              </div>

              {/* Backup / Quick Links */}
              <div className="pt-6 border-t border-[#123321]/10">
                <h4 className="text-[10px] font-bold text-[#123321]/40 uppercase tracking-widest mb-3">Backup Knowledge / Related Laws</h4>
                <ul className="space-y-2">
                  <li>
                    <a href="https://cdsco.gov.in/" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-xs font-semibold text-[#163C27] hover:text-[#10B981] p-2 hover:bg-emerald-50 rounded-lg transition-colors border border-transparent hover:border-emerald-100">
                      <Compass className="w-3.5 h-3.5" />
                      Drugs & Cosmetics Act, 1940
                    </a>
                  </li>
                  <li>
                    <a href="http://nbaindia.org/" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-xs font-semibold text-[#163C27] hover:text-[#10B981] p-2 hover:bg-emerald-50 rounded-lg transition-colors border border-transparent hover:border-emerald-100">
                      <Compass className="w-3.5 h-3.5" />
                      Biological Diversity Act, 2002
                    </a>
                  </li>
                  <li>
                    <a href="https://ayush.gov.in/" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-xs font-semibold text-[#163C27] hover:text-[#10B981] p-2 hover:bg-emerald-50 rounded-lg transition-colors border border-transparent hover:border-emerald-100">
                      <Compass className="w-3.5 h-3.5" />
                      AYUSH Regulatory Guidelines
                    </a>
                  </li>
                </ul>
              </div>
            </div>
          </aside>
        )}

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

      {/* Delete Chat Confirmation Modal */}
      {deletingSessionId !== null && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 animate-fadeIn"
          onClick={() => {
            if (!isDeleting) setDeletingSessionId(null);
          }}
        >
          <div
            className="bg-white rounded-2xl border border-[#123321]/15 p-6 max-w-md w-full shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 text-red-600">
              <div className="w-10 h-10 rounded-full bg-red-50 border border-red-200 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-[#14281D]">Delete Chat Session?</h3>
                <p className="text-xs text-[#637365]">This action cannot be undone.</p>
              </div>
            </div>

            <p className="text-sm text-[#14281D]/80 leading-relaxed">
              Are you sure you want to delete <span className="font-semibold text-[#123321]">"{sessions.find(s => s.id === deletingSessionId)?.title || 'this chat'}"</span>? All messages and citations in this conversation will be permanently removed.
            </p>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setDeletingSessionId(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-[#123321] hover:bg-[#123321]/5 border border-[#123321]/15 transition disabled:opacity-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => handleDeleteSession(deletingSessionId)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-red-600 hover:bg-red-700 shadow-sm transition disabled:opacity-50 flex items-center gap-1.5 cursor-pointer"
              >
                {isDeleting ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Deleting...</span>
                  </>
                ) : (
                  <span>Delete Chat</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </ProtectedRoute>
  );
}

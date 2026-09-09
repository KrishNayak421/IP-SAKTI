'use client';

import { useState, useEffect } from 'react';
import { regulatoryApi } from '@/lib/api';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  CheckCircle2, AlertTriangle, Info, Map, ChevronDown, ChevronUp, 
  Activity, BookOpen, ShieldAlert, XCircle, Loader2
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

interface RoadmapItem {
  id: string;
  title: string;
  description: string;
  status: string;
  priority: string;
  reason: string;
  action: string;
  citations: { citation_id: string }[];
}

interface RoadmapStage {
  id: string;
  title: string;
  description: string;
  status: string;
  items: RoadmapItem[];
}

interface ComplianceRoadmapResponse {
  overall_status: string;
  confidence: string;
  stages: RoadmapStage[];
  warnings: string[];
  disclaimer: string;
  citations: Citation[];
}

export function ComplianceRoadmap({ productId }: { productId: number }) {
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [roadmap, setRoadmap] = useState<ComplianceRoadmapResponse | null>(null);
  const [error, setError] = useState('');
  const [expandedStages, setExpandedStages] = useState<Record<string, boolean>>({});

  useEffect(() => {
    loadRoadmap();
  }, [productId]);

  const loadRoadmap = async () => {
    try {
      setLoading(true);
      const roadmaps = await regulatoryApi.getRoadmaps(productId);
      if (roadmaps && roadmaps.length > 0) {
        setRoadmap(roadmaps[0]);
      }
    } catch (err: any) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerate = async () => {
    setGenerating(true);
    setError('');
    try {
      const newRoadmap = await regulatoryApi.generateRoadmap(productId);
      setRoadmap(newRoadmap);
    } catch (err: any) {
      setError(err.message || 'Failed to generate roadmap.');
    } finally {
      setGenerating(false);
    }
  };

  const toggleStage = (stageId: string) => {
    setExpandedStages(prev => ({ ...prev, [stageId]: !prev[stageId] }));
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'COMPLETED': return <CheckCircle2 className="w-5 h-5 text-[#1b5e3a]" />;
      case 'REVIEW_REQUIRED': return <AlertTriangle className="w-5 h-5 text-[#c98a2c]" />;
      case 'POTENTIAL_RISK': return <ShieldAlert className="w-5 h-5 text-[#a82929]" />;
      case 'INSUFFICIENT_EVIDENCE': return <Info className="w-5 h-5 text-[#88988a]" />;
      case 'NOT_APPLICABLE': return <XCircle className="w-5 h-5 text-[#88988a]" />;
      default: return <Activity className="w-5 h-5 text-[#1b5e3a]" />;
    }
  };

  if (loading) {
    return (
      <div className="mt-8 bg-[#fcfaf6] rounded-xl shadow-2xs border border-[#dacdb7] p-8 text-center">
        <div className="w-8 h-8 border-3 border-[#1b5e3a] border-t-transparent rounded-full animate-spin mx-auto"></div>
      </div>
    );
  }

  return (
    <div className="mt-8 bg-[#fcfaf6] rounded-xl shadow-2xs border border-[#dacdb7] overflow-hidden">
      <div className="bg-gradient-to-r from-[#12442d] to-[#1b5e3a] p-6 text-white flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Map className="w-6 h-6 text-[#f6d89b]" />
          <h2 className="text-xl font-black font-serif-heading tracking-tight uppercase">Regulatory Compliance Roadmap</h2>
        </div>
        {!generating && (
          <button
            onClick={handleGenerate}
            className="px-4 py-2 bg-[#f6efe4] hover:bg-[#ece4d2] text-[#12442d] text-xs font-bold rounded-xl transition shadow-xs flex items-center gap-2"
          >
            {roadmap ? "Regenerate Roadmap" : "Generate Roadmap"}
          </button>
        )}
      </div>

      <div className="p-0">
        {generating && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex flex-col items-center justify-center py-16 space-y-6 bg-[#f4eee1]"
          >
            <div className="w-12 h-12 border-3 border-[#1b5e3a] border-t-transparent rounded-full animate-spin"></div>
            <div className="text-center">
              <h3 className="text-lg font-bold text-[#1c291e] mb-2 font-serif-heading">Generating Compliance Roadmap...</h3>
              <p className="text-sm text-[#667768]">Retrieving regulations, analyzing facts, and building steps. This may take a minute.</p>
            </div>
          </motion.div>
        )}

        {error && (
          <div className="p-6 bg-[#fdf4f4] text-[#a82929] border-b border-[#f5c6c6] text-sm font-medium">
            <AlertTriangle className="w-5 h-5 inline mr-2 mb-0.5" /> {error}
          </div>
        )}

        {!generating && !roadmap && !error && (
          <div className="p-16 text-center text-[#758677] bg-[#fcfaf6]">
            <Map className="w-16 h-16 mx-auto text-[#ded5c5] mb-4" />
            <p className="mb-4 font-medium text-sm">No compliance roadmap generated yet.</p>
          </div>
        )}

        {!generating && roadmap && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="bg-[#fcfaf6]">
            
            {/* Header summary */}
            <div className="bg-[#ffffff] p-6 border-b border-[#dacdb7] flex flex-wrap gap-6 items-center justify-between">
              <div>
                <p className="text-[10px] text-[#667768] font-bold uppercase tracking-wider mb-1">Overall Status</p>
                <div className="flex items-center gap-2">
                  {getStatusIcon(roadmap.overall_status)}
                  <span className="text-lg font-black text-[#12442d] font-serif-heading">{roadmap.overall_status.replace(/_/g, ' ')}</span>
                </div>
              </div>
              <div>
                <p className="text-[10px] text-[#667768] font-bold uppercase tracking-wider mb-1">Confidence</p>
                <span className={`px-3 py-1 text-xs font-bold rounded-md border ${
                  roadmap.confidence === 'HIGH' ? 'bg-[#e2f1e6] text-[#136639] border-[#cbe8d4]' :
                  roadmap.confidence === 'MEDIUM' ? 'bg-[#fdf4e3] text-[#c98a2c] border-[#faeacb]' : 'bg-[#fce8e8] text-[#a82929] border-[#fad4d4]'
                }`}>
                  {roadmap.confidence}
                </span>
              </div>
            </div>

            {/* Warnings */}
            {roadmap.warnings && roadmap.warnings.length > 0 && (
              <div className="p-4 bg-[#fefaf0] border-b border-[#f2deb1]">
                <h4 className="flex items-center text-[#c98a2c] font-bold text-xs mb-2">
                  <AlertTriangle className="w-4 h-4 mr-2" /> Attention Required
                </h4>
                <ul className="list-disc pl-6 text-sm text-[#7e5c1d] space-y-1 font-medium">
                  {roadmap.warnings.map((w, i) => <li key={i}>{w}</li>)}
                </ul>
              </div>
            )}

            {/* Stages */}
            <div className="p-6 space-y-4">
              {roadmap.stages.map((stage, idx) => (
                <div key={stage.id} className="bg-[#ffffff] rounded-xl border border-[#dacdb7] shadow-2xs overflow-hidden">
                  <div 
                    className="p-4 flex items-center justify-between cursor-pointer hover:bg-[#f6efe4] transition"
                    onClick={() => toggleStage(stage.id)}
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-8 h-8 rounded-full bg-[#ece4d2] text-[#1b5e3a] flex items-center justify-center font-bold text-sm">
                        {idx + 1}
                      </div>
                      <div>
                        <h3 className="font-bold text-[#12442d]">{stage.title}</h3>
                        <div className="flex items-center gap-2 mt-1">
                          {getStatusIcon(stage.status)}
                          <span className="text-xs text-[#667768] font-bold">{stage.status.replace(/_/g, ' ')}</span>
                        </div>
                      </div>
                    </div>
                    {expandedStages[stage.id] ? <ChevronUp className="w-5 h-5 text-[#88988a]" /> : <ChevronDown className="w-5 h-5 text-[#88988a]" />}
                  </div>

                  <AnimatePresence>
                    {expandedStages[stage.id] && (
                      <motion.div 
                        initial={{ height: 0, opacity: 0 }} 
                        animate={{ height: 'auto', opacity: 1 }} 
                        exit={{ height: 0, opacity: 0 }}
                        className="border-t border-[#dacdb7] bg-[#f4eee1]"
                      >
                        <div className="p-4 text-[13px] text-[#4b5c4f] bg-[#fcfaf6] border-b border-[#dacdb7] font-medium leading-relaxed">
                          {stage.description}
                        </div>
                        <div className="p-4 space-y-4">
                          {stage.items.map((item) => (
                            <div key={item.id} className="bg-[#ffffff] border border-[#ded5c5] rounded-xl p-4 shadow-2xs">
                              <div className="flex items-start justify-between mb-2">
                                <h4 className="font-bold text-[#1c291e]">{item.title}</h4>
                                <span className={`text-[10px] px-2 py-0.5 rounded-md font-bold border ${
                                  item.priority === 'CRITICAL' ? 'bg-[#fce8e8] text-[#a82929] border-[#fad4d4]' :
                                  item.priority === 'HIGH' ? 'bg-[#fdf4e3] text-[#c98a2c] border-[#faeacb]' :
                                  item.priority === 'MEDIUM' ? 'bg-[#e2f1e6] text-[#136639] border-[#cbe8d4]' :
                                  'bg-[#ece4d2] text-[#667768] border-[#ded5c5]'
                                }`}>
                                  {item.priority}
                                </span>
                              </div>
                              <p className="text-[13px] text-[#4b5c4f] mb-4 leading-relaxed">{item.description}</p>
                              
                              <div className="grid md:grid-cols-2 gap-4 text-xs mb-4">
                                <div className="bg-[#f6efe4] p-3 rounded-lg border border-[#dacdb7]">
                                  <span className="block text-[10px] font-bold text-[#1b5e3a] mb-1 uppercase tracking-wider">Why</span>
                                  <span className="text-[#1c291e] font-medium leading-relaxed">{item.reason}</span>
                                </div>
                                <div className="bg-[#eef6f1] p-3 rounded-lg border border-[#cbe8d4]">
                                  <span className="block text-[10px] font-bold text-[#1b5e3a] mb-1 uppercase tracking-wider">Action</span>
                                  <span className="text-[#136639] font-bold leading-relaxed">{item.action}</span>
                                </div>
                              </div>

                              {item.citations && item.citations.length > 0 && (
                                <div className="mt-4 pt-4 border-t border-[#ded5c5] flex flex-wrap gap-2">
                                  {item.citations.map(cRef => {
                                    const cit = roadmap.citations.find(c => c.citation_id === cRef.citation_id);
                                    if (!cit) return null;
                                    return (
                                      <div key={cit.citation_id} className="group relative">
                                        <div className={`cursor-help text-[11px] font-bold px-2 py-1 rounded-md flex items-center gap-1 border ${
                                          cit.status === 'SUPPORTED' ? 'bg-[#e2f1e6] text-[#136639] border-[#cbe8d4]' :
                                          cit.status === 'UNSUPPORTED' ? 'bg-[#fce8e8] text-[#a82929] border-[#fad4d4]' :
                                          'bg-[#fdf4e3] text-[#c98a2c] border-[#faeacb]'
                                        }`}>
                                          <BookOpen className="w-3 h-3" /> Source {cit.citation_id}
                                        </div>
                                        {/* Tooltip */}
                                        <div className="absolute bottom-full left-0 mb-2 w-72 p-3 bg-[#12442d] text-white text-xs rounded-xl shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition z-10 pointer-events-none">
                                          <p className="font-bold mb-1 text-[#f6d89b]">{cit.title}</p>
                                          <p className="mb-2 italic text-[#cfe6d8]">"{cit.supported_text}"</p>
                                          <div className="flex items-center justify-between text-[#88988a]">
                                            <span>{cit.authority}</span>
                                            <span className={cit.status === 'SUPPORTED' ? 'text-[#87f1a8]' : 'text-[#ff9b9b]'}>{cit.status}</span>
                                          </div>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ))}
            </div>

            <div className="p-6 bg-[#f4eee1] text-[11px] font-medium text-[#758677] text-center border-t border-[#dacdb7]">
              {roadmap.disclaimer}
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}

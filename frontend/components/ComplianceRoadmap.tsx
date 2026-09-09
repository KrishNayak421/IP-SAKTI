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
      case 'COMPLETED': return <CheckCircle2 className="w-5 h-5 text-emerald-500" />;
      case 'REVIEW_REQUIRED': return <AlertTriangle className="w-5 h-5 text-amber-500" />;
      case 'POTENTIAL_RISK': return <ShieldAlert className="w-5 h-5 text-rose-500" />;
      case 'INSUFFICIENT_EVIDENCE': return <Info className="w-5 h-5 text-gray-400" />;
      case 'NOT_APPLICABLE': return <XCircle className="w-5 h-5 text-gray-400" />;
      default: return <Activity className="w-5 h-5 text-blue-500" />;
    }
  };

  if (loading) {
    return (
      <div className="mt-12 bg-white rounded-lg shadow-sm border border-gray-200 p-8 text-center">
        <Loader2 className="w-8 h-8 animate-spin text-blue-500 mx-auto" />
      </div>
    );
  }

  return (
    <div className="mt-12 bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
      <div className="bg-slate-900 p-6 text-white flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Map className="w-6 h-6 text-blue-400" />
          <h2 className="text-xl font-bold tracking-tight uppercase">Regulatory Compliance Roadmap</h2>
        </div>
        {!generating && (
          <button
            onClick={handleGenerate}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium rounded transition shadow-sm flex items-center gap-2"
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
            className="flex flex-col items-center justify-center py-16 space-y-6"
          >
            <Loader2 className="w-12 h-12 animate-spin text-blue-500" />
            <div className="text-center">
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Generating Compliance Roadmap...</h3>
              <p className="text-sm text-gray-500">Retrieving regulations, analyzing facts, and building steps. This may take a minute.</p>
            </div>
          </motion.div>
        )}

        {error && (
          <div className="p-6 bg-red-50 text-red-700 border-b border-red-100">
            <AlertTriangle className="w-5 h-5 inline mr-2 mb-0.5" /> {error}
          </div>
        )}

        {!generating && !roadmap && !error && (
          <div className="p-16 text-center text-gray-500">
            <Map className="w-16 h-16 mx-auto text-gray-300 mb-4" />
            <p className="mb-4">No compliance roadmap generated yet.</p>
          </div>
        )}

        {!generating && roadmap && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="bg-slate-50">
            
            {/* Header summary */}
            <div className="bg-white p-6 border-b border-gray-200 flex flex-wrap gap-6 items-center justify-between">
              <div>
                <p className="text-sm text-gray-500 font-medium uppercase tracking-wider mb-1">Overall Status</p>
                <div className="flex items-center gap-2">
                  {getStatusIcon(roadmap.overall_status)}
                  <span className="text-lg font-bold text-gray-900">{roadmap.overall_status.replace(/_/g, ' ')}</span>
                </div>
              </div>
              <div>
                <p className="text-sm text-gray-500 font-medium uppercase tracking-wider mb-1">Confidence</p>
                <span className={`px-3 py-1 text-xs font-bold rounded-full ${
                  roadmap.confidence === 'HIGH' ? 'bg-emerald-100 text-emerald-800' :
                  roadmap.confidence === 'MEDIUM' ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-800'
                }`}>
                  {roadmap.confidence}
                </span>
              </div>
            </div>

            {/* Warnings */}
            {roadmap.warnings && roadmap.warnings.length > 0 && (
              <div className="p-4 bg-amber-50 border-b border-amber-200">
                <h4 className="flex items-center text-amber-800 font-semibold text-sm mb-2">
                  <AlertTriangle className="w-4 h-4 mr-2" /> Attention Required
                </h4>
                <ul className="list-disc pl-6 text-sm text-amber-700 space-y-1">
                  {roadmap.warnings.map((w, i) => <li key={i}>{w}</li>)}
                </ul>
              </div>
            )}

            {/* Stages */}
            <div className="p-6 space-y-4">
              {roadmap.stages.map((stage, idx) => (
                <div key={stage.id} className="bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden">
                  <div 
                    className="p-4 flex items-center justify-between cursor-pointer hover:bg-gray-50 transition"
                    onClick={() => toggleStage(stage.id)}
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-8 h-8 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center font-bold text-sm">
                        {idx + 1}
                      </div>
                      <div>
                        <h3 className="font-bold text-gray-900">{stage.title}</h3>
                        <div className="flex items-center gap-2 mt-1">
                          {getStatusIcon(stage.status)}
                          <span className="text-xs text-gray-500 font-medium">{stage.status.replace(/_/g, ' ')}</span>
                        </div>
                      </div>
                    </div>
                    {expandedStages[stage.id] ? <ChevronUp className="w-5 h-5 text-gray-400" /> : <ChevronDown className="w-5 h-5 text-gray-400" />}
                  </div>

                  <AnimatePresence>
                    {expandedStages[stage.id] && (
                      <motion.div 
                        initial={{ height: 0, opacity: 0 }} 
                        animate={{ height: 'auto', opacity: 1 }} 
                        exit={{ height: 0, opacity: 0 }}
                        className="border-t border-gray-100 bg-gray-50"
                      >
                        <div className="p-4 text-sm text-gray-600 bg-white border-b border-gray-100">
                          {stage.description}
                        </div>
                        <div className="p-4 space-y-4">
                          {stage.items.map((item) => (
                            <div key={item.id} className="bg-white border border-gray-200 rounded p-4">
                              <div className="flex items-start justify-between mb-2">
                                <h4 className="font-bold text-gray-900">{item.title}</h4>
                                <span className={`text-xs px-2 py-0.5 rounded font-medium border ${
                                  item.priority === 'CRITICAL' ? 'bg-red-50 text-red-700 border-red-200' :
                                  item.priority === 'HIGH' ? 'bg-orange-50 text-orange-700 border-orange-200' :
                                  item.priority === 'MEDIUM' ? 'bg-blue-50 text-blue-700 border-blue-200' :
                                  'bg-gray-50 text-gray-700 border-gray-200'
                                }`}>
                                  {item.priority}
                                </span>
                              </div>
                              <p className="text-sm text-gray-700 mb-4">{item.description}</p>
                              
                              <div className="grid md:grid-cols-2 gap-4 text-sm mb-4">
                                <div className="bg-slate-50 p-3 rounded border border-slate-100">
                                  <span className="block text-xs font-bold text-slate-500 mb-1 uppercase tracking-wider">Why</span>
                                  <span className="text-slate-700">{item.reason}</span>
                                </div>
                                <div className="bg-blue-50 p-3 rounded border border-blue-100">
                                  <span className="block text-xs font-bold text-blue-500 mb-1 uppercase tracking-wider">Action</span>
                                  <span className="text-blue-800 font-medium">{item.action}</span>
                                </div>
                              </div>

                              {item.citations && item.citations.length > 0 && (
                                <div className="mt-4 pt-4 border-t border-gray-100 flex flex-wrap gap-2">
                                  {item.citations.map(cRef => {
                                    const cit = roadmap.citations.find(c => c.citation_id === cRef.citation_id);
                                    if (!cit) return null;
                                    return (
                                      <div key={cit.citation_id} className="group relative">
                                        <div className={`cursor-help text-xs px-2 py-1 rounded flex items-center gap-1 border ${
                                          cit.status === 'SUPPORTED' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                                          cit.status === 'UNSUPPORTED' ? 'bg-rose-50 text-rose-700 border-rose-200' :
                                          'bg-amber-50 text-amber-700 border-amber-200'
                                        }`}>
                                          <BookOpen className="w-3 h-3" /> Source {cit.citation_id}
                                        </div>
                                        {/* Tooltip */}
                                        <div className="absolute bottom-full left-0 mb-2 w-72 p-3 bg-slate-900 text-white text-xs rounded shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition z-10 pointer-events-none">
                                          <p className="font-bold mb-1 text-blue-300">{cit.title}</p>
                                          <p className="mb-2 italic text-slate-300">"{cit.supported_text}"</p>
                                          <div className="flex items-center justify-between text-slate-400">
                                            <span>{cit.authority}</span>
                                            <span className={cit.status === 'SUPPORTED' ? 'text-emerald-400' : 'text-rose-400'}>{cit.status}</span>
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

            <div className="p-6 bg-gray-50 text-xs text-gray-500 text-center border-t border-gray-200">
              {roadmap.disclaimer}
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}

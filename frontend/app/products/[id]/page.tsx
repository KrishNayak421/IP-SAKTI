'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { productApi } from '@/lib/api';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { motion } from 'framer-motion';
import { CheckCircle2, AlertTriangle, Info, Clock, Activity, ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { RegulatoryIntelligence } from '@/components/RegulatoryIntelligence';
import { ComplianceRoadmap } from '@/components/ComplianceRoadmap';

export default function ProductAnalysisPage() {
  const params = useParams();
  const router = useRouter();
  const [product, setProduct] = useState<any>(null);
  const [analyses, setAnalyses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState('');

  const productId = Number(params.id);

  useEffect(() => {
    loadData();
  }, [productId]);

  const loadData = async () => {
    try {
      setLoading(true);
      const prodData = await productApi.get(productId);
      setProduct(prodData);
      
      const analysesData = await productApi.getAnalyses(productId);
      setAnalyses(analysesData);
    } catch (err: any) {
      setError(err.message || 'Failed to load product');
    } finally {
      setLoading(false);
    }
  };

  const handleAnalyze = async () => {
    setAnalyzing(true);
    try {
      const newAnalysis = await productApi.analyze(productId);
      setAnalyses([newAnalysis, ...analyses]);
    } catch (err: any) {
      alert(`Analysis failed: ${err.message}`);
    } finally {
      setAnalyzing(false);
    }
  };

  if (loading) {
    return (
      <ProtectedRoute>
        <div className="min-h-screen bg-gray-50 flex items-center justify-center">
          <p className="text-gray-500">Loading...</p>
        </div>
      </ProtectedRoute>
    );
  }

  if (error || !product) {
    return (
      <ProtectedRoute>
        <div className="min-h-screen bg-gray-50 flex items-center justify-center">
          <p className="text-red-500">{error || 'Product not found'}</p>
        </div>
      </ProtectedRoute>
    );
  }

  const latestAnalysis = analyses.length > 0 ? analyses[0] : null;

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-gray-50 flex flex-col py-10">
        <div className="max-w-4xl mx-auto w-full px-4">
          <Link href="/" className="inline-flex items-center text-sm font-medium text-gray-500 hover:text-gray-900 mb-6 transition">
            <ArrowLeft className="w-4 h-4 mr-1" /> Back to Dashboard
          </Link>

          <div className="bg-white rounded-lg shadow-sm p-8 border border-gray-100 mb-8">
            <div className="flex justify-between items-start">
              <div>
                <h1 className="text-3xl font-bold text-gray-900 mb-2 uppercase tracking-tight">{product.name}</h1>
                <p className="text-gray-600 mb-4">{product.description}</p>
                <div className="flex flex-wrap gap-2">
                  {product.dosage_form && (
                    <span className="px-3 py-1 bg-gray-100 text-gray-700 text-xs rounded-full font-medium">
                      Form: {product.dosage_form}
                    </span>
                  )}
                  {product.intended_use && (
                    <span className="px-3 py-1 bg-gray-100 text-gray-700 text-xs rounded-full font-medium">
                      Use: {product.intended_use}
                    </span>
                  )}
                </div>
              </div>
              {!latestAnalysis && !analyzing && (
                <button
                  onClick={handleAnalyze}
                  className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 font-medium transition shadow-sm"
                >
                  Run Analysis
                </button>
              )}
              {latestAnalysis && !analyzing && (
                <Link
                  href={`/products/${productId}/risk-scan`}
                  className="px-6 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 font-medium transition shadow-sm flex items-center gap-2"
                >
                  <AlertTriangle className="w-4 h-4" />
                  Scan Compliance Risks
                </Link>
              )}
            </div>
          </div>

          {analyzing && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-lg shadow-sm p-8 border border-gray-100 text-center"
            >
              <Activity className="w-8 h-8 text-blue-500 mx-auto mb-4 animate-spin" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Analyzing your product...</h3>
              <div className="space-y-2 text-sm text-gray-500 text-left max-w-sm mx-auto">
                <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}>✓ Reading product information</motion.p>
                <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.5 }}>✓ Identifying ingredients</motion.p>
                <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 2.5 }}>◉ Determining product characteristics</motion.p>
                <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 4.0 }}>○ Evaluating classification rules</motion.p>
              </div>
            </motion.div>
          )}

          {latestAnalysis && !analyzing && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden"
            >
              <div className="bg-slate-900 p-8 text-white relative overflow-hidden">
                <div className="absolute top-0 right-0 p-8 opacity-10">
                  <Activity className="w-32 h-32" />
                </div>
                <h2 className="text-sm font-semibold text-blue-300 uppercase tracking-wider mb-2">Product Classification</h2>
                <div className="flex items-end gap-4 mt-2">
                  <div className="text-3xl font-bold flex items-center">
                    {latestAnalysis.classification === "INSUFFICIENT_INFORMATION" ? (
                      <AlertTriangle className="w-8 h-8 text-yellow-400 mr-3" />
                    ) : (
                      <span className="w-3 h-3 rounded-full bg-yellow-400 mr-3" />
                    )}
                    {latestAnalysis.classification.replace(/_/g, ' ')}
                  </div>
                </div>
                {latestAnalysis.status === "FAILED" && (
                   <div className="mt-4 inline-flex items-center bg-red-500/20 px-4 py-2 rounded-lg border border-red-500/30 text-red-100">
                     <AlertTriangle className="w-5 h-5 mr-2" /> ANALYSIS COULD NOT BE COMPLETED
                   </div>
                )}
                {latestAnalysis.status === "COMPLETED" && (
                  <div className="mt-4 flex gap-3">
                    <div className="inline-flex items-center bg-white/10 px-4 py-2 rounded-lg border border-white/20">
                      <span className="text-sm text-gray-300 mr-2">System Confidence:</span>
                      <span className="text-lg font-bold text-white">{latestAnalysis.confidence}%</span>
                    </div>
                    {latestAnalysis.confidence_level && (
                      <div className="inline-flex items-center bg-white/10 px-4 py-2 rounded-lg border border-white/20">
                        <span className="text-sm text-gray-300 mr-2">Confidence Level:</span>
                        <span className={`text-lg font-bold ${
                          latestAnalysis.confidence_level === 'HIGH' ? 'text-green-400' :
                          latestAnalysis.confidence_level === 'MEDIUM' ? 'text-yellow-400' : 'text-red-400'
                        }`}>
                          {latestAnalysis.confidence_level}
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="p-8">
                <h3 className="text-lg font-bold text-gray-900 mb-4 border-b pb-2">WHY THIS CLASSIFICATION?</h3>
                <ul className="space-y-6 mb-8">
                  {(() => {
                    const parsedReasoning = typeof latestAnalysis.reasoning === 'string' 
                      ? JSON.parse(latestAnalysis.reasoning || '{}') 
                      : (latestAnalysis.reasoning || {});
                    
                    if (!parsedReasoning?.signals || parsedReasoning.signals.length === 0) {
                      return <p className="text-gray-500 italic">No reasoning signals generated.</p>;
                    }

                    return parsedReasoning.signals.map((signal: any, idx: number) => (
                      <li key={idx} className="flex items-start bg-gray-50 p-4 rounded-lg border border-gray-100">
                        {signal.value ? (
                          <CheckCircle2 className="w-5 h-5 text-green-600 mr-3 shrink-0 mt-0.5" />
                        ) : (
                          <Clock className="w-5 h-5 text-gray-400 mr-3 shrink-0 mt-0.5" />
                        )}
                        <div>
                          <span className="font-semibold text-gray-900 block mb-1">{signal.factor}</span>
                          {signal.explanation && (
                            <p className="text-gray-600 mb-2">{signal.explanation}</p>
                          )}
                          <div className="flex items-center text-sm font-medium text-blue-700 bg-blue-50 px-2 py-1 rounded inline-block">
                            → {signal.impact.replace(/_/g, ' ')}
                          </div>
                        </div>
                      </li>
                    ));
                  })()}
                </ul>

                {(() => {
                  const parsedRiskFlags = typeof latestAnalysis.risk_flags === 'string'
                    ? JSON.parse(latestAnalysis.risk_flags || '{}')
                    : (latestAnalysis.risk_flags || {});
                    
                  const flagKeys = Object.keys(parsedRiskFlags);
                  
                  if (flagKeys.length > 0) {
                    return (
                      <>
                        <h3 className="text-lg font-bold text-gray-900 mb-4 border-b pb-2 mt-8 flex items-center text-red-600">
                          <AlertTriangle className="w-5 h-5 mr-2" />
                          RISK FLAGS & CONTRADICTIONS
                        </h3>
                        <div className="space-y-3 mb-8">
                          {flagKeys.map((key) => (
                            <div key={key} className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-start">
                              <AlertTriangle className="w-5 h-5 text-red-600 mr-3 shrink-0 mt-0.5" />
                              <div>
                                <span className="font-bold text-red-900 block mb-1">{key.replace(/_/g, ' ')}</span>
                                <span className="text-sm text-red-800">{parsedRiskFlags[key]}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </>
                    );
                  }
                  return null;
                })()}

                <h3 className="text-lg font-bold text-gray-900 mb-4 border-b pb-2">AI EXTRACTED PRODUCT DATA</h3>
                <div className="bg-gray-50 rounded-lg p-4 mb-8 border border-gray-200">
                  <pre className="text-sm text-gray-700 whitespace-pre-wrap">
                    {(() => {
                      const parsedData = typeof latestAnalysis.extracted_data === 'string'
                        ? JSON.parse(latestAnalysis.extracted_data || '{}')
                        : (latestAnalysis.extracted_data || {});
                      return JSON.stringify(parsedData, null, 2);
                    })()}
                  </pre>
                </div>

                <h3 className="text-lg font-bold text-gray-900 mb-4 border-b pb-2">POTENTIAL AREAS REQUIRING REVIEW</h3>
                <div className="grid grid-cols-2 gap-4 mb-8">
                  <div className="flex items-center text-sm font-medium text-gray-700 bg-gray-50 px-4 py-3 rounded-md border border-gray-100">
                    <ArrowLeft className="w-4 h-4 mr-2 text-blue-500 rotate-180" /> AYUSH regulations
                  </div>
                  <div className="flex items-center text-sm font-medium text-gray-700 bg-gray-50 px-4 py-3 rounded-md border border-gray-100">
                    <ArrowLeft className="w-4 h-4 mr-2 text-blue-500 rotate-180" /> Patent eligibility
                  </div>
                  <div className="flex items-center text-sm font-medium text-gray-700 bg-gray-50 px-4 py-3 rounded-md border border-gray-100">
                    <ArrowLeft className="w-4 h-4 mr-2 text-blue-500 rotate-180" /> Traditional Knowledge exclusion
                  </div>
                  <div className="flex items-center text-sm font-medium text-gray-700 bg-gray-50 px-4 py-3 rounded-md border border-gray-100">
                    <ArrowLeft className="w-4 h-4 mr-2 text-blue-500 rotate-180" /> Advertising/claim restrictions
                  </div>
                </div>

                <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 flex items-start">
                  <Info className="w-5 h-5 text-amber-600 mr-3 shrink-0 mt-0.5" />
                  <div className="text-sm text-amber-800">
                    <span className="font-semibold block mb-1">DISCLAIMER</span>
                    This is an AI-assisted informational assessment and does not constitute legal advice.
                    Confidence reflects how strongly the available product information supports this classification; it does not represent legal certainty.
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* New Regulatory Intelligence Section */}
          {latestAnalysis && !analyzing && (
            <>
              <RegulatoryIntelligence productId={productId} />
              <ComplianceRoadmap productId={productId} />
            </>
          )}

        </div>
      </div>
    </ProtectedRoute>
  );
}

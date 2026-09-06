'use client';

import { useState } from 'react';
import { regulatoryApi } from '@/lib/api';
import ReactMarkdown from 'react-markdown';
import { motion } from 'framer-motion';
import { Scale, Search, ShieldAlert, CheckCircle2, AlertTriangle, Info, BookOpen } from 'lucide-react';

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

export function RegulatoryIntelligence({ productId }: { productId: number }) {
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState<RegulatoryResponse | null>(null);
  const [error, setError] = useState('');

  const handleAsk = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim()) return;

    setLoading(true);
    setError('');
    setResponse(null);

    try {
      const result = await regulatoryApi.query(productId, question);
      setResponse(result);
    } catch (err: any) {
      setError(err.message || 'Failed to retrieve regulatory information.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mt-12 bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
      <div className="bg-slate-900 p-6 text-white flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Scale className="w-6 h-6 text-blue-400" />
          <h2 className="text-xl font-bold tracking-tight">Regulatory Intelligence RAG</h2>
        </div>
      </div>

      <div className="p-6">
        <form onSubmit={handleAsk} className="mb-8">
          <label htmlFor="question" className="block text-sm font-medium text-gray-700 mb-2">
            Ask a Regulatory or IP Question based on this Product's Classification
          </label>
          <div className="relative">
            <textarea
              id="question"
              rows={3}
              className="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 p-4 border bg-gray-50 resize-none"
              placeholder="e.g. Can this formulation be patented in India? or What AYUSH regulations apply?"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              disabled={loading}
            />
            <div className="absolute bottom-3 right-3">
              <button
                type="submit"
                disabled={loading || !question.trim()}
                className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 transition"
              >
                {loading ? (
                  <span className="flex items-center gap-2">
                    <Search className="w-4 h-4 animate-spin" /> Retrieving...
                  </span>
                ) : (
                  'Ask'
                )}
              </button>
            </div>
          </div>
          {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
        </form>

        {loading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex flex-col items-center justify-center py-10 space-y-4"
          >
            <div className="flex space-x-2">
              <div className="w-3 h-3 bg-blue-500 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
              <div className="w-3 h-3 bg-blue-500 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
              <div className="w-3 h-3 bg-blue-500 rounded-full animate-bounce"></div>
            </div>
            <p className="text-sm text-gray-500 font-medium animate-pulse">Consulting the vector legal corpus...</p>
          </motion.div>
        )}

        {response && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6 border-t pt-6"
          >
            <div className="flex flex-col md:flex-row items-start justify-between bg-gray-50 p-4 rounded-lg border border-gray-200">
              <div className="flex flex-col gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-sm text-gray-500 font-medium">Confidence Level:</span>
                  <span className={`px-2.5 py-1 text-xs font-bold rounded-full shadow-sm ${
                    response.confidence === 'HIGH' ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' :
                    response.confidence === 'MEDIUM' ? 'bg-amber-100 text-amber-800 border border-amber-200' : 'bg-rose-100 text-rose-800 border border-rose-200'
                  }`}>
                    {response.confidence}
                  </span>
                </div>
                
                {response.evidence_reason && (
                  <div className="text-sm text-slate-600 mt-2 max-w-2xl bg-white p-3 rounded border border-slate-100 shadow-sm flex items-start gap-2">
                    <Info className="w-4 h-4 text-blue-500 mt-0.5 shrink-0" />
                    <p><span className="font-semibold text-slate-700">Reasoning:</span> {response.evidence_reason}</p>
                  </div>
                )}
              </div>
              
              {!response.evidence_sufficient && (
                <div className="flex items-center gap-2 text-sm text-rose-700 bg-rose-50 px-3 py-2 rounded-lg border border-rose-200 mt-4 md:mt-0 shadow-sm">
                  <AlertTriangle className="w-4 h-4" /> Insufficient Evidence in Corpus
                </div>
              )}
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-6 shadow-inner">
              <div className="prose prose-slate prose-headings:text-slate-800 prose-a:text-blue-600 max-w-none text-slate-900 leading-relaxed font-medium">
                <ReactMarkdown>{response.answer}</ReactMarkdown>
              </div>
            </div>

            {response.verification_needed && response.verification_needed.length > 0 && (
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 mt-6">
                <h4 className="flex items-center gap-2 font-semibold text-amber-800 mb-2 text-sm">
                  <ShieldAlert className="w-4 h-4" /> Human Verification Recommended
                </h4>
                <ul className="list-disc pl-5 text-sm text-amber-700 space-y-1">
                  {response.verification_needed.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>
            )}

            {response.citations && response.citations.length > 0 && (
              <div className="mt-8 border-t pt-6">
                <h4 className="flex items-center gap-2 font-semibold text-gray-900 mb-4">
                  <BookOpen className="w-5 h-5 text-gray-500" /> Evidence Citations
                </h4>
                <div className="grid gap-4 md:grid-cols-2">
                  {response.citations.map((citation, idx) => (
                    <div key={idx} className="bg-gray-50 p-4 rounded-lg border border-gray-200 text-sm">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-bold text-blue-800 bg-blue-100 px-2 py-0.5 rounded text-xs">[{citation.citation_id}]</span>
                        <span className={`text-xs font-medium px-2 py-0.5 rounded-full flex items-center gap-1 ${
                          citation.status === 'SUPPORTED' ? 'bg-green-100 text-green-700' : 
                          citation.status === 'UNSUPPORTED' ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-700'
                        }`}>
                          {citation.status === 'SUPPORTED' && <CheckCircle2 className="w-3 h-3" />}
                          {citation.status}
                        </span>
                      </div>
                      <h5 className="font-semibold text-gray-900">{citation.title}</h5>
                      <p className="text-gray-500 text-xs mb-2">
                        {citation.authority} • {citation.section} {citation.page ? `• Page ${citation.page}` : ''}
                      </p>
                      <p className="text-gray-600 italic border-l-2 border-gray-300 pl-2 mt-2 text-xs">
                        "{citation.supported_text}"
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="bg-gray-50 p-3 rounded flex items-start gap-2 mt-4 text-xs text-gray-500">
              <Info className="w-4 h-4 shrink-0 mt-0.5" />
              <p>{response.disclaimer}</p>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}

'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { productApi } from '@/lib/api';
import {
  ShieldCheck,
  AlertTriangle,
  Info,
  CheckCircle2,
  Lock,
  BookOpen,
  Map,
  Copyright,
  Hexagon,
  Image,
  Star,
  ChevronRight,
  RefreshCw,
  X,
  Target
} from 'lucide-react';

interface IPStrategyClientProps {
  productId: number;
  productName: string;
}

const getRouteIcon = (route: string) => {
  switch (route) {
    case 'PATENT': return <Hexagon className="w-5 h-5" />;
    case 'TRADEMARK': return <Star className="w-5 h-5" />;
    case 'DESIGN': return <Image className="w-5 h-5" />;
    case 'TRADE_SECRET': return <Lock className="w-5 h-5" />;
    case 'TRADITIONAL_KNOWLEDGE': return <BookOpen className="w-5 h-5" />;
    case 'GEOGRAPHICAL_INDICATION': return <Map className="w-5 h-5" />;
    case 'COPYRIGHT': return <Copyright className="w-5 h-5" />;
    default: return <ShieldCheck className="w-5 h-5" />;
  }
};

const getPriorityStyles = (priority: string) => {
  switch (priority) {
    case 'HIGH': return 'bg-[#e7f3ec] text-[#144e34] border-[#c4e0ce]';
    case 'MEDIUM': return 'bg-[#fefaf0] text-[#c98a2c] border-[#f2deb1]';
    case 'REVIEW_REQUIRED': return 'bg-[#fdf4f4] text-[#a82929] border-[#f5c6c6]';
    case 'LOW': return 'bg-[#f5efe4] text-[#667768] border-[#ded5c5]';
    case 'NOT_APPLICABLE': return 'bg-[#f8f9fa] text-[#adb5bd] border-[#e9ecef] opacity-75';
    default: return 'bg-[#fcfaf6] text-[#667768] border-[#dacdb7]';
  }
};

export function IPStrategyClient({ productId, productName }: IPStrategyClientProps) {
  const [strategy, setStrategy] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState('');
  const [selectedRoute, setSelectedRoute] = useState<any>(null);

  useEffect(() => {
    loadStrategy();
  }, [productId]);

  const loadStrategy = async () => {
    setLoading(true);
    try {
      const response = await productApi.getIPStrategy(productId);
      setStrategy(response);
    } catch (err: any) {
      if (err.message && err.message.toLowerCase().includes('not found')) {
        setStrategy(null);
      } else {
        setError('Failed to load IP Strategy.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGenerate = async (force: boolean = false) => {
    setAnalyzing(true);
    try {
      const response = await productApi.generateIPStrategy(productId, force);
      setStrategy(response);
    } catch (err: any) {
      setError(err.message || 'Analysis failed');
    } finally {
      setAnalyzing(false);
    }
  };

  if (loading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 bg-[#fbf7ef]">
        <div className="w-8 h-8 border-3 border-[#1b5e3a] border-t-transparent rounded-full animate-spin mb-4" />
        <span className="text-[#57695a] font-semibold text-sm">Loading strategy...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8 text-center bg-[#fbf7ef] h-full flex flex-col items-center justify-center">
        <AlertTriangle className="w-10 h-10 text-[#a82929] mx-auto mb-3" />
        <h2 className="text-lg font-bold text-[#1c291e] mb-2">Error</h2>
        <p className="text-sm text-[#667769] mb-4">{error}</p>
        <button onClick={() => loadStrategy()} className="px-4 py-2 bg-[#1b5e3a] text-white rounded-lg text-sm font-bold">
          Retry
        </button>
      </div>
    );
  }

  if (!strategy && !analyzing) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 bg-transparent">
        <div className="bg-white/80 backdrop-blur-md p-8 rounded-2xl border border-[#163C27]/10 max-w-md text-center shadow-sm">
          <ShieldCheck className="w-12 h-12 text-[#10B981] mx-auto mb-4" />
          <h2 className="text-xl font-bold text-[#14281D] mb-2 font-serif-heading">IP Protection Strategy</h2>
          <p className="text-sm text-[#637365] mb-6">
            Generate an AI-assisted IP strategy map evaluating Patent, Trademark, Trade Secret, and other protection routes based on formulation classification.
          </p>
          <button
            onClick={() => handleGenerate()}
            className="w-full py-3 px-4 bg-[#163C27] hover:bg-[#1B4D31] text-white rounded-xl text-sm font-bold transition shadow-sm"
          >
            Generate Strategy
          </button>
        </div>
      </div>
    );
  }

  if (analyzing) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 bg-transparent">
        <div className="bg-white/80 backdrop-blur-md p-8 rounded-2xl border border-[#163C27]/10 max-w-md w-full text-center shadow-sm space-y-4">
          <div className="w-10 h-10 border-4 border-[#10B981] border-t-transparent rounded-full animate-spin mx-auto" />
          <h2 className="text-lg font-bold text-[#14281D] font-serif-heading">Analyzing IP Routes...</h2>
          <p className="text-xs text-[#637365] animate-pulse">Evaluating formulation novelty, brand identity, and traditional knowledge constraints.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto bg-transparent p-6 relative">
      <div className="max-w-4xl mx-auto space-y-6">
        
        {/* Header Section */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-black text-[#12442d] font-serif-heading uppercase tracking-tight">IP Protection Strategy</h1>
            <p className="text-sm text-[#667768] font-medium">Recommended IP protection routes for {productName}</p>
          </div>
          <button 
            onClick={() => handleGenerate(true)}
            className="p-2 bg-white border border-[#dacdb7] text-[#667768] hover:text-[#12442d] hover:bg-[#f6efe4] rounded-lg transition"
            title="Recalculate Strategy"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>

        {/* Overall Strategy Card */}
        <div className="bg-white rounded-2xl border border-[#dacdb7] p-6 shadow-sm">
          <h2 className="text-lg font-black text-[#12442d] font-serif-heading mb-2">{strategy.overall_strategy.headline}</h2>
          <p className="text-sm text-[#4a5c4d] mb-5">{strategy.overall_strategy.summary}</p>

          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1 bg-[#f6efe4] rounded-xl p-4 border border-[#e8dfd0]">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#144e34] block mb-1">Primary Protection</span>
              <div className="font-bold text-[#12442d] flex items-center gap-2">
                <Target className="w-4 h-4 text-[#1b5e3a]" />
                {strategy.overall_strategy.primary_route.replace(/_/g, ' ')}
              </div>
            </div>
            {strategy.overall_strategy.secondary_routes.length > 0 && (
              <div className="flex-1 bg-[#fcfaf6] rounded-xl p-4 border border-[#dacdb7]">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#667768] block mb-1">Secondary / Conditional</span>
                <div className="flex flex-wrap gap-2">
                  {strategy.overall_strategy.secondary_routes.map((r: string) => (
                    <span key={r} className="text-xs font-bold text-[#4a5c4d] bg-[#f0eadd] px-2 py-1 rounded-md">
                      {r.replace(/_/g, ' ')}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Protection Map (Routes Grid) */}
        <div>
          <h3 className="text-sm font-bold text-[#12442d] uppercase tracking-wider mb-4 border-b border-[#dacdb7] pb-2">Protection Map</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {strategy.routes.map((route: any) => {
              const style = getPriorityStyles(route.priority);
              return (
                <div 
                  key={route.route} 
                  onClick={() => setSelectedRoute(route)}
                  className={`border rounded-xl p-4 cursor-pointer hover:shadow-md transition-all flex flex-col justify-between ${style} relative overflow-hidden`}
                >
                  <div className="space-y-2 mb-4">
                    <div className="flex items-center justify-between">
                      <div className="p-2 bg-white/50 rounded-lg backdrop-blur-sm">
                        {getRouteIcon(route.route)}
                      </div>
                      <span className="text-[10px] font-extrabold px-2 py-1 rounded-full bg-white/70 backdrop-blur-sm shadow-sm uppercase tracking-wider">
                        {route.priority.replace('_', ' ')}
                      </span>
                    </div>
                    <h4 className="font-black text-sm uppercase tracking-tight">{route.title}</h4>
                    <p className="text-xs leading-relaxed opacity-90 line-clamp-2">{route.summary}</p>
                  </div>
                  <div className="flex items-center text-[10px] font-bold uppercase tracking-wider opacity-80 pt-2 border-t border-black/10">
                    Explore Analysis <ChevronRight className="w-3 h-3 ml-1" />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Priority Actions */}
        <div className="bg-white rounded-2xl border border-[#dacdb7] p-6 shadow-sm mt-8">
          <h3 className="text-sm font-bold text-[#12442d] uppercase tracking-wider mb-4">Recommended Next Steps</h3>
          <div className="space-y-3">
            {strategy.priority_actions.map((action: string, idx: number) => (
              <div key={idx} className="flex items-start gap-3 bg-[#fcfaf6] p-3 rounded-xl border border-[#e8dfd0]">
                <div className="text-[#1b5e3a] font-black text-sm w-5 shrink-0 pt-0.5">{(idx + 1).toString().padStart(2, '0')}</div>
                <p className="text-sm text-[#2b3c2f] font-medium leading-relaxed">{action}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Legal Disclaimer */}
        <div className="flex items-start gap-2 bg-[#fefaf0] border border-[#f2deb1] text-[#7e5c1d] p-4 rounded-xl text-xs">
          <Info className="w-4 h-4 shrink-0 mt-0.5" />
          <div className="space-y-1">
            {strategy.limitations.map((lim: string, idx: number) => (
              <p key={idx} className="font-medium">{lim}</p>
            ))}
          </div>
        </div>
      </div>

      {/* Detail Modal */}
      <AnimatePresence>
        {selectedRoute && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="bg-white w-full max-w-lg rounded-2xl shadow-xl overflow-hidden flex flex-col max-h-[85vh]"
            >
              <div className={`p-5 flex items-start justify-between border-b ${getPriorityStyles(selectedRoute.priority)}`}>
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-white/50 rounded-xl backdrop-blur-sm shadow-sm">
                    {getRouteIcon(selectedRoute.route)}
                  </div>
                  <div>
                    <h3 className="font-black text-lg uppercase tracking-tight">{selectedRoute.title}</h3>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-black/10 uppercase tracking-wider">
                        {selectedRoute.priority.replace('_', ' ')}
                      </span>
                      <span className="text-[10px] font-bold opacity-75">
                        STATUS: {selectedRoute.status}
                      </span>
                    </div>
                  </div>
                </div>
                <button 
                  onClick={() => setSelectedRoute(null)}
                  className="p-1.5 rounded-lg hover:bg-black/10 transition"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              
              <div className="p-6 overflow-y-auto space-y-6">
                <div>
                  <h4 className="text-xs font-bold text-[#144e34] uppercase tracking-wider mb-2">Why this route?</h4>
                  <p className="text-sm text-[#4a5c4d] leading-relaxed bg-[#fcfaf6] p-3 rounded-xl border border-[#e8dfd0]">
                    {selectedRoute.why}
                  </p>
                </div>

                {selectedRoute.verification_points?.length > 0 && (
                  <div>
                    <h4 className="text-xs font-bold text-[#144e34] uppercase tracking-wider mb-2">What needs verification?</h4>
                    <ul className="space-y-2">
                      {selectedRoute.verification_points.map((pt: string, idx: number) => (
                        <li key={idx} className="flex items-start gap-2 text-sm text-[#2b3c2f]">
                          <CheckCircle2 className="w-4 h-4 text-[#1b5e3a] shrink-0 mt-0.5" />
                          <span>{pt}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div>
                  <h4 className="text-xs font-bold text-[#144e34] uppercase tracking-wider mb-2">Recommended Next Action</h4>
                  <div className="bg-[#e7f3ec] text-[#144e34] p-3 rounded-xl border border-[#c4e0ce] text-sm font-semibold">
                    {selectedRoute.next_action}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-[#e8dfd0]">
                  <span className="text-xs font-bold text-[#667768] uppercase tracking-wider">Analysis Confidence</span>
                  <div className="flex items-center gap-2">
                    <div className="w-24 h-2 bg-[#f0eadd] rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-[#1b5e3a]" 
                        style={{ width: `${Math.round(selectedRoute.confidence * 100)}%` }}
                      />
                    </div>
                    <span className="text-sm font-bold text-[#1b5e3a]">
                      {Math.round(selectedRoute.confidence * 100)}%
                    </span>
                  </div>
                </div>

              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}

"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

interface RiskItem {
  category: string;
  level: "LOW" | "MEDIUM" | "HIGH" | "UNKNOWN";
  title: string;
  summary: string;
  reason: string;
  recommended_action: string;
  confidence?: number;
  evidence: any[];
}

interface ComplianceRiskScanResult {
  product_id: number;
  overall_risk: {
    score: number;
    level: "LOW" | "MEDIUM" | "HIGH" | "UNKNOWN";
  };
  risks: RiskItem[];
  priority_actions: string[];
  limitations: string[];
  generated_at: string;
}

import { fetchAPI } from "@/lib/api";

export default function RiskScannerClient({ productId }: { productId: number }) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedRisk, setSelectedRisk] = useState<RiskItem | null>(null);

  useEffect(() => {
    fetchScan();
  }, [productId]);

  const fetchScan = async () => {
    setLoading(true);
    setError(null);
    try {
      let json;
      try {
        json = await fetchAPI(`/products/${productId}/risk-scan`, { method: "GET" });
      } catch (err: any) {
        if (err.message && err.message.toLowerCase().includes("not found")) {
          // Trigger a new scan if one doesn't exist
          json = await fetchAPI(`/products/${productId}/risk-scan`, { method: "POST" });
        } else {
          throw err;
        }
      }
      setData(json);
    } catch (err: any) {
      setError(err.message || "Failed to fetch risk scan");
    } finally {
      setLoading(false);
    }
  };

  const forceRescan = async () => {
    setLoading(true);
    try {
      const json = await fetchAPI(`/products/${productId}/risk-scan?force=true`, { method: "POST" });
      setData(json);
    } catch (err: any) {
      setError(err.message || "Failed to generate risk scan");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col justify-center items-center h-64 space-y-4">
        <div className="w-10 h-10 border-3 border-[#1b5e3a] border-t-transparent rounded-full animate-spin"></div>
        <div className="text-[#667768] font-medium text-sm space-y-1">
          <p>✓ Product classification</p>
          <p>✓ IP assessment</p>
          <p>✓ Traditional knowledge assessment</p>
          <p>✓ Biodiversity assessment</p>
          <p>✓ Claims assessment</p>
          <p>✓ Regulatory assessment</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-[#fdf4f4] p-4 border border-[#f5c6c6] rounded-xl text-[#a82929] text-sm shadow-2xs">
        <span className="font-bold">Error:</span> {error}
        <button onClick={fetchScan} className="ml-4 font-bold text-[#822121] hover:underline">Retry</button>
      </div>
    );
  }

  if (!data) return null;

  const result: ComplianceRiskScanResult = data.result_json;

  return (
    <div className="space-y-8">
      {/* Overall Score */}
      <div className="bg-[#fcfaf6] p-6 rounded-xl shadow-2xs border border-[#dacdb7] flex items-center justify-between">
        <div>
          <h2 className="text-xl font-black text-[#12442d] font-serif-heading">Overall Risk</h2>
          <p className="text-[#667768] text-sm mt-1">{result.risks.filter(r => r.level !== "LOW").length} areas require attention</p>
        </div>
        <div className="text-center">
          <div className={`text-4xl font-black ${
            result.overall_risk.level === 'HIGH' ? 'text-[#a82929]' :
            result.overall_risk.level === 'MEDIUM' ? 'text-[#c98a2c]' :
            'text-[#136639]'
          }`}>
            {result.overall_risk.score}
          </div>
          <div className="text-[11px] font-bold text-[#667768] uppercase tracking-wider mt-1">
            {result.overall_risk.level}
          </div>
        </div>
        <button onClick={forceRescan} className="text-[#1b5e3a] text-sm font-bold hover:underline">Re-scan</button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2 space-y-4">
          <h3 className="text-lg font-bold text-[#12442d] border-b border-[#dacdb7] pb-2 font-serif-heading">Risk Overview</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {result.risks.map((risk, idx) => (
              <div 
                key={idx} 
                className={`p-4 border rounded-xl shadow-2xs cursor-pointer transition hover:-translate-y-0.5 ${
                  risk.level === 'HIGH' ? 'bg-[#fdf4f4] border-[#f5c6c6]' :
                  risk.level === 'MEDIUM' ? 'bg-[#fefaf0] border-[#f2deb1]' :
                  risk.level === 'UNKNOWN' ? 'bg-[#f6efe1] border-[#dacdb7]' :
                  'bg-[#eef6f1] border-[#c5e1d0]'
                }`}
                onClick={() => setSelectedRisk(risk)}
              >
                <div className="flex items-start justify-between mb-2">
                  <div className="font-bold text-xs text-[#1c291e] flex items-center gap-2 uppercase tracking-tight">
                    {risk.level === 'HIGH' ? '⚠' : risk.level === 'MEDIUM' ? '⚠' : risk.level === 'UNKNOWN' ? '?' : '✓'} 
                    {risk.category.replace(/_/g, ' ')}
                  </div>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${
                    risk.level === 'HIGH' ? 'bg-[#fce8e8] text-[#a82929] border-[#fad4d4]' :
                    risk.level === 'MEDIUM' ? 'bg-[#fdf4e3] text-[#c98a2c] border-[#faeacb]' :
                    risk.level === 'UNKNOWN' ? 'bg-[#ece4d2] text-[#667768] border-[#ded5c5]' :
                    'bg-[#e2f1e6] text-[#136639] border-[#cbe8d4]'
                  }`}>
                    {risk.level}
                  </span>
                </div>
                <p className="text-[11px] text-[#4b5c4f] line-clamp-2 leading-relaxed">{risk.title}</p>
                <button className="text-[#1b5e3a] font-bold text-[10px] mt-3 uppercase tracking-wider hover:underline">View details</button>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <h3 className="text-lg font-bold text-[#12442d] border-b border-[#dacdb7] pb-2 font-serif-heading">Priority Actions</h3>
          <ol className="list-decimal pl-5 space-y-3 text-[11px] font-medium text-[#4b5c4f]">
            {result.priority_actions.map((action, idx) => (
              <li key={idx} className="pl-1">{action}</li>
            ))}
          </ol>
        </div>
      </div>

      <div className="text-[11px] text-[#758677] border-t border-[#dacdb7] pt-4 mt-6">
        <h4 className="font-bold text-[#667768] uppercase tracking-wider mb-2">Limitations</h4>
        <ul className="list-disc pl-4 space-y-1">
          {result.limitations.map((lim, idx) => (
            <li key={idx}>{lim}</li>
          ))}
        </ul>
      </div>

      {/* Modal / Detail Panel */}
      {selectedRisk && (
        <div className="fixed inset-0 bg-[#12442d]/40 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-[#fcfaf6] rounded-2xl border border-[#dacdb7] max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 md:p-8 relative shadow-2xs">
            <button 
              className="absolute top-4 right-4 text-[#88988a] hover:text-[#1b5e3a] p-1.5 hover:bg-[#ece4d2] rounded-lg transition"
              onClick={() => setSelectedRisk(null)}
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
            </button>
            <h2 className="text-2xl font-black text-[#12442d] mb-2 pr-8 font-serif-heading uppercase tracking-tight">
              {selectedRisk.category.replace(/_/g, ' ')}
            </h2>
            <div className={`inline-block mb-6 px-3 py-1 rounded-md text-[11px] font-bold border ${
              selectedRisk.level === 'HIGH' ? 'bg-[#fce8e8] text-[#a82929] border-[#fad4d4]' :
              selectedRisk.level === 'MEDIUM' ? 'bg-[#fdf4e3] text-[#c98a2c] border-[#faeacb]' :
              selectedRisk.level === 'UNKNOWN' ? 'bg-[#ece4d2] text-[#667768] border-[#ded5c5]' :
              'bg-[#e2f1e6] text-[#136639] border-[#cbe8d4]'
            }`}>
              {selectedRisk.level} Risk
            </div>

            <div className="space-y-6">
              <div>
                <h3 className="text-xs font-bold text-[#1b5e3a] uppercase tracking-wider border-b border-[#dacdb7] pb-1.5 mb-3">
                  Why was this detected?
                </h3>
                <p className="text-[13px] text-[#1c291e] leading-relaxed font-medium">{selectedRisk.reason}</p>
                <p className="text-[11px] text-[#4b5c4f] mt-2 bg-[#f4eee1] p-3 rounded-xl border border-[#ded5c5] leading-relaxed">
                  {selectedRisk.summary}
                </p>
              </div>

              <div>
                <h3 className="text-xs font-bold text-[#1b5e3a] uppercase tracking-wider border-b border-[#dacdb7] pb-1.5 mb-3">
                  What should I check?
                </h3>
                <p className="text-[13px] text-[#1c291e] font-medium">{selectedRisk.recommended_action}</p>
              </div>

              {selectedRisk.evidence && selectedRisk.evidence.length > 0 && (
                <div>
                  <h3 className="text-xs font-bold text-[#1b5e3a] uppercase tracking-wider border-b border-[#dacdb7] pb-1.5 mb-3">
                    Evidence
                  </h3>
                  <div className="space-y-3">
                    {selectedRisk.evidence.map((ev, idx) => (
                      <div key={idx} className="bg-[#ffffff] p-3.5 rounded-xl border border-[#ded5c5] text-[11px] shadow-2xs">
                        {ev.title && <div className="font-bold text-[#1c291e] text-[12px]">{ev.title}</div>}
                        {ev.citation && <div className="text-[#637365] mt-1.5 italic font-serif">"{ev.citation}"</div>}
                        <div className="flex gap-2 mt-3">
                          {ev.evidence_type && <span className="px-2 py-0.5 bg-[#f6efe4] border border-[#dacdb7] text-[#1b5e3a] rounded-md font-bold">{ev.evidence_type}</span>}
                          {ev.source && <span className="px-2 py-0.5 bg-[#ece4d2] text-[#4b5c4f] border border-[#ded5c5] rounded-md font-bold">{ev.source}</span>}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              
              {selectedRisk.confidence && (
                <div className="text-[11px] font-bold text-[#758677] uppercase tracking-wider">
                  Confidence Score: {(selectedRisk.confidence * 100).toFixed(0)}%
                </div>
              )}
              
              <div className="bg-[#fefaf0] p-3 rounded-xl border border-[#f2deb1] text-[11px] text-[#7e5c1d] flex items-start gap-2">
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 mt-0.5 text-[#c98a2c]"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>
                <span><strong>Important:</strong> Potential risk ≠ confirmed legal issue. Always verify with counsel.</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

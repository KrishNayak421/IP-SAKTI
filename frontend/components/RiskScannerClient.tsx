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
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
        <div className="text-gray-600">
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
      <div className="bg-red-50 p-4 border border-red-200 rounded-md text-red-700">
        Error: {error}
        <button onClick={fetchScan} className="ml-4 underline">Retry</button>
      </div>
    );
  }

  if (!data) return null;

  const result: ComplianceRiskScanResult = data.result_json;

  return (
    <div className="space-y-8">
      {/* Overall Score */}
      <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-gray-800">Overall Risk</h2>
          <p className="text-gray-500 mt-1">{result.risks.filter(r => r.level !== "LOW").length} areas require attention</p>
        </div>
        <div className="text-center">
          <div className={`text-4xl font-bold ${
            result.overall_risk.level === 'HIGH' ? 'text-red-600' :
            result.overall_risk.level === 'MEDIUM' ? 'text-yellow-600' :
            'text-green-600'
          }`}>
            {result.overall_risk.score}
          </div>
          <div className="text-sm font-medium text-gray-500 uppercase tracking-wider mt-1">
            {result.overall_risk.level}
          </div>
        </div>
        <button onClick={forceRescan} className="text-indigo-600 text-sm underline">Re-scan</button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2 space-y-4">
          <h3 className="text-lg font-semibold text-gray-800 border-b pb-2">Risk Overview</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {result.risks.map((risk, idx) => (
              <div 
                key={idx} 
                className={`p-4 border rounded-lg cursor-pointer transition-shadow hover:shadow-md ${
                  risk.level === 'HIGH' ? 'bg-red-50 border-red-200' :
                  risk.level === 'MEDIUM' ? 'bg-yellow-50 border-yellow-200' :
                  risk.level === 'UNKNOWN' ? 'bg-gray-50 border-gray-200' :
                  'bg-green-50 border-green-200'
                }`}
                onClick={() => setSelectedRisk(risk)}
              >
                <div className="flex items-start justify-between mb-2">
                  <div className="font-semibold text-gray-800 flex items-center gap-2">
                    {risk.level === 'HIGH' ? '⚠' : risk.level === 'MEDIUM' ? '⚠' : risk.level === 'UNKNOWN' ? '?' : '✓'} 
                    {risk.category.replace(/_/g, ' ')}
                  </div>
                  <span className={`text-xs font-bold px-2 py-1 rounded ${
                    risk.level === 'HIGH' ? 'bg-red-100 text-red-800' :
                    risk.level === 'MEDIUM' ? 'bg-yellow-100 text-yellow-800' :
                    risk.level === 'UNKNOWN' ? 'bg-gray-200 text-gray-800' :
                    'bg-green-100 text-green-800'
                  }`}>
                    {risk.level}
                  </span>
                </div>
                <p className="text-sm text-gray-600 line-clamp-2">{risk.title}</p>
                <button className="text-indigo-600 text-xs mt-3 underline">View details</button>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-gray-800 border-b pb-2">Priority Actions</h3>
          <ol className="list-decimal pl-5 space-y-3 text-sm text-gray-700">
            {result.priority_actions.map((action, idx) => (
              <li key={idx} className="pl-1">{action}</li>
            ))}
          </ol>
        </div>
      </div>

      <div className="text-xs text-gray-400 border-t pt-4">
        <h4 className="font-semibold mb-1">LIMITATIONS</h4>
        <ul className="list-disc pl-4 space-y-1">
          {result.limitations.map((lim, idx) => (
            <li key={idx}>{lim}</li>
          ))}
        </ul>
      </div>

      {/* Modal / Detail Panel */}
      {selectedRisk && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 relative">
            <button 
              className="absolute top-4 right-4 text-gray-500 hover:text-gray-800 text-xl font-bold"
              onClick={() => setSelectedRisk(null)}
            >
              ×
            </button>
            <h2 className="text-2xl font-bold mb-2 pr-8">{selectedRisk.category.replace(/_/g, ' ')}</h2>
            <div className={`inline-block mb-6 px-3 py-1 rounded-full text-sm font-semibold ${
              selectedRisk.level === 'HIGH' ? 'bg-red-100 text-red-800' :
              selectedRisk.level === 'MEDIUM' ? 'bg-yellow-100 text-yellow-800' :
              selectedRisk.level === 'UNKNOWN' ? 'bg-gray-200 text-gray-800' :
              'bg-green-100 text-green-800'
            }`}>
              {selectedRisk.level} Risk
            </div>

            <div className="space-y-6">
              <div>
                <h3 className="font-semibold text-gray-900 border-b pb-1 mb-2">Why was this detected?</h3>
                <p className="text-gray-700">{selectedRisk.reason}</p>
                <p className="text-gray-600 text-sm mt-2">{selectedRisk.summary}</p>
              </div>

              <div>
                <h3 className="font-semibold text-gray-900 border-b pb-1 mb-2">What should I check?</h3>
                <p className="text-gray-700">{selectedRisk.recommended_action}</p>
              </div>

              {selectedRisk.evidence && selectedRisk.evidence.length > 0 && (
                <div>
                  <h3 className="font-semibold text-gray-900 border-b pb-1 mb-2">Evidence</h3>
                  <div className="space-y-3">
                    {selectedRisk.evidence.map((ev, idx) => (
                      <div key={idx} className="bg-gray-50 p-3 rounded border text-sm">
                        {ev.title && <div className="font-medium text-gray-800">{ev.title}</div>}
                        {ev.citation && <div className="text-gray-600 mt-1 italic">"{ev.citation}"</div>}
                        <div className="flex gap-2 mt-2">
                          {ev.evidence_type && <span className="px-2 py-0.5 bg-indigo-100 text-indigo-800 rounded text-xs">{ev.evidence_type}</span>}
                          {ev.source && <span className="px-2 py-0.5 bg-gray-200 text-gray-800 rounded text-xs">{ev.source}</span>}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              
              {selectedRisk.confidence && (
                <div className="text-sm text-gray-500">
                  Confidence Score: {(selectedRisk.confidence * 100).toFixed(0)}%
                </div>
              )}
              
              <div className="bg-yellow-50 p-3 rounded-md border border-yellow-200 text-sm text-yellow-800">
                <strong>Important:</strong> Potential risk ≠ confirmed legal issue.
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

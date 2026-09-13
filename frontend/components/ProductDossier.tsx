import React, { useEffect, useState } from 'react';
import { Shield, Settings, FileText, CheckCircle2, ChevronRight, AlertTriangle, BookOpen, Activity, Link2, Factory } from 'lucide-react';

export default function ProductDossier({ product, onChatWithCopilot }: { product: any, onChatWithCopilot: (prompt: string) => void }) {
  const readiness = product?.readiness_percentage || 0;
  const riskLevel = product?.risk_level || 'UNKNOWN';

  return (
    <div className="w-full h-full overflow-y-auto p-8 space-y-8 bg-white/50">
      
      {/* Dossier Header */}
      <div className="bg-white rounded-3xl p-8 border border-[#163C27]/10 shadow-lg relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-[#10B981]/5 rounded-full blur-3xl -mr-20 -mt-20"></div>
        <div className="relative z-10 flex flex-col sm:flex-row gap-6 justify-between items-start sm:items-center">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#10B981]/10 text-xs font-bold text-[#163C27] border border-[#10B981]/20 mb-3">
              <Shield className="w-3.5 h-3.5" />
              <span>Preliminary: {product?.product_type || 'Unknown'}</span>
            </div>
            <h1 className="text-4xl font-serif-heading font-bold text-[#14281D]">{product?.name || 'Untitled Product'}</h1>
            <p className="text-sm text-[#637365] mt-2 font-medium max-w-xl">
              {product?.description}
            </p>
          </div>
          
          <div className="flex flex-col items-end gap-2 bg-[#F7F4EC] p-4 rounded-2xl border border-[#163C27]/10 min-w-[200px]">
            <div className="flex justify-between w-full text-xs font-bold text-[#637365] uppercase tracking-wider">
              <span>Readiness</span>
              <span>{readiness}%</span>
            </div>
            <div className="w-full h-2 bg-[#E8EFE9] rounded-full overflow-hidden">
              <div className="h-full bg-[#10B981]" style={{ width: `${readiness}%` }}></div>
            </div>
            <div className="flex justify-between w-full text-xs mt-2">
              <span className="text-[#637365]">Risk Profile</span>
              <span className={`font-bold ${riskLevel === 'HIGH' ? 'text-red-600' : riskLevel === 'MEDIUM' ? 'text-amber-600' : 'text-emerald-600'}`}>
                {riskLevel}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column - Main Details */}
        <div className="lg:col-span-2 space-y-8">
          
          {/* Formula Section */}
          <div className="bg-white rounded-3xl p-6 border border-[#163C27]/10 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-[#14281D] flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-[#10B981]" />
                Formula & Composition
              </h3>
              <span className="text-xs font-bold px-2 py-1 bg-[#E8EFE9] text-[#163C27] rounded-md">
                {product?.dosage_form || 'No dosage specified'}
              </span>
            </div>
            
            {product?.ingredients && product.ingredients.length > 0 ? (
              <div className="space-y-3">
                {product.ingredients.map((ing: any, idx: number) => (
                  <div key={idx} className="flex justify-between items-center p-3 bg-[#F7F4EC] rounded-xl border border-[#163C27]/5">
                    <div>
                      <p className="text-sm font-bold text-[#14281D]">{ing.ingredient_name}</p>
                      {ing.botanical_name && <p className="text-xs text-[#637365] italic">{ing.botanical_name}</p>}
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-[#14281D]">{ing.quantity} {ing.unit}</p>
                      <p className="text-xs text-[#637365]">{ing.plant_part} • {ing.ingredient_form}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-[#637365] italic">No ingredients added yet.</p>
            )}
          </div>

          {/* Claims Section */}
          <div className="bg-white rounded-3xl p-6 border border-[#163C27]/10 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-[#14281D] flex items-center gap-2">
                <Activity className="w-5 h-5 text-[#10B981]" />
                Therapeutic Claims & Intended Use
              </h3>
            </div>
            <div className="mb-4 p-4 bg-[#F7F4EC] rounded-xl">
              <p className="text-xs font-bold text-[#637365] uppercase mb-1">Intended Use</p>
              <p className="text-sm text-[#14281D]">{product?.intended_use || 'Not specified'}</p>
            </div>
            {product?.claims && product.claims.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-bold text-[#637365] uppercase mb-1">Marketing Claims</p>
                {product.claims.map((claim: any, idx: number) => (
                  <div key={idx} className="p-3 border border-[#163C27]/10 rounded-lg text-sm text-[#14281D] bg-white">
                    "{claim.claim_text}"
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column - Actions & Status */}
        <div className="space-y-6">
          
          {/* Quick Actions */}
          <div className="bg-[#163C27] rounded-3xl p-6 text-white shadow-lg">
            <h3 className="text-sm font-bold mb-4 uppercase tracking-widest text-[#E8EFE9]">Auditor Actions</h3>
            <div className="space-y-3">
              <button 
                onClick={() => onChatWithCopilot("Run a full compliance risk scan on this product")}
                className="w-full flex items-center justify-between p-3 bg-white/10 hover:bg-white/20 rounded-xl transition-colors text-sm font-bold"
              >
                Run Compliance Scan <ChevronRight className="w-4 h-4" />
              </button>
              <button 
                onClick={() => onChatWithCopilot("Generate a regulatory roadmap for launching this product")}
                className="w-full flex items-center justify-between p-3 bg-white/10 hover:bg-white/20 rounded-xl transition-colors text-sm font-bold"
              >
                View Regulatory Roadmap <ChevronRight className="w-4 h-4" />
              </button>
              <button 
                onClick={() => onChatWithCopilot("Review these claims against the Magic Remedies Act")}
                className="w-full flex items-center justify-between p-3 bg-white/10 hover:bg-white/20 rounded-xl transition-colors text-sm font-bold"
              >
                Scan Claims (DMR Act) <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Manufacturing Info */}
          <div className="bg-white rounded-3xl p-6 border border-[#163C27]/10 shadow-sm">
            <h3 className="text-sm font-bold text-[#14281D] flex items-center gap-2 mb-4 uppercase tracking-widest">
              <Factory className="w-4 h-4 text-[#10B981]" />
              Manufacturing
            </h3>
            <div className="space-y-4">
              <div>
                <p className="text-xs text-[#637365]">Pathway</p>
                <p className="text-sm font-bold text-[#14281D]">{product?.manufacturing_type || 'Undecided'}</p>
              </div>
              {product?.manufacturer_name && (
                <div>
                  <p className="text-xs text-[#637365]">Manufacturer</p>
                  <p className="text-sm font-bold text-[#14281D]">{product.manufacturer_name}</p>
                </div>
              )}
              {product?.licence_number && (
                <div>
                  <p className="text-xs text-[#637365]">Licence Number</p>
                  <p className="text-sm font-mono bg-[#E8EFE9] px-2 py-1 rounded inline-block mt-1 text-[#163C27]">{product.licence_number}</p>
                </div>
              )}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}

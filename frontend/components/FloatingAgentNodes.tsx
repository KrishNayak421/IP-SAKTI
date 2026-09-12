'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { ShieldCheck, Database, FileCheck2, Cpu, Activity, Sparkles, CheckCircle2, Zap } from 'lucide-react';

interface FloatingAgentNodesProps {
  onSelectNode: (nodeId: string) => void;
}

export function FloatingAgentNodes({ onSelectNode }: FloatingAgentNodesProps) {
  return (
    <div className="relative w-full h-[460px] flex items-center justify-center pointer-events-none">
      
      {/* Centerpiece Concentric Vortex Light Rings */}
      <div className="absolute w-72 h-72 rounded-full border-2 border-dashed border-[#10B981]/40 animate-spin-slow pointer-events-none flex items-center justify-center">
        <div className="w-56 h-56 rounded-full border border-[#10B981]/30 animate-spin-reverse flex items-center justify-center">
          <div className="w-40 h-40 rounded-full border-2 border-dashed border-[#2D6A4F]/40 animate-spin-slow flex items-center justify-center">
            {/* Glowing Core */}
            <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-[#163C27] via-[#10B981] to-[#34D399] opacity-85 shadow-[0_0_80px_25px_rgba(16,185,129,0.45)] animate-pulse flex items-center justify-center">
              <Cpu className="w-8 h-8 text-white animate-pulse" />
            </div>
          </div>
        </div>
      </div>

      {/* Orbiting Glassmorphic Node 1: Top-Left (Rule 158B Agent) */}
      <motion.div
        whileHover={{ scale: 1.05, y: -4 }}
        onClick={() => onSelectNode('rule158b')}
        className="absolute top-4 left-2 sm:left-6 z-20 pointer-events-auto cursor-pointer"
      >
        <div className="bg-white/80 backdrop-blur-md border border-[#10B981]/35 p-3.5 rounded-2xl shadow-xl flex items-center gap-3 animate-float transition-all hover:border-[#10B981] hover:shadow-[0_0_25px_rgba(16,185,129,0.3)]">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#163C27] to-[#2D6A4F] flex items-center justify-center text-white shadow-xs">
            <FileCheck2 className="w-4 h-4 text-[#10B981]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h4 className="text-xs font-bold text-[#163C27] font-mono tracking-tight">Rule 158B Agent</h4>
              <span className="w-2 h-2 rounded-full bg-[#10B981] animate-ping" />
            </div>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="text-[10px] font-bold text-[#10B981] bg-[#10B981]/10 px-2 py-0.5 rounded-full flex items-center gap-1 border border-[#10B981]/20">
                <CheckCircle2 className="w-3 h-3 text-[#10B981]" /> Dossier Ready
              </span>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Orbiting Glassmorphic Node 2: Center-Left Focus (TKDL Prior-Art Scanner) */}
      <motion.div
        whileHover={{ scale: 1.05, y: -4 }}
        onClick={() => onSelectNode('tkdl')}
        className="absolute top-1/2 -translate-y-1/2 left-0 sm:-left-4 z-30 pointer-events-auto cursor-pointer"
      >
        <div className="bg-white/90 backdrop-blur-xl border border-[#10B981]/50 p-4 rounded-2xl shadow-[0_0_30px_rgba(16,185,129,0.22)] animate-float-delayed hover:border-[#10B981] hover:shadow-[0_0_35px_rgba(16,185,129,0.4)] transition-all min-w-[240px]">
          <div className="flex items-center justify-between gap-3 mb-2">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-[#E8EFE9] flex items-center justify-center text-[#163C27]">
                <Database className="w-4 h-4 text-[#10B981]" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-[#163C27] font-mono">TKDL Prior-Art Scanner</h4>
                <p className="text-[10px] text-[#526456]">340,000+ Formulations</p>
              </div>
            </div>
            <span className="text-[10px] font-mono font-bold text-[#10B981] bg-[#163C27] px-2 py-0.5 rounded-full">
              LIVE
            </span>
          </div>

          <div className="mt-3 pt-2.5 border-t border-[#163C27]/10 flex items-center justify-between">
            <div className="text-[11px] font-mono font-bold text-[#163C27]">
              Confidence: <span className="text-[#10B981] font-extrabold text-xs">94.2%</span>
            </div>
            
            {/* Live Micro-Waveform Visualizer */}
            <div className="flex items-center gap-0.5 h-4 px-1">
              <span className="w-1 bg-[#10B981] rounded-full animate-[wave-pulse_1.1s_ease-in-out_infinite]" />
              <span className="w-1 bg-[#2D6A4F] rounded-full animate-[wave-pulse_0.8s_ease-in-out_infinite_0.2s]" />
              <span className="w-1 bg-[#10B981] rounded-full animate-[wave-pulse_1.4s_ease-in-out_infinite_0.4s]" />
              <span className="w-1 bg-[#34D399] rounded-full animate-[wave-pulse_0.9s_ease-in-out_infinite_0.1s]" />
              <span className="w-1 bg-[#10B981] rounded-full animate-[wave-pulse_1.2s_ease-in-out_infinite_0.3s]" />
            </div>
          </div>
        </div>
      </motion.div>

      {/* Orbiting Glassmorphic Node 3: Bottom-Left (Section 3(p) Patent Guardrail) */}
      <motion.div
        whileHover={{ scale: 1.05, y: -4 }}
        onClick={() => onSelectNode('section3p')}
        className="absolute bottom-6 left-6 sm:left-12 z-20 pointer-events-auto cursor-pointer"
      >
        <div className="bg-white/80 backdrop-blur-md border border-[#163C27]/18 p-3.5 rounded-2xl shadow-lg flex items-center gap-3 animate-float transition-all hover:border-[#10B981] hover:shadow-[0_0_25px_rgba(16,185,129,0.3)]">
          <div className="w-9 h-9 rounded-xl bg-[#E8EFE9] flex items-center justify-center text-[#163C27]">
            <ShieldCheck className="w-4 h-4 text-[#10B981]" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-[#163C27] font-mono">Sec 3(p) Patent Guardrail</h4>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="text-[10px] font-medium text-[#163C27] bg-[#E8EFE9] px-2 py-0.5 rounded-full border border-[#163C27]/10 flex items-center gap-1">
                <Sparkles className="w-2.5 h-2.5 text-[#10B981]" /> Classical Samhita Match
              </span>
            </div>
          </div>
        </div>
      </motion.div>

    </div>
  );
}

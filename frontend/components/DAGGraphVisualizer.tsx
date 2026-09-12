'use client';

import React, { useState, useEffect, useRef, useLayoutEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Workflow, 
  GitFork, 
  Binary, 
  ShieldCheck, 
  Cpu, 
  Maximize2, 
  Minimize2, 
  RotateCcw, 
  X,
  SearchCode,
  Layers,
  ArrowRight
} from 'lucide-react';

interface NodeData {
  id: string;
  label: string;
  subLabel: string;
  icon: any;
  status: string;
  statusColor: string;
  details: string;
  stage: number;
}

interface PortPosition {
  x: number;
  y: number;
}

export function DAGGraphVisualizer() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [hoveredNode, setHoveredNode] = useState<string | null>(null);
  const [selectedNode, setSelectedNode] = useState<NodeData | null>(null);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [portCoords, setPortCoords] = useState<Record<string, PortPosition>>({});

  const nodes: NodeData[] = [
    {
      id: 'node1',
      stage: 1,
      label: 'Input Normalizer & Jurisdiction Router',
      subLabel: 'Scope: India Domestic + WIPO GRATK',
      icon: Workflow,
      status: 'ROUTED',
      statusColor: 'text-[#10B981] bg-[#10B981]/15 border border-[#10B981]/30',
      details: 'Normalizes botanical nomenclature (Withania somnifera) across Latin taxonomy, Ayurvedic Formulary of India (AFI) synonyms, and WIPO IGC / GRATK international codes.'
    },
    {
      id: 'node2a',
      stage: 2,
      label: 'AFI / Samhita Classifier',
      subLabel: 'Classical Text Retrieval',
      icon: Layers,
      status: '94% Confidence',
      statusColor: 'text-[#10B981] bg-[#10B981]/15 border border-[#10B981]/30',
      details: 'Searches 12,000+ classical formulations in Charaka Samhita & Sushruta Samhita to determine Classical vs Proprietary licensing path.'
    },
    {
      id: 'node2b',
      stage: 2,
      label: 'Section 3(p) Prior-Art Scanner',
      subLabel: 'CSIR-TKDL Database',
      icon: SearchCode,
      status: 'TKDL Hit Checked',
      statusColor: 'text-[#C2410C] bg-[#FEF2F2] border border-[#C2410C]/20',
      details: 'Executes vector similarity search against 340,000 CSIR-TKDL prior-art records to enforce non-patentability of traditional knowledge.'
    },
    {
      id: 'node2c',
      stage: 2,
      label: 'ABS Compliance Verifier',
      subLabel: 'Biological Diversity Act',
      icon: GitFork,
      status: 'NBA Sec 41(5)',
      statusColor: 'text-[#10B981] bg-[#10B981]/15 border border-[#10B981]/30',
      details: 'Calculates Access and Benefit-Sharing (ABS) compliance obligations and State Biodiversity Board (SBB) notification requirements.'
    },
    {
      id: 'node3',
      stage: 3,
      label: 'Hybrid RAG Synthesis & Reranker',
      subLabel: 'Vector DB + Knowledge Graph',
      icon: Binary,
      status: 'RERANK COMPLETE',
      statusColor: 'text-[#10B981] bg-[#10B981]/15 border border-[#10B981]/30',
      details: 'Combines dense vector embeddings (Pinecone) with PostgreSQL relational indices to generate grounded statutory reasoning context.'
    },
    {
      id: 'node4',
      stage: 4,
      label: 'Statutory Citation Validator',
      subLabel: 'Grounding Score: 98.4%',
      icon: ShieldCheck,
      status: 'ZERO HALLUCINATION',
      statusColor: 'text-[#10B981] bg-[#10B981]/15 border border-[#10B981]/30',
      details: 'Enforces strict statutory citation verification against gazette notifications and Indian Patent Office examination guidelines.'
    }
  ];

  // Measure port positions relative to container
  const updatePortPositions = () => {
    if (!containerRef.current) return;
    const containerRect = containerRef.current.getBoundingClientRect();
    const ports = containerRef.current.querySelectorAll<HTMLElement>('[data-port-id]');
    
    const newCoords: Record<string, PortPosition> = {};
    ports.forEach((el) => {
      const portId = el.getAttribute('data-port-id');
      if (portId) {
        const rect = el.getBoundingClientRect();
        newCoords[portId] = {
          x: rect.left - containerRect.left + rect.width / 2,
          y: rect.top - containerRect.top + rect.height / 2
        };
      }
    });
    setPortCoords(newCoords);
  };

  useLayoutEffect(() => {
    updatePortPositions();
  }, []);

  useEffect(() => {
    updatePortPositions();
    const handleResize = () => updatePortPositions();
    window.addEventListener('resize', handleResize);
    // Double check after a short delay for layout stabilization
    const timer = setTimeout(updatePortPositions, 150);
    return () => {
      window.removeEventListener('resize', handleResize);
      clearTimeout(timer);
    };
  }, []);

  // Helper to generate smooth cubic Bezier path between two ports
  const drawBezierPath = (startId: string, endId: string) => {
    const p1 = portCoords[startId];
    const p2 = portCoords[endId];
    if (!p1 || !p2) return '';

    const deltaX = p2.x - p1.x;
    const controlPointOffset = Math.max(deltaX * 0.45, 30);
    
    return `M ${p1.x} ${p1.y} C ${p1.x + controlPointOffset} ${p1.y}, ${p2.x - controlPointOffset} ${p2.y}, ${p2.x} ${p2.y}`;
  };

  // Define DAG connection edges (Source Port -> Target Port)
  const connections = [
    { from: 'node1-out', to: 'node2a-in', key: '1-2a', sourceNode: 'node1', targetNode: 'node2a' },
    { from: 'node1-out', to: 'node2b-in', key: '1-2b', sourceNode: 'node1', targetNode: 'node2b' },
    { from: 'node1-out', to: 'node2c-in', key: '1-2c', sourceNode: 'node1', targetNode: 'node2c' },
    { from: 'node2a-out', to: 'node3-in', key: '2a-3', sourceNode: 'node2a', targetNode: 'node3' },
    { from: 'node2b-out', to: 'node3-in', key: '2b-3', sourceNode: 'node2b', targetNode: 'node3' },
    { from: 'node2c-out', to: 'node3-in', key: '2c-3', sourceNode: 'node2c', targetNode: 'node3' },
    { from: 'node3-out', to: 'node4-in', key: '3-4', sourceNode: 'node3', targetNode: 'node4' },
  ];

  return (
    <div className="bg-white/80 backdrop-blur-md rounded-2xl border border-[#123321]/12 p-6 shadow-sm relative space-y-6">
      
      {/* Topology Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#123321]/08 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-[#123321] text-[#10B981] flex items-center justify-center">
            <Cpu className="w-4 h-4 text-[#10B981]" />
          </div>
          <div>
            <h3 className="font-mono text-xs font-bold text-[#123321] uppercase tracking-wider">
              Agentic Execution Topology (DAG Graph)
            </h3>
            <p className="text-[11px] font-mono text-[#123321]/60">
              LangGraph Multi-Agent RAG Parallel Pipeline
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#10B981]/10 border border-[#10B981]/25 text-[11px] font-mono font-bold text-[#10B981]">
            <span className="w-2 h-2 rounded-full bg-[#10B981] animate-pulse" />
            ● 4 Active Processes // LangGraph Mesh
          </span>
        </div>
      </div>

      {/* Interactive DAG Visual Canvas Container */}
      <div 
        ref={containerRef}
        className="relative min-h-[420px] bg-[#F7F4EC]/70 rounded-xl border border-[#123321]/10 p-6 sm:p-8 flex items-center overflow-x-auto transition-transform"
        style={{ transform: `scale(${zoomLevel})`, transformOrigin: 'top left' }}
      >
        {/* SVG Connector Layer */}
        <svg className="absolute inset-0 w-full h-full pointer-events-none z-0">
          {connections.map((conn) => {
            const pathD = drawBezierPath(conn.from, conn.to);
            if (!pathD) return null;

            const isPathActive = 
              hoveredNode === conn.sourceNode || 
              hoveredNode === conn.targetNode || 
              hoveredNode === null;

            const isHighlighted = 
              hoveredNode === conn.sourceNode || 
              hoveredNode === conn.targetNode;

            return (
              <g key={conn.key}>
                {/* Background Shadow Line */}
                <path
                  d={pathD}
                  fill="none"
                  stroke={isHighlighted ? 'rgba(16, 185, 129, 0.25)' : 'rgba(18, 51, 33, 0.06)'}
                  strokeWidth={isHighlighted ? 6 : 4}
                  strokeLinecap="round"
                />
                {/* Active Directional Flow Line */}
                <path
                  d={pathD}
                  fill="none"
                  stroke={isHighlighted ? '#10B981' : 'rgba(18, 51, 33, 0.35)'}
                  strokeWidth={isHighlighted ? 2.5 : 1.5}
                  strokeDasharray={isHighlighted ? '6 6' : '4 4'}
                  className={isHighlighted ? 'animate-[dash-flow_1s_linear_infinite]' : ''}
                  style={{
                    transition: 'stroke 0.2s ease, stroke-width 0.2s ease'
                  }}
                />
              </g>
            );
          })}
        </svg>

        {/* 4-Stage Horizontal Pipeline Flow Layout */}
        <div className="relative z-10 w-full min-w-[780px] grid grid-cols-4 gap-8 items-center">
          
          {/* STAGE 1: ENTRY ROUTER (1 card) */}
          <div className="flex flex-col justify-center">
            <NodeCard 
              node={nodes[0]} 
              isHovered={hoveredNode === nodes[0].id}
              onHover={() => setHoveredNode(nodes[0].id)}
              onLeave={() => setHoveredNode(null)}
              onClick={() => setSelectedNode(nodes[0])}
              hasInPort={false}
              hasOutPort={true}
            />
          </div>

          {/* STAGE 2: PARALLEL RETRIEVAL BRANCHES (3 cards stacked vertically) */}
          <div className="flex flex-col justify-center space-y-4">
            <NodeCard 
              node={nodes[1]} 
              isHovered={hoveredNode === nodes[1].id}
              onHover={() => setHoveredNode(nodes[1].id)}
              onLeave={() => setHoveredNode(null)}
              onClick={() => setSelectedNode(nodes[1])}
              hasInPort={true}
              hasOutPort={true}
            />
            <NodeCard 
              node={nodes[2]} 
              isHovered={hoveredNode === nodes[2].id}
              onHover={() => setHoveredNode(nodes[2].id)}
              onLeave={() => setHoveredNode(null)}
              onClick={() => setSelectedNode(nodes[2])}
              hasInPort={true}
              hasOutPort={true}
            />
            <NodeCard 
              node={nodes[3]} 
              isHovered={hoveredNode === nodes[3].id}
              onHover={() => setHoveredNode(nodes[3].id)}
              onLeave={() => setHoveredNode(null)}
              onClick={() => setSelectedNode(nodes[3])}
              hasInPort={true}
              hasOutPort={true}
            />
          </div>

          {/* STAGE 3: HYBRID RAG SYNTHESIS (1 card) */}
          <div className="flex flex-col justify-center">
            <NodeCard 
              node={nodes[4]} 
              isHovered={hoveredNode === nodes[4].id}
              onHover={() => setHoveredNode(nodes[4].id)}
              onLeave={() => setHoveredNode(null)}
              onClick={() => setSelectedNode(nodes[4])}
              hasInPort={true}
              hasOutPort={true}
            />
          </div>

          {/* STAGE 4: CITATION VALIDATOR (1 card) */}
          <div className="flex flex-col justify-center">
            <NodeCard 
              node={nodes[5]} 
              isHovered={hoveredNode === nodes[5].id}
              onHover={() => setHoveredNode(nodes[5].id)}
              onLeave={() => setHoveredNode(null)}
              onClick={() => setSelectedNode(nodes[5])}
              hasInPort={true}
              hasOutPort={false}
            />
          </div>

        </div>

        {/* Bottom-Right Vector Zoom Toolbar */}
        <div className="absolute bottom-3 right-3 z-20 bg-white/90 border border-[#123321]/15 rounded-lg p-1 flex items-center space-x-1 shadow-xs">
          <button
            onClick={() => setZoomLevel(Math.min(zoomLevel + 0.1, 1.2))}
            className="p-1 text-[#123321] hover:bg-[#E8EFE9] rounded cursor-pointer"
            title="Zoom In"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setZoomLevel(Math.max(zoomLevel - 0.1, 0.8))}
            className="p-1 text-[#123321] hover:bg-[#E8EFE9] rounded cursor-pointer"
            title="Zoom Out"
          >
            <Minimize2 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setZoomLevel(1)}
            className="p-1 text-[#123321] hover:bg-[#E8EFE9] rounded cursor-pointer"
            title="Reset Zoom"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>

      </div>

      {/* Node Detail Telemetry Modal */}
      <AnimatePresence>
        {selectedNode && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-[#F7F4EC] border border-[#123321]/20 rounded-2xl w-full max-w-md p-5 space-y-4 shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-[#123321]/10 pb-3">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded bg-[#123321] text-[#10B981] flex items-center justify-center">
                    <selectedNode.icon className="w-4 h-4 text-[#10B981]" />
                  </div>
                  <h4 className="font-mono text-xs font-bold text-[#123321] uppercase">
                    {selectedNode.label}
                  </h4>
                </div>
                <button onClick={() => setSelectedNode(null)} className="text-[#123321]/60 hover:text-[#123321]">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-3 font-mono text-xs">
                <span className={`inline-block text-[10px] font-bold px-2.5 py-0.5 rounded-full ${selectedNode.statusColor}`}>
                  STATUS: {selectedNode.status}
                </span>

                <p className="text-xs text-[#123321]/80 leading-relaxed font-sans">
                  {selectedNode.details}
                </p>

                <div className="bg-white p-3 rounded-lg border border-[#123321]/10 text-[11px] space-y-1">
                  <div className="text-[#123321]/70">Execution Latency: <span className="text-[#123321] font-bold">142ms</span></div>
                  <div className="text-[#123321]/70">LangGraph Agent: <span className="text-[#10B981] font-bold">ACTIVE</span></div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}

function NodeCard({ 
  node, 
  isHovered, 
  onHover, 
  onLeave, 
  onClick,
  hasInPort,
  hasOutPort
}: {
  node: NodeData;
  isHovered: boolean;
  onHover: () => void;
  onLeave: () => void;
  onClick: () => void;
  hasInPort: boolean;
  hasOutPort: boolean;
}) {
  const Icon = node.icon;
  return (
    <motion.div
      onMouseEnter={onHover}
      onMouseLeave={onLeave}
      onClick={onClick}
      whileHover={{ scale: 1.02 }}
      className={`p-3.5 rounded-xl border text-left cursor-pointer transition-all relative ${
        isHovered
          ? 'bg-white border-[#10B981] shadow-[0_0_20px_rgba(16,185,129,0.25)]'
          : 'bg-white/95 border-[#123321]/12 hover:border-[#123321]/30 shadow-2xs'
      }`}
    >
      {/* Target Input Port (Left Edge Dot) */}
      {hasInPort && (
        <span 
          data-port-id={`${node.id}-in`}
          className="absolute -left-1.5 top-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-[#123321] border-2 border-white shadow-2xs z-20"
          title="Input Stream Port"
        />
      )}

      <div className="flex items-center justify-between gap-2 mb-1.5">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded bg-[#123321] text-[#10B981] flex items-center justify-center shrink-0">
            <Icon className="w-3.5 h-3.5 text-[#10B981]" />
          </div>
          <span className="font-mono text-[11px] font-bold text-[#123321] truncate max-w-[150px]">
            {node.label}
          </span>
        </div>
      </div>

      <div className="text-[10px] font-mono text-[#123321]/60 truncate mb-2">
        {node.subLabel}
      </div>

      <div className="flex items-center justify-between border-t border-[#123321]/08 pt-2">
        <span className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded-full ${node.statusColor}`}>
          {node.status}
        </span>
        <span className="text-[10px] font-mono text-[#10B981] font-bold">&rarr;</span>
      </div>

      {/* Source Output Port (Right Edge Dot) */}
      {hasOutPort && (
        <span 
          data-port-id={`${node.id}-out`}
          className="absolute -right-1.5 top-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-[#10B981] border-2 border-white shadow-2xs z-20"
          title="Output Stream Port"
        />
      )}
    </motion.div>
  );
}

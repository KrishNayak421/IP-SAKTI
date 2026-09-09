'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  Cpu, 
  LayoutGrid, 
  Bot,
  GitFork, 
  BookOpen, 
  ShieldAlert, 
  SlidersHorizontal,
  LogOut
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

export function PersistentIconRail() {
  const pathname = usePathname();
  const { user, logout } = useAuth();

  const navItems = [
    { href: '/', icon: LayoutGrid, label: 'Workspaces & Dashboard' },
    { href: '/chatbot', icon: Bot, label: 'Statutory RAG Chatbot & Ingestion Console' },
    { href: '/products/15', icon: GitFork, label: 'Multi-Agent RAG Topology & Execution DAG', activePattern: '/products/15' },
    { href: '/products/new', icon: BookOpen, label: 'TKDL Samhita Corpus & Authoritative Texts' },
    { href: '/products/15/risk-scan', icon: ShieldAlert, label: 'Section 3(p) Patent Guardrails & ABS Compliance' },
    { href: '/products/15/roadmap', icon: SlidersHorizontal, label: 'Agent Parameter & Model Hyperparameter Tuning' },
  ];

  return (
    <aside className="fixed left-0 top-0 bottom-0 w-16 bg-[#F7F4EC]/90 backdrop-blur-md border-r border-[#123321]/15 z-50 flex flex-col items-center justify-between py-4 shadow-sm">
      
      {/* Top Brand Glyph */}
      <div className="flex flex-col items-center space-y-6">
        <Link 
          href="/" 
          className="w-10 h-10 rounded-xl bg-[#123321] text-[#10B981] flex items-center justify-center border border-[#10B981]/20 shadow-sm hover:scale-105 transition-transform"
          title="IP-SAKTI Sahayak System"
        >
          <Cpu className="w-5 h-5 stroke-[1.5]" />
        </Link>

        {/* Navigation Node Stack */}
        <nav className="flex flex-col items-center gap-3">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = item.activePattern 
              ? pathname.startsWith(item.activePattern)
              : pathname === item.href;

            return (
              <div key={item.label} className="relative group">
                {isActive && (
                  <span className="absolute -left-3 top-1/2 -translate-y-1/2 w-[3px] h-6 bg-[#123321] rounded-r-full shadow-2xs z-10" />
                )}
                <Link
                  href={item.href}
                  className={`w-10 h-10 rounded-xl p-2.5 flex items-center justify-center transition-all ${
                    isActive
                      ? 'bg-[#E8EFE9] text-[#123321] shadow-2xs'
                      : 'text-[#123321]/60 hover:text-[#123321] hover:bg-[#E8EFE9]/60'
                  }`}
                  title={item.label}
                >
                  <Icon className="w-4 h-4 stroke-[1.5]" />
                </Link>
              </div>
            );
          })}
        </nav>
      </div>

      {/* Bottom User Node */}
      <div className="flex flex-col items-center space-y-3">
        <div className="relative group">
          <div className="w-10 h-10 rounded-full bg-[#123321] text-white flex items-center justify-center font-mono text-xs font-semibold border border-[#123321]/20 shadow-2xs">
            {user?.name?.[0] || 'N'}
          </div>
          <span className="absolute right-0 bottom-0 w-2.5 h-2.5 rounded-full bg-[#10B981] border-2 border-white" />
        </div>

        <button
          onClick={() => logout()}
          className="w-8 h-8 rounded-lg text-[#C2410C] hover:bg-[#FEF2F2] flex items-center justify-center transition cursor-pointer"
          title="Sign Out"
        >
          <LogOut className="w-3.5 h-3.5 stroke-[1.5]" />
        </button>
      </div>

    </aside>
  );
}

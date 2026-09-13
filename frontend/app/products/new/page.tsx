'use client';

import { ProtectedRoute } from '@/components/ProtectedRoute';
import Link from 'next/link';
import { ArrowLeft, Sparkles } from 'lucide-react';
import ProductWizard from '@/components/ProductWizard/ProductWizard';

export default function NewProductPage() {
  return (
    <ProtectedRoute>
      <div className="min-h-screen cyber-canvas-bg flex flex-col py-8 text-[#14281D] overflow-x-hidden">
        <div className="max-w-4xl mx-auto w-full px-4 sm:px-6 lg:px-8">
          
          {/* Top Bar Navigation */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
            <Link
              href="/"
              className="inline-flex items-center text-xs font-semibold text-[#163C27] hover:text-[#10B981] transition px-4 py-2 bg-white/60 backdrop-blur-md rounded-full border border-[#163C27]/10 shadow-sm"
            >
              <ArrowLeft className="w-4 h-4 mr-1.5" /> Back to Dashboard
            </Link>
          </div>

          {/* Hero Header */}
          <div className="botanical-gradient-hero rounded-3xl p-6 sm:p-10 text-white mb-8 shadow-lg relative overflow-hidden border border-[#10B981]/20">
            <div className="absolute top-0 right-0 w-64 h-64 bg-[#10B981]/10 rounded-full blur-3xl -mr-20 -mt-20"></div>
            <div className="relative z-10 space-y-3">
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 backdrop-blur-md text-xs font-semibold text-[#E8EFE9] border border-white/10 shadow-sm">
                <Sparkles className="w-3.5 h-3.5 text-[#10B981]" />
                <span className="tracking-wide">AI-Assisted Regulatory Onboarding</span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight font-serif-heading leading-tight">
                New Product Audit
              </h1>
              <p className="text-sm text-[#E8EFE9]/90 max-w-2xl leading-relaxed font-medium">
                Let's structure your formulation, claims, and manufacturing intent to calculate your compliance readiness.
              </p>
            </div>
          </div>

          {/* Wizard Form */}
          <ProductWizard />

        </div>
      </div>
    </ProtectedRoute>
  );
}

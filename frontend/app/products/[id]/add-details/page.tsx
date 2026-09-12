'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Sparkles,
  ClipboardList,
  AlertCircle
} from 'lucide-react';
import Link from 'next/link';
import { productApi } from '@/lib/api';

export default function AddDetailsPage() {
  const router = useRouter();
  const params = useParams();
  const productId = Number(params.id) || 1;

  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    manufacturer_name: '',
    manufacturing_date: '',
    shelf_life: '',
    batch_size: '',
    storage_conditions: '',
    target_demographics: '',
    adverse_effects: '',
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      await productApi.update(productId, formData);
      router.push(`/products/${productId}`);
    } catch (error: any) {
      console.error(error);
      alert(error.message || 'Failed to update product details');
    } finally {
      setLoading(false);
    }
  };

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
                <span className="tracking-wide">Additional Specification Input</span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight font-serif-heading leading-tight">
                Add More Product Details
              </h1>
              <p className="text-sm text-[#E8EFE9]/90 max-w-2xl leading-relaxed font-medium">
                Provide further comprehensive details regarding your product to enrich the formulation profile.
              </p>
            </div>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-6 pb-12">

            {/* Section 1: Manufacturing Details */}
            <div className="glass-panel-elevated rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
              <div className="flex items-center space-x-4 border-b border-[#163C27]/10 pb-4">
                <div className="w-10 h-10 rounded-2xl bg-[#E8EFE9] text-[#163C27] flex items-center justify-center shadow-inner">
                  <ClipboardList className="w-5 h-5 text-[#10B981]" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-[#163C27] font-serif-heading tracking-tight">
                    1. Manufacturing & Batch Information
                  </h2>
                  <p className="text-xs text-[#637365] font-medium mt-0.5">Details regarding production operations.</p>
                </div>
              </div>

              <div className="space-y-5">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-widest text-[#14281D] mb-2">
                    Manufacturer Name
                  </label>
                  <input
                    type="text"
                    name="manufacturer_name"
                    value={formData.manufacturer_name}
                    onChange={handleChange}
                    className="w-full px-5 py-3 text-[#14281D] bg-white/80 border border-[#163C27]/15 rounded-2xl focus:bg-white focus:ring-2 focus:ring-[#10B981]/25 focus:border-[#10B981]/50 outline-none transition text-sm font-semibold placeholder-[#637365]/50 shadow-sm"
                    placeholder="e.g. Herbals & Co."
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-widest text-[#14281D] mb-2">
                      Batch Size
                    </label>
                    <input
                      type="text"
                      name="batch_size"
                      value={formData.batch_size}
                      onChange={handleChange}
                      className="w-full px-5 py-3 text-[#14281D] bg-white/80 border border-[#163C27]/15 rounded-2xl focus:bg-white focus:ring-2 focus:ring-[#10B981]/25 focus:border-[#10B981]/50 outline-none transition text-sm placeholder-[#637365]/50 shadow-sm"
                      placeholder="e.g. 1000 kg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-widest text-[#14281D] mb-2">
                      Shelf Life
                    </label>
                    <input
                      type="text"
                      name="shelf_life"
                      value={formData.shelf_life}
                      onChange={handleChange}
                      className="w-full px-5 py-3 text-[#14281D] bg-white/80 border border-[#163C27]/15 rounded-2xl focus:bg-white focus:ring-2 focus:ring-[#10B981]/25 focus:border-[#10B981]/50 outline-none transition text-sm placeholder-[#637365]/50 shadow-sm"
                      placeholder="e.g. 24 Months"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-widest text-[#14281D] mb-2">
                    Storage Conditions
                  </label>
                  <input
                    type="text"
                    name="storage_conditions"
                    value={formData.storage_conditions}
                    onChange={handleChange}
                    className="w-full px-5 py-3 text-[#14281D] bg-white/80 border border-[#163C27]/15 rounded-2xl focus:bg-white focus:ring-2 focus:ring-[#10B981]/25 focus:border-[#10B981]/50 outline-none transition text-sm placeholder-[#637365]/50 shadow-sm"
                    placeholder="e.g. Store in a cool, dry place away from direct sunlight"
                  />
                </div>
              </div>
            </div>

            {/* Section 2: Clinical Details */}
            <div className="glass-panel-elevated rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
              <div className="flex items-center space-x-4 border-b border-[#163C27]/10 pb-4">
                <div className="w-10 h-10 rounded-2xl bg-[#E8EFE9] text-[#163C27] flex items-center justify-center shadow-inner">
                  <AlertCircle className="w-5 h-5 text-[#10B981]" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-[#163C27] font-serif-heading tracking-tight">
                    2. Clinical & Demographic Safety
                  </h2>
                  <p className="text-xs text-[#637365] font-medium mt-0.5">Define target audience and monitorings.</p>
                </div>
              </div>

              <div className="space-y-5">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-widest text-[#14281D] mb-2">
                    Target Demographics
                  </label>
                  <input
                    type="text"
                    name="target_demographics"
                    value={formData.target_demographics}
                    onChange={handleChange}
                    className="w-full px-5 py-3 text-[#14281D] bg-white/80 border border-[#163C27]/15 rounded-2xl focus:bg-white focus:ring-2 focus:ring-[#10B981]/25 focus:border-[#10B981]/50 outline-none transition text-sm placeholder-[#637365]/50 shadow-sm"
                    placeholder="e.g. Adults aged 18-60 years"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-widest text-[#14281D] mb-2">
                    Reported or Known Adverse Effects (if any)
                  </label>
                  <textarea
                    name="adverse_effects"
                    rows={4}
                    value={formData.adverse_effects}
                    onChange={handleChange}
                    className="w-full p-5 text-[#14281D] bg-white/80 border border-[#163C27]/15 rounded-2xl focus:bg-white focus:ring-2 focus:ring-[#10B981]/25 focus:border-[#10B981]/50 outline-none transition text-sm placeholder-[#637365]/50 leading-relaxed shadow-sm"
                    placeholder="Provide notes on possible allergic reactions, interactions..."
                  />
                </div>
              </div>
            </div>

            {/* Submit Action CTA */}
            <div className="pt-4">
              <motion.button
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.98 }}
                type="submit"
                disabled={loading}
                className="w-full py-5 px-6 bg-[#163C27] hover:bg-[#1B4D31] text-white rounded-2xl text-[15px] font-bold transition-all shadow-xl hover:shadow-2xl flex items-center justify-center space-x-2.5 cursor-pointer disabled:opacity-50 disabled:hover:scale-100 disabled:hover:bg-[#163C27]"
              >
                <Sparkles className="w-5 h-5 text-[#10B981]" />
                <span>{loading ? 'Saving Details...' : 'Save Details & Open Workspace'}</span>
              </motion.button>
            </div>

          </form>
        </div>
      </div>
    </ProtectedRoute>
  );
}

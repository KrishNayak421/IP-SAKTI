'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { productApi } from '@/lib/api';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { motion } from 'framer-motion';
import { 
  ArrowLeft, 
  Sparkles, 
  Leaf, 
  Pill, 
  BookOpen, 
  FlaskConical
} from 'lucide-react';
import Link from 'next/link';

interface ProductFormData {
  name: string;
  description: string;
  dosage_form: string;
  intended_use: string;
  is_classical: boolean;
  classical_source: string;
}

const DOSAGE_FORMS = [
  'Capsule',
  'Tablet / Gutika',
  'Churna (Powder)',
  'Asava / Arishta (Fermented)',
  'Taila / Ghrita (Medicated Oil)',
  'Avaleha (Herbal Paste)',
  'Kwath (Decoction)',
  'Syrup'
];

const CLASSICAL_TEXTS = [
  'Charaka Samhita',
  'Sushruta Samhita',
  'Ashtanga Hridaya',
  'Ayurvedic Formulary of India (AFI)',
  'Bhavaprakasha Samhita',
  'Sarangadhara Samhita',
  'Ayurvedic Pharmacopoeia of India (API)'
];

export default function NewProductPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState<ProductFormData>({
    name: '',
    description: '',
    dosage_form: 'Capsule',
    intended_use: '',
    is_classical: false,
    classical_source: '',
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    const val = type === 'checkbox' ? (e.target as HTMLInputElement).checked : value;
    setFormData((prev) => ({ ...prev, [name]: val }));
  };

  const handleSelectDosage = (form: string) => {
    setFormData((prev) => ({ ...prev, dosage_form: form }));
  };

  const handleSelectClassicalText = (text: string) => {
    setFormData((prev) => ({ 
      ...prev, 
      is_classical: true, 
      classical_source: prev.classical_source ? `${text} (${prev.classical_source})` : text 
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.description.trim()) {
      alert('Please fill in both the Product Name and Formulation Description.');
      return;
    }

    setLoading(true);
    try {
      const product = await productApi.create(formData);
      
      // Fire and forget analysis
      productApi.analyze(product.id).catch(err => {
        console.error("Failed to automatically start analysis for product:", err);
      });

      router.push(`/products/${product.id}`);
    } catch (error: any) {
      console.error(error);
      alert(error.message || 'Failed to create product');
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
                <span className="tracking-wide">Rule 158B & TKDL Audit Engine</span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight font-serif-heading leading-tight">
                Register Formulation for IP & Regulatory Analysis
              </h1>
              <p className="text-sm text-[#E8EFE9]/90 max-w-2xl leading-relaxed font-medium">
                Provide product specifications to cross-reference First Schedule classical texts, Rule 158B licensing requirements, and Section 3(p) TKDL exclusions.
              </p>
            </div>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-6 pb-12">
            
            {/* Section 1: Product Identification */}
            <div className="glass-panel-elevated rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
              <div className="flex items-center space-x-4 border-b border-[#163C27]/10 pb-4">
                <div className="w-10 h-10 rounded-2xl bg-[#E8EFE9] text-[#163C27] flex items-center justify-center shadow-inner">
                  <Leaf className="w-5 h-5 text-[#10B981]" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-[#163C27] font-serif-heading tracking-tight">
                    1. Product Identification
                  </h2>
                  <p className="text-xs text-[#637365] font-medium mt-0.5">Commercial title and therapeutic focus of the formulation.</p>
                </div>
              </div>

              <div className="space-y-5">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-widest text-[#14281D] mb-2">
                    Product / Formulation Name <span className="text-[#E05D44]">*</span>
                  </label>
                  <input
                    type="text"
                    name="name"
                    required
                    value={formData.name}
                    onChange={handleChange}
                    className="w-full px-5 py-3.5 text-[#14281D] bg-white/80 border border-[#163C27]/15 rounded-2xl focus:bg-white focus:ring-2 focus:ring-[#10B981]/25 focus:border-[#10B981]/50 outline-none transition text-sm font-semibold placeholder-[#637365]/50 shadow-sm"
                    placeholder="e.g. AshwaCalm Vitality Capsules"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-widest text-[#14281D] mb-2">
                    Intended Therapeutic Indication / Primary Use
                  </label>
                  <input
                    type="text"
                    name="intended_use"
                    value={formData.intended_use}
                    onChange={handleChange}
                    className="w-full px-5 py-3 text-[#14281D] bg-white/80 border border-[#163C27]/15 rounded-2xl focus:bg-white focus:ring-2 focus:ring-[#10B981]/25 focus:border-[#10B981]/50 outline-none transition text-sm placeholder-[#637365]/50 shadow-sm"
                    placeholder="e.g. Adaptogenic vitality, stress regulation, joint mobility, cognitive support"
                  />
                </div>
              </div>
            </div>

            {/* Section 2: Dosage Form Pills */}
            <div className="glass-panel-elevated rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
              <div className="flex items-center space-x-4 border-b border-[#163C27]/10 pb-4">
                <div className="w-10 h-10 rounded-2xl bg-[#E8EFE9] text-[#163C27] flex items-center justify-center shadow-inner">
                  <Pill className="w-5 h-5 text-[#10B981]" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-[#163C27] font-serif-heading tracking-tight">
                    2. Dosage Form & Delivery System
                  </h2>
                  <p className="text-xs text-[#637365] font-medium mt-0.5">Select dosage pill form for physical classification.</p>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-widest text-[#14281D] mb-3">
                  Select Dosage Form Pill
                </label>
                <div className="flex flex-wrap gap-2.5">
                  {DOSAGE_FORMS.map((form) => {
                    const isSelected = formData.dosage_form === form;
                    return (
                      <motion.button
                        key={form}
                        type="button"
                        whileTap={{ scale: 0.96 }}
                        onClick={() => handleSelectDosage(form)}
                        className={`px-4 py-2.5 rounded-full border text-[13px] font-bold transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-[#163C27] text-white border-[#163C27] shadow-md shadow-[#163C27]/20 scale-[1.02]'
                            : 'bg-white/90 text-[#27382C] border-[#163C27]/15 hover:bg-[#E8EFE9] hover:border-[#163C27]/30 shadow-sm hover:shadow-md'
                        }`}
                      >
                        {form}
                      </motion.button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Section 3: Formulation Description & Ingredients */}
            <div className="glass-panel-elevated rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
              <div className="flex items-center space-x-4 border-b border-[#163C27]/10 pb-4">
                <div className="w-10 h-10 rounded-2xl bg-[#E8EFE9] text-[#163C27] flex items-center justify-center shadow-inner">
                  <FlaskConical className="w-5 h-5 text-[#10B981]" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-[#163C27] font-serif-heading tracking-tight">
                    3. Composition & Formulation Description
                  </h2>
                  <p className="text-xs text-[#637365] font-medium mt-0.5">Full ingredient list, botanical Latin names, and processing method.</p>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-widest text-[#14281D] mb-2">
                  Formulation Details & Ratios <span className="text-[#E05D44]">*</span>
                </label>
                <textarea
                  name="description"
                  required
                  rows={6}
                  value={formData.description}
                  onChange={handleChange}
                  className="w-full p-5 text-[#14281D] bg-white/80 border border-[#163C27]/15 rounded-2xl focus:bg-white focus:ring-2 focus:ring-[#10B981]/25 focus:border-[#10B981]/50 outline-none transition text-sm placeholder-[#637365]/50 leading-relaxed shadow-sm"
                  placeholder="Detailed breakdown of active botanicals, ratios, classical text references, or novel extract methods..."
                />
              </div>
            </div>

            {/* Section 4: Classical Citation */}
            <div className="glass-panel-elevated rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
              <div className="flex items-center justify-between border-b border-[#163C27]/10 pb-4">
                <div className="flex items-center space-x-4">
                  <div className="w-10 h-10 rounded-2xl bg-[#E8EFE9] text-[#163C27] flex items-center justify-center shadow-inner">
                    <BookOpen className="w-5 h-5 text-[#10B981]" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-[#163C27] font-serif-heading tracking-tight">
                      4. Classical Text Source Audit
                    </h2>
                    <p className="text-xs text-[#637365] font-medium mt-0.5">Indicate if derived from First Schedule Authoritative Texts.</p>
                  </div>
                </div>

                <label className="flex items-center space-x-2.5 cursor-pointer bg-white px-4 py-2 rounded-full border border-[#163C27]/15 shadow-sm hover:shadow-md hover:border-[#10B981]/40 transition-all">
                  <input
                    type="checkbox"
                    name="is_classical"
                    checked={formData.is_classical}
                    onChange={handleChange}
                    className="w-4 h-4 accent-[#163C27] rounded focus:ring-[#10B981]"
                  />
                  <span className="text-xs font-bold text-[#163C27] tracking-wide">Classical AFI Formulation</span>
                </label>
              </div>

              {formData.is_classical && (
                <motion.div 
                  initial={{ opacity: 0, y: -10 }} 
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-6 pt-2"
                >
                  <div>
                    <span className="text-xs font-bold uppercase tracking-widest text-[#637365] block mb-3">
                      Quick Select Authoritative Texts (First Schedule)
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {CLASSICAL_TEXTS.map((text) => (
                        <button
                          key={text}
                          type="button"
                          onClick={() => handleSelectClassicalText(text)}
                          className="px-3.5 py-1.5 rounded-full border border-[#163C27]/15 bg-white/70 hover:bg-[#163C27] hover:text-white text-[11px] font-bold text-[#163C27] transition-all cursor-pointer shadow-sm hover:shadow-md hover:-translate-y-0.5"
                        >
                          + {text}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-widest text-[#14281D] mb-2">
                      Classical Source Citation Details
                    </label>
                    <input
                      type="text"
                      name="classical_source"
                      value={formData.classical_source}
                      onChange={handleChange}
                      className="w-full px-5 py-3 text-[#14281D] bg-white/80 border border-[#163C27]/15 rounded-2xl focus:bg-white focus:ring-2 focus:ring-[#10B981]/25 focus:border-[#10B981]/50 outline-none transition text-sm placeholder-[#637365]/50 shadow-sm"
                      placeholder="e.g. Ayurvedic Formulary of India (AFI) Part I, 5:4"
                    />
                  </div>
                </motion.div>
              )}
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
                <span>{loading ? 'Processing Formulation Audit...' : 'Execute Classification & Regulatory Audit'}</span>
              </motion.button>
            </div>

          </form>
        </div>
      </div>
    </ProtectedRoute>
  );
}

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
  ShieldCheck, 
  Zap, 
  Check, 
  Scale, 
  FileText,
  FlaskConical,
  Info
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

const SAMPLE_PRESETS: { name: string; tag: string; data: ProductFormData }[] = [
  {
    name: 'AshwaCalm Vitality',
    tag: 'Proprietary Herbal',
    data: {
      name: 'AshwaCalm Vitality Capsules',
      description: 'Standardized hydro-ethanolic extract of Withania somnifera (Ashwagandha 500mg, 5% withanolides) combined with Piper longum (Pippali 25mg) for enhanced bioavailability. Formulated for chronic stress mitigation, cortisol balancing, and neuroprotection.',
      dosage_form: 'Capsule',
      intended_use: 'Stress management, adaptogenic vitality, cognitive enhancement',
      is_classical: false,
      classical_source: ''
    }
  },
  {
    name: 'Triphala Guggulu',
    tag: 'Classical AFI',
    data: {
      name: 'Triphala Guggulu Vati',
      description: 'Traditional polyherbal formulation containing Haritaki (Terminalia chebula), Bibhitaki (Terminalia bellirica), Amalaki (Phyllanthus emblica), Pippali (Piper longum), and purified Shuddha Guggulu (Commiphora mukul) processed in equal classical proportions.',
      dosage_form: 'Tablet / Gutika',
      intended_use: 'Digestive detox, metabolic regulation, anti-inflammatory support',
      is_classical: true,
      classical_source: 'Ayurvedic Formulary of India (AFI), Part I, 5:4'
    }
  },
  {
    name: 'CurcuShield Nano',
    tag: 'Novel Extract',
    data: {
      name: 'CurcuShield Nano-Liposomal Drops',
      description: 'Purified curcuminoid complex formulated with sunflower lecithin phospholipids into sub-100nm liposomes to bypass gut degradation. Enhanced target delivery for joint mobility and antioxidant support.',
      dosage_form: 'Syrup',
      intended_use: 'Joint pain alleviation, systemic anti-inflammatory, cellular antioxidant',
      is_classical: false,
      classical_source: ''
    }
  }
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

  const loadPreset = (presetData: ProductFormData) => {
    setFormData(presetData);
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
      <div className="min-h-screen bg-[#F7F4EC] flex flex-col py-8 text-[#14281D]">
        <div className="max-w-6xl mx-auto w-full px-4 sm:px-6 lg:px-8">
          
          {/* Top Bar Navigation & Presets */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
            <Link
              href="/"
              className="inline-flex items-center text-xs font-semibold text-[#163C27] hover:text-[#10B981] transition"
            >
              <ArrowLeft className="w-4 h-4 mr-1.5" /> Back to Dashboard
            </Link>

            {/* Quick Sample Presets */}
            <div className="flex items-center space-x-2 bg-white/85 backdrop-blur-md border border-[#163C27]/10 px-3.5 py-2 rounded-full shadow-xs">
              <span className="text-xs font-bold text-[#637365] flex items-center gap-1 shrink-0">
                <Zap className="w-3.5 h-3.5 text-[#10B981]" /> Presets:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {SAMPLE_PRESETS.map((preset, idx) => (
                  <motion.button
                    key={idx}
                    type="button"
                    whileHover={{ y: -1 }}
                    whileTap={{ scale: 0.96 }}
                    onClick={() => loadPreset(preset.data)}
                    className="px-3 py-1 rounded-full border border-[#163C27]/12 bg-[#E8EFE9]/60 hover:bg-[#163C27] hover:text-white hover:border-[#163C27] text-xs font-semibold text-[#163C27] transition cursor-pointer"
                  >
                    {preset.name}
                  </motion.button>
                ))}
              </div>
            </div>
          </div>

          {/* Hero Header */}
          <div className="botanical-gradient-hero rounded-3xl p-6 sm:p-8 text-white mb-8 shadow-md relative overflow-hidden">
            <div className="relative z-10 space-y-2">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/12 backdrop-blur-md text-xs font-semibold text-[#E8EFE9] border border-white/15">
                <Sparkles className="w-3.5 h-3.5 text-[#10B981]" />
                <span>Rule 158B & TKDL Audit Engine</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight font-serif-heading">
                Register Formulation for IP & Regulatory Analysis
              </h1>
              <p className="text-xs sm:text-sm text-[#E8EFE9]/85 max-w-2xl leading-relaxed">
                Provide product specifications to cross-reference First Schedule classical texts, Rule 158B licensing requirements, and Section 3(p) TKDL exclusions.
              </p>
            </div>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit}>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              
              {/* Left Column: Form Fields */}
              <div className="lg:col-span-8 space-y-6">

                {/* Section 1: Product Identification */}
                <div className="glass-panel rounded-3xl p-6 sm:p-7 shadow-xs space-y-5">
                  <div className="flex items-center space-x-3 border-b border-[#163C27]/08 pb-3.5">
                    <div className="w-8 h-8 rounded-xl bg-[#E8EFE9] text-[#163C27] flex items-center justify-center">
                      <Leaf className="w-4 h-4 text-[#10B981]" />
                    </div>
                    <div>
                      <h2 className="text-base font-bold text-[#163C27] font-serif-heading">
                        1. Product Identification
                      </h2>
                      <p className="text-xs text-[#637365]">Commercial title and therapeutic focus of the formulation.</p>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-[#14281D] mb-1.5">
                        Product / Formulation Name <span className="text-[#E05D44]">*</span>
                      </label>
                      <input
                        type="text"
                        name="name"
                        required
                        value={formData.name}
                        onChange={handleChange}
                        className="w-full px-4 py-3 text-[#14281D] bg-white/90 border border-[#163C27]/12 rounded-2xl focus:bg-white focus:ring-2 focus:ring-[#10B981]/20 focus:border-[#163C27] outline-none transition text-xs sm:text-sm font-semibold placeholder-[#637365]"
                        placeholder="e.g. AshwaCalm Vitality Capsules"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-[#14281D] mb-1.5">
                        Intended Therapeutic Indication / Primary Use
                      </label>
                      <input
                        type="text"
                        name="intended_use"
                        value={formData.intended_use}
                        onChange={handleChange}
                        className="w-full px-4 py-2.5 text-[#14281D] bg-white/90 border border-[#163C27]/12 rounded-2xl focus:bg-white focus:ring-2 focus:ring-[#10B981]/20 focus:border-[#163C27] outline-none transition text-xs sm:text-sm placeholder-[#637365]"
                        placeholder="e.g. Adaptogenic vitality, stress regulation, joint mobility, cognitive support"
                      />
                    </div>
                  </div>
                </div>

                {/* Section 2: Dosage Form Pills */}
                <div className="glass-panel rounded-3xl p-6 sm:p-7 shadow-xs space-y-5">
                  <div className="flex items-center space-x-3 border-b border-[#163C27]/08 pb-3.5">
                    <div className="w-8 h-8 rounded-xl bg-[#E8EFE9] text-[#163C27] flex items-center justify-center">
                      <Pill className="w-4 h-4 text-[#10B981]" />
                    </div>
                    <div>
                      <h2 className="text-base font-bold text-[#163C27] font-serif-heading">
                        2. Dosage Form & Delivery System
                      </h2>
                      <p className="text-xs text-[#637365]">Select dosage pill form for physical classification.</p>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#14281D] mb-2.5">
                      Select Dosage Form Pill
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {DOSAGE_FORMS.map((form) => {
                        const isSelected = formData.dosage_form === form;
                        return (
                          <motion.button
                            key={form}
                            type="button"
                            whileTap={{ scale: 0.95 }}
                            onClick={() => handleSelectDosage(form)}
                            className={`px-4 py-2 rounded-full border text-xs font-semibold transition-all cursor-pointer ${
                              isSelected
                                ? 'bg-[#163C27] text-white border-[#163C27] shadow-sm'
                                : 'bg-white/80 text-[#27382C] border-[#163C27]/12 hover:bg-[#E8EFE9] hover:border-[#163C27]/20'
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
                <div className="glass-panel rounded-3xl p-6 sm:p-7 shadow-xs space-y-5">
                  <div className="flex items-center space-x-3 border-b border-[#163C27]/08 pb-3.5">
                    <div className="w-8 h-8 rounded-xl bg-[#E8EFE9] text-[#163C27] flex items-center justify-center">
                      <FlaskConical className="w-4 h-4 text-[#10B981]" />
                    </div>
                    <div>
                      <h2 className="text-base font-bold text-[#163C27] font-serif-heading">
                        3. Composition & Formulation Description
                      </h2>
                      <p className="text-xs text-[#637365]">Full ingredient list, botanical Latin names, and processing method.</p>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#14281D] mb-1.5">
                      Formulation Details & Ratios <span className="text-[#E05D44]">*</span>
                    </label>
                    <textarea
                      name="description"
                      required
                      rows={5}
                      value={formData.description}
                      onChange={handleChange}
                      className="w-full p-4 text-[#14281D] bg-white/90 border border-[#163C27]/12 rounded-2xl focus:bg-white focus:ring-2 focus:ring-[#10B981]/20 focus:border-[#163C27] outline-none transition text-xs sm:text-sm placeholder-[#637365] leading-relaxed"
                      placeholder="Detailed breakdown of active botanicals, ratios, classical text references, or novel extract methods..."
                    />
                  </div>
                </div>

                {/* Section 4: Classical Citation */}
                <div className="glass-panel rounded-3xl p-6 sm:p-7 shadow-xs space-y-5">
                  <div className="flex items-center justify-between border-b border-[#163C27]/08 pb-3.5">
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 rounded-xl bg-[#E8EFE9] text-[#163C27] flex items-center justify-center">
                        <BookOpen className="w-4 h-4 text-[#10B981]" />
                      </div>
                      <div>
                        <h2 className="text-base font-bold text-[#163C27] font-serif-heading">
                          4. Classical Text Source Audit
                        </h2>
                        <p className="text-xs text-[#637365]">Indicate if derived from First Schedule Authoritative Ayurvedic Texts.</p>
                      </div>
                    </div>

                    <label className="flex items-center space-x-2 cursor-pointer bg-white/90 px-3.5 py-1.5 rounded-full border border-[#163C27]/12">
                      <input
                        type="checkbox"
                        name="is_classical"
                        checked={formData.is_classical}
                        onChange={handleChange}
                        className="w-4 h-4 accent-[#163C27] rounded"
                      />
                      <span className="text-xs font-bold text-[#163C27]">Classical AFI Formulation</span>
                    </label>
                  </div>

                  {formData.is_classical && (
                    <div className="space-y-4 pt-1">
                      <div>
                        <span className="text-xs font-bold uppercase tracking-wider text-[#637365] block mb-2">
                          Quick Select Authoritative Texts (First Schedule)
                        </span>
                        <div className="flex flex-wrap gap-2">
                          {CLASSICAL_TEXTS.map((text) => (
                            <button
                              key={text}
                              type="button"
                              onClick={() => handleSelectClassicalText(text)}
                              className="px-3 py-1 rounded-full border border-[#163C27]/12 bg-[#E8EFE9]/60 hover:bg-[#163C27] hover:text-white text-xs font-semibold text-[#163C27] transition cursor-pointer"
                            >
                              + {text}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-[#14281D] mb-1.5">
                          Classical Source Citation Details
                        </label>
                        <input
                          type="text"
                          name="classical_source"
                          value={formData.classical_source}
                          onChange={handleChange}
                          className="w-full px-4 py-2.5 text-[#14281D] bg-white/90 border border-[#163C27]/12 rounded-2xl focus:bg-white focus:ring-2 focus:ring-[#10B981]/20 focus:border-[#163C27] outline-none transition text-xs sm:text-sm placeholder-[#637365]"
                          placeholder="e.g. Ayurvedic Formulary of India (AFI) Part I, 5:4"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Submit Action CTA */}
                <div className="pt-2">
                  <motion.button
                    whileHover={{ scale: 1.01 }}
                    whileTap={{ scale: 0.98 }}
                    type="submit"
                    disabled={loading}
                    className="w-full py-4 px-6 bg-[#163C27] hover:bg-[#10B981] text-white rounded-full text-sm font-bold transition shadow-md flex items-center justify-center space-x-2 cursor-pointer disabled:opacity-50"
                  >
                    <Sparkles className="w-5 h-5 text-[#10B981]" />
                    <span>{loading ? 'Processing Formulation Audit...' : 'Execute Classification & Regulatory Audit'}</span>
                  </motion.button>
                </div>

              </div>

              {/* Right Column: Architectural Guidance */}
              <div className="lg:col-span-4 space-y-6">
                <div className="glass-panel rounded-3xl p-6 shadow-xs space-y-4">
                  <div className="flex items-center space-x-2 text-[#163C27] font-bold text-sm font-serif-heading">
                    <ShieldCheck className="w-5 h-5 text-[#10B981]" />
                    <span>Regulatory Frameworks Screened</span>
                  </div>

                  <div className="space-y-3 text-xs text-[#526456]">
                    <div className="p-3 bg-white/80 rounded-2xl border border-[#163C27]/08 space-y-1">
                      <span className="font-bold text-[#163C27] block">Rule 158B (Drugs & Cosmetics Rules)</span>
                      <p className="leading-relaxed">Governs proof of safety, trial waivers, and licensing dossiers for Ayurvedic preparations.</p>
                    </div>

                    <div className="p-3 bg-white/80 rounded-2xl border border-[#163C27]/08 space-y-1">
                      <span className="font-bold text-[#163C27] block">Section 3(p) Indian Patents Act</span>
                      <p className="leading-relaxed">Bars patenting of traditional knowledge or non-synergistic combinations of known ingredients.</p>
                    </div>

                    <div className="p-3 bg-white/80 rounded-2xl border border-[#163C27]/08 space-y-1">
                      <span className="font-bold text-[#163C27] block">NBA Access & Benefit-Sharing</span>
                      <p className="leading-relaxed">Verifies compliance for commercial utilization of Indian biological resources.</p>
                    </div>
                  </div>
                </div>
              </div>

            </div>
          </form>

        </div>
      </div>
    </ProtectedRoute>
  );
}

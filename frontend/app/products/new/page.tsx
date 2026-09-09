'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { productApi } from '@/lib/api';
import { ProtectedRoute } from '@/components/ProtectedRoute';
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
      <div className="min-h-screen bg-[#f4eee1] flex flex-col py-8 text-[#18261b]">
        <div className="max-w-6xl mx-auto w-full px-4 sm:px-6 lg:px-8">
          
          {/* Top Bar Navigation & Presets */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
            <Link
              href="/"
              className="inline-flex items-center text-sm font-semibold text-[#1b5e3a] hover:text-[#12442d] transition"
            >
              <ArrowLeft className="w-4 h-4 mr-1.5" /> Back to Dashboard
            </Link>

            {/* Quick Sample Presets */}
            <div className="flex items-center space-x-2 bg-[#fcfaf6] border border-[#dacdb7] px-3.5 py-2 rounded-xl shadow-2xs">
              <span className="text-xs font-bold text-[#627364] flex items-center gap-1 shrink-0">
                <Zap className="w-3.5 h-3.5 text-[#c98a2c]" /> Quick Presets:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {SAMPLE_PRESETS.map((preset, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => loadPreset(preset.data)}
                    className="px-2.5 py-1 rounded-lg border border-[#dacdb7] bg-[#f6efe1] hover:bg-[#1b5e3a] hover:text-white hover:border-[#1b5e3a] text-xs font-semibold text-[#18261b] transition cursor-pointer"
                  >
                    {preset.name}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Page Banner Header */}
          <div className="rounded-2xl border border-[#dacdb7] bg-gradient-to-r from-[#12442d] via-[#1b5e3a] to-[#256c45] p-6 sm:p-8 text-white mb-8 shadow-sm">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 backdrop-blur-xs text-xs font-semibold text-[#f5ebd7] border border-white/20 mb-2">
              <Sparkles className="w-3.5 h-3.5 text-[#f6d89b]" />
              <span>Formulation Classification & TKDL Audit</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight font-serif-heading">
              Register Formulation for IP & Regulatory Analysis
            </h1>
            <p className="text-xs sm:text-sm text-[#d1e8dc] mt-1.5 max-w-2xl leading-relaxed">
              Complete the single-page formulation audit dossier below. Our multi-agentic RAG system will cross-reference First Schedule classical texts, Rule 158B licensing requirements, and Section 3(p) TKDL exclusions.
            </p>
          </div>

          {/* Main Unified Single-Page Form Grid */}
          <form onSubmit={handleSubmit}>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              
              {/* Left Column: Comprehensive Single Page Form Sections */}
              <div className="lg:col-span-8 space-y-6">

                {/* Section 1: Product Identification */}
                <div className="bg-[#fcfaf6] rounded-2xl border border-[#dacdb7] p-6 sm:p-7 shadow-xs space-y-5">
                  <div className="flex items-center space-x-2.5 border-b border-[#ebdcc8] pb-3.5">
                    <div className="w-8 h-8 rounded-lg bg-[#eaf3ed] text-[#1b5e3a] flex items-center justify-center">
                      <Leaf className="w-4 h-4" />
                    </div>
                    <div>
                      <h2 className="text-base font-bold text-[#12442d] font-serif-heading">
                        1. Product Identification
                      </h2>
                      <p className="text-xs text-[#637365]">Commercial title and therapeutic focus of the formulation.</p>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-[#1c291e] mb-1.5">
                        Product / Formulation Name <span className="text-[#a82929]">*</span>
                      </label>
                      <input
                        type="text"
                        name="name"
                        required
                        value={formData.name}
                        onChange={handleChange}
                        className="w-full px-4 py-3 text-[#1a291e] bg-[#f7f2e4] border border-[#dacdb7] rounded-xl focus:bg-white focus:ring-2 focus:ring-[#1b5e3a] focus:border-[#1b5e3a] outline-none transition text-sm font-semibold placeholder-[#92a194]"
                        placeholder="e.g. AshwaCalm Vitality Capsules"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-[#1c291e] mb-1.5">
                        Intended Therapeutic Indication / Primary Use
                      </label>
                      <input
                        type="text"
                        name="intended_use"
                        value={formData.intended_use}
                        onChange={handleChange}
                        className="w-full px-4 py-2.5 text-[#1a291e] bg-[#f7f2e4] border border-[#dacdb7] rounded-xl focus:bg-white focus:ring-2 focus:ring-[#1b5e3a] focus:border-[#1b5e3a] outline-none transition text-sm placeholder-[#92a194]"
                        placeholder="e.g. Adaptogenic vitality, stress regulation, joint mobility, cognitive support"
                      />
                    </div>
                  </div>
                </div>

                {/* Section 2: Dosage Form & Administration */}
                <div className="bg-[#fcfaf6] rounded-2xl border border-[#dacdb7] p-6 sm:p-7 shadow-xs space-y-5">
                  <div className="flex items-center space-x-2.5 border-b border-[#ebdcc8] pb-3.5">
                    <div className="w-8 h-8 rounded-lg bg-[#eaf3ed] text-[#1b5e3a] flex items-center justify-center">
                      <Pill className="w-4 h-4" />
                    </div>
                    <div>
                      <h2 className="text-base font-bold text-[#12442d] font-serif-heading">
                        2. Dosage Form & Delivery System
                      </h2>
                      <p className="text-xs text-[#637365]">Physical Ayurvedic formulation class and dosage presentation.</p>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#1c291e] mb-2.5">
                      Select Dosage Form
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {DOSAGE_FORMS.map((form) => (
                        <button
                          key={form}
                          type="button"
                          onClick={() => handleSelectDosage(form)}
                          className={`p-2.5 rounded-xl border text-xs font-bold transition text-center cursor-pointer ${
                            formData.dosage_form === form
                              ? 'bg-[#1b5e3a] text-white border-[#144e34] shadow-xs'
                              : 'bg-[#faf8f3] text-[#2c3d30] border-[#d8cdbc] hover:bg-[#f3ece0]'
                          }`}
                        >
                          {form}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#1c291e] mb-1.5">
                      Custom Dosage Form (if applicable)
                    </label>
                    <input
                      type="text"
                      name="dosage_form"
                      value={formData.dosage_form}
                      onChange={handleChange}
                      className="w-full px-4 py-2.5 text-[#1a291e] bg-[#faf8f3] border border-[#d5c9b7] rounded-xl focus:bg-white focus:ring-2 focus:ring-[#1b5e3a] focus:border-[#1b5e3a] outline-none transition text-sm placeholder-[#92a194]"
                      placeholder="e.g. Sublingual drops, Nano-emulsion"
                    />
                  </div>
                </div>

                {/* Section 3: Botanical Composition & Ingredients */}
                <div className="bg-[#ffffff] rounded-2xl border border-[#ded5c5] p-6 sm:p-7 shadow-xs space-y-5">
                  <div className="flex items-center justify-between border-b border-[#eee7da] pb-3.5">
                    <div className="flex items-center space-x-2.5">
                      <div className="w-8 h-8 rounded-lg bg-[#eaf3ed] text-[#1b5e3a] flex items-center justify-center">
                        <FlaskConical className="w-4 h-4" />
                      </div>
                      <div>
                        <h2 className="text-base font-bold text-[#12442d] font-serif-heading">
                          3. Botanical Composition & Product Details <span className="text-[#a82929]">*</span>
                        </h2>
                        <p className="text-xs text-[#637365]">Full list of active herbs, standardized extract fractions, and excipients.</p>
                      </div>
                    </div>
                  </div>

                  <div>
                    <textarea
                      name="description"
                      required
                      rows={6}
                      value={formData.description}
                      onChange={handleChange}
                      className="w-full px-4 py-3 text-[#1a291e] bg-[#f7f2e4] border border-[#dacdb7] rounded-xl focus:bg-white focus:ring-2 focus:ring-[#1b5e3a] focus:border-[#1b5e3a] outline-none transition text-sm leading-relaxed placeholder-[#92a194]"
                      placeholder="Provide full ingredient specifications, botanical names (e.g. Withania somnifera, Piper longum), extraction ratios (e.g. 10:1 aqueous extract), standardized markers (e.g. 5% Withanolides), and processing methods..."
                    />
                    <div className="flex items-center gap-1.5 mt-2 text-xs text-[#708072]">
                      <Info className="w-3.5 h-3.5 text-[#1b5e3a] shrink-0" />
                      <span>Accurate botanical nomenclature facilitates precise Section 3(p) TKDL and Rule 158B evaluation.</span>
                    </div>
                  </div>
                </div>

                {/* Section 4: Classical Provenance & TKDL Alignment */}
                <div className="bg-[#fcfaf6] rounded-2xl border border-[#dacdb7] p-6 sm:p-7 shadow-xs space-y-5">
                  <div className="flex items-center space-x-2.5 border-b border-[#ebdcc8] pb-3.5">
                    <div className="w-8 h-8 rounded-lg bg-[#eaf3ed] text-[#1b5e3a] flex items-center justify-center">
                      <BookOpen className="w-4 h-4" />
                    </div>
                    <div>
                      <h2 className="text-base font-bold text-[#12442d] font-serif-heading">
                        4. Classical Heritage & Provenance
                      </h2>
                      <p className="text-xs text-[#637365]">Identify whether the formulation is grounded in the First Schedule classical texts.</p>
                    </div>
                  </div>

                  {/* Clean Toggle for Classical Heritage */}
                  <div 
                    onClick={() => setFormData((prev) => ({ ...prev, is_classical: !prev.is_classical }))}
                    className={`p-4 rounded-xl border-2 transition cursor-pointer flex items-start space-x-3.5 ${
                      formData.is_classical
                        ? 'bg-[#eef6f1] border-[#1b5e3a]'
                        : 'bg-[#f7f2e4] border-[#dacdb7] hover:bg-[#ede5d4]'
                    }`}
                  >
                    <input
                      type="checkbox"
                      id="is_classical"
                      name="is_classical"
                      checked={formData.is_classical}
                      onChange={(e) => setFormData((prev) => ({ ...prev, is_classical: e.target.checked }))}
                      className="mt-1 h-4 w-4 text-[#1b5e3a] border-[#b8ab98] rounded focus:ring-[#1b5e3a]"
                    />
                    <div>
                      <label htmlFor="is_classical" className="font-bold text-sm text-[#1a291e] block cursor-pointer">
                        Is this formulation cited in an Authoritative Classical Ayurvedic Text?
                      </label>
                      <p className="text-xs text-[#526356] mt-0.5">
                        Classical formulations (e.g. Charaka Samhita, AFI, Sushruta Samhita) are categorized as Section 3(a) Classical and are excluded from patenting under Section 3(p).
                      </p>
                    </div>
                  </div>

                  {formData.is_classical && (
                    <div className="space-y-4 pt-1 bg-[#f7f2e4] p-4 rounded-xl border border-[#dacdb7]">
                      <label className="block text-xs font-bold uppercase tracking-wider text-[#1b5e3a]">
                        Select First Schedule Classical Source
                      </label>
                      <div className="flex flex-wrap gap-2">
                        {CLASSICAL_TEXTS.map((text) => (
                          <button
                            key={text}
                            type="button"
                            onClick={() => handleSelectClassicalText(text)}
                            className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition cursor-pointer ${
                              formData.classical_source.includes(text)
                                ? 'bg-[#1b5e3a] text-white border-[#144e34]'
                                : 'bg-[#fcfaf6] text-[#1c291e] border-[#dacdb7] hover:bg-[#ede5d4]'
                            }`}
                          >
                            {text}
                          </button>
                        ))}
                      </div>

                      <div>
                        <label className="block text-xs font-bold uppercase tracking-wider text-[#1c291e] mb-1.5">
                          Citation Details / Chapter / Shloka Reference
                        </label>
                        <input
                          type="text"
                          name="classical_source"
                          value={formData.classical_source}
                          onChange={handleChange}
                          className="w-full px-4 py-2.5 text-[#1a291e] bg-[#ffffff] border border-[#d5c9b7] rounded-xl focus:ring-2 focus:ring-[#1b5e3a] focus:border-[#1b5e3a] outline-none transition text-sm placeholder-[#92a194]"
                          placeholder="e.g. Charaka Samhita, Chikitsa Sthana 1:2, or AFI Part I, 5:4"
                        />
                      </div>
                    </div>
                  )}
                </div>

              </div>

              {/* Right Column: Sticky Live Dossier Summary & Submit Action */}
              <div className="lg:col-span-4">
                <div className="sticky top-6 space-y-5">
                  
                  {/* Summary Card */}
                  <div className="rounded-2xl border border-[#dacdb7] bg-[#fcfaf6] p-6 shadow-xs space-y-4">
                    <div className="flex items-center space-x-2 border-b border-[#ebdcc8] pb-3">
                      <FileText className="w-4 h-4 text-[#1b5e3a]" />
                      <h3 className="text-xs font-bold uppercase tracking-wider text-[#12442d] font-serif-heading">
                        Formulation Dossier Summary
                      </h3>
                    </div>

                    <div>
                      <span className="text-[11px] font-semibold text-[#708173] block mb-0.5">Product Title</span>
                      <p className="text-sm font-bold text-[#1c291e] break-words font-serif-heading">
                        {formData.name || <span className="text-[#a4b3a7] italic font-normal">Awaiting product title...</span>}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div className="bg-[#f7f2e4] p-2.5 rounded-xl border border-[#dacdb7]">
                        <span className="text-[10px] font-semibold text-[#708173] block">Dosage Form</span>
                        <span className="text-xs font-bold text-[#1b5e3a]">
                          {formData.dosage_form || '—'}
                        </span>
                      </div>
                      <div className="bg-[#f7f2e4] p-2.5 rounded-xl border border-[#dacdb7]">
                        <span className="text-[10px] font-semibold text-[#708173] block">Classification</span>
                        <span className="text-xs font-bold text-[#1c291e]">
                          {formData.is_classical ? 'Classical AFI' : 'Proprietary'}
                        </span>
                      </div>
                    </div>

                    <div>
                      <span className="text-[11px] font-semibold text-[#708173] block mb-0.5">Intended Use</span>
                      <p className="text-xs text-[#2a3a2e] leading-relaxed">
                        {formData.intended_use || <span className="text-[#a4b3a7] italic">Not specified...</span>}
                      </p>
                    </div>

                    <div>
                      <span className="text-[11px] font-semibold text-[#708173] block mb-0.5">Composition Preview</span>
                      <p className="text-xs text-[#455648] bg-[#faf8f3] p-2.5 rounded-xl border border-[#e8dfd0] line-clamp-4 leading-relaxed italic">
                        {formData.description || <span className="not-italic text-[#a4b3a7]">Ingredients and extraction details will appear here...</span>}
                      </p>
                    </div>

                    {/* Pre-Screening Agents Checklist */}
                    <div className="pt-2 border-t border-[#eee7da] space-y-1.5 text-xs text-[#425245]">
                      <span className="text-[11px] font-bold text-[#144e34] block mb-1">
                        Active Verification Engines:
                      </span>
                      <div className="flex items-center gap-1.5">
                        <Check className="w-3.5 h-3.5 text-[#1b5e3a]" /> Rule 158B Classification
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Check className="w-3.5 h-3.5 text-[#1b5e3a]" /> Section 3(p) TKDL Guardrail
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Check className="w-3.5 h-3.5 text-[#1b5e3a]" /> NBA ABS Sourcing Review
                      </div>
                    </div>

                    {/* Main Submit Button */}
                    <div className="pt-2">
                      <button
                        type="submit"
                        disabled={loading}
                        className="w-full py-3.5 px-5 rounded-xl bg-gradient-to-r from-[#144e34] to-[#1b5e3a] hover:from-[#0f3d29] hover:to-[#144e34] text-white font-bold text-sm transition shadow-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                      >
                        {loading ? (
                          <>
                            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                            <span>Compiling AI Dossier...</span>
                          </>
                        ) : (
                          <>
                            <Sparkles className="w-4 h-4 text-[#f6d89b]" />
                            <span>Analyze & Register Product</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Legal Protection Card */}
                  <div className="rounded-2xl border border-[#ded5c5] bg-[#faf8f3] p-4 text-xs text-[#526356] flex items-start space-x-2.5">
                    <Scale className="w-4 h-4 text-[#1b5e3a] shrink-0 mt-0.5" />
                    <p className="leading-relaxed">
                      Sovereign data encryption protects your formulation disclosures in alignment with AYUSH research standards.
                    </p>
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

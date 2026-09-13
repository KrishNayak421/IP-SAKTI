'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { productApi } from '@/lib/api';
import { useRouter } from 'next/navigation';
import { Leaf, Pill, FlaskConical, Stethoscope, MessageSquareQuote, Factory, CheckCircle2, ChevronRight, ChevronLeft, Save, Plus, Trash2, ShieldAlert } from 'lucide-react';

const PRODUCT_TYPES = [
  'Ayurvedic medicine',
  'Ayurvedic proprietary formulation',
  'Classical Ayurvedic formulation',
  'Ayurvedic food / wellness product',
  'Herbal / botanical product',
  'Not sure'
];

const DOSAGE_FORMS = [
  'Capsule', 'Tablet', 'Powder', 'Churna', 'Vati', 'Syrup', 'Oil', 'Ghrita', 'Avaleha', 'Paste', 'Decoction', 'Granules', 'Drops', 'Other'
];

const MANUFACTURING_TYPES = [
  'My own manufacturing facility',
  'Third-party manufacturer',
  'Loan licence / other arrangement',
  "I haven't decided"
];

export default function ProductWizard() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [productId, setProductId] = useState<number | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    product_type: '',
    dosage_form: '',
    ingredients: [] as any[],
    intended_use: '',
    claims: [] as any[],
    manufacturing_type: '',
    manufacturer_name: '',
    licence_number: ''
  });

  const [currentIngredient, setCurrentIngredient] = useState({
    ingredient_name: '',
    botanical_name: '',
    plant_part: '',
    ingredient_form: 'Powder',
    quantity: '',
    unit: 'mg'
  });

  const [currentClaim, setCurrentClaim] = useState({
    claim_text: '',
    claim_type: 'General wellness'
  });

  const totalSteps = 8;

  // Auto-save function
  const saveProgress = async () => {
    setIsSaving(true);
    try {
      if (!productId) {
        // Create new
        const res = await productApi.create({
          name: formData.name || 'Untitled Draft',
          description: formData.description || 'Draft product',
          product_type: formData.product_type,
          dosage_form: formData.dosage_form,
          ingredients: formData.ingredients,
          intended_use: formData.intended_use,
          claims: formData.claims,
          manufacturing_type: formData.manufacturing_type,
          manufacturer_name: formData.manufacturer_name,
          licence_number: formData.licence_number
        });
        setProductId(res.id);
      } else {
        // Update existing
        await productApi.update(productId, {
          name: formData.name,
          description: formData.description,
          product_type: formData.product_type,
          dosage_form: formData.dosage_form,
          ingredients: formData.ingredients,
          intended_use: formData.intended_use,
          claims: formData.claims,
          manufacturing_type: formData.manufacturing_type,
          manufacturer_name: formData.manufacturer_name,
          licence_number: formData.licence_number
        });
      }
    } catch (e) {
      console.error("Failed to save progress", e);
    } finally {
      setIsSaving(false);
    }
  };

  const nextStep = async () => {
    await saveProgress();
    if (step < totalSteps) {
      setStep(step + 1);
    } else {
      // Finish
      if (productId) {
         try {
             await productApi.analyze(productId);
         } catch(e) {}
         router.push(`/products/${productId}`);
      }
    }
  };

  const prevStep = () => {
    if (step > 1) setStep(step - 1);
  };

  const addIngredient = () => {
    if (!currentIngredient.ingredient_name) return;
    setFormData(prev => ({
      ...prev,
      ingredients: [...prev.ingredients, { ...currentIngredient }]
    }));
    setCurrentIngredient({
      ingredient_name: '',
      botanical_name: '',
      plant_part: '',
      ingredient_form: 'Powder',
      quantity: '',
      unit: 'mg'
    });
  };

  const removeIngredient = (idx: number) => {
    setFormData(prev => ({
      ...prev,
      ingredients: prev.ingredients.filter((_, i) => i !== idx)
    }));
  };

  const addClaim = () => {
    if (!currentClaim.claim_text) return;
    setFormData(prev => ({
      ...prev,
      claims: [...prev.claims, { ...currentClaim }]
    }));
    setCurrentClaim({
      claim_text: '',
      claim_type: 'General wellness'
    });
  };

  const removeClaim = (idx: number) => {
    setFormData(prev => ({
      ...prev,
      claims: prev.claims.filter((_, i) => i !== idx)
    }));
  };

  return (
    <div className="max-w-3xl mx-auto py-8">
      
      {/* Progress Header */}
      <div className="mb-8 bg-white p-4 rounded-2xl shadow-sm border border-[#163C27]/10 flex items-center justify-between">
        <div className="flex items-center gap-4 flex-1">
          <div className="text-xs font-bold text-[#637365] uppercase tracking-widest">
            Step {step} of {totalSteps}
          </div>
          <div className="flex-1 h-2 bg-[#E8EFE9] rounded-full overflow-hidden">
            <motion.div 
              className="h-full bg-[#10B981]"
              initial={{ width: 0 }}
              animate={{ width: `${(step / totalSteps) * 100}%` }}
              transition={{ duration: 0.3 }}
            />
          </div>
        </div>
        <div className="ml-4 text-xs font-semibold text-[#163C27] flex items-center gap-1">
          {isSaving ? (
            <span className="animate-pulse">Saving...</span>
          ) : (
            <><CheckCircle2 className="w-3.5 h-3.5 text-[#10B981]"/> Saved</>
          )}
        </div>
      </div>

      <div className="bg-white rounded-3xl shadow-lg border border-[#163C27]/10 p-8 min-h-[400px] flex flex-col">
        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.2 }}
            className="flex-1"
          >
            {/* STEP 1: IDENTITY */}
            {step === 1 && (
              <div className="space-y-6">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-10 h-10 rounded-xl bg-[#E8EFE9] flex items-center justify-center text-[#163C27]">
                    <Leaf className="w-5 h-5 text-[#10B981]" />
                  </div>
                  <h2 className="text-2xl font-serif-heading font-bold text-[#14281D]">What is your product called?</h2>
                </div>
                
                <div>
                  <label className="block text-sm font-bold text-[#14281D] mb-2">Product Name</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                    placeholder="e.g. Shatavari Plus Capsules"
                    className="w-full p-4 border border-[#163C27]/20 rounded-xl focus:ring-2 focus:ring-[#10B981]/30 outline-none text-[#14281D]"
                    autoFocus
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-[#14281D] mb-2">Internal Code / Brief Description</label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({...formData, description: e.target.value})}
                    placeholder="Internal reference or quick description..."
                    className="w-full p-4 border border-[#163C27]/20 rounded-xl focus:ring-2 focus:ring-[#10B981]/30 outline-none text-[#14281D]"
                    rows={3}
                  />
                </div>
              </div>
            )}

            {/* STEP 2: TYPE */}
            {step === 2 && (
              <div className="space-y-6">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-10 h-10 rounded-xl bg-[#E8EFE9] flex items-center justify-center text-[#163C27]">
                    <Leaf className="w-5 h-5 text-[#10B981]" />
                  </div>
                  <h2 className="text-2xl font-serif-heading font-bold text-[#14281D]">What are you developing?</h2>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {PRODUCT_TYPES.map(pt => (
                    <button
                      key={pt}
                      onClick={() => setFormData({...formData, product_type: pt})}
                      className={`p-4 rounded-xl border text-left font-semibold transition-all ${
                        formData.product_type === pt 
                        ? 'border-[#10B981] bg-[#10B981]/10 text-[#163C27]' 
                        : 'border-[#163C27]/10 hover:bg-[#E8EFE9] text-[#637365]'
                      }`}
                    >
                      {pt}
                    </button>
                  ))}
                </div>
                {formData.product_type === 'Not sure' && (
                  <div className="p-4 bg-blue-50 border border-blue-100 rounded-xl text-sm text-blue-800 flex gap-3">
                    <ShieldAlert className="w-5 h-5 shrink-0" />
                    <p>That's fine! IP-SAKTI will evaluate your ingredients and claims later to suggest a preliminary classification.</p>
                  </div>
                )}
              </div>
            )}

            {/* STEP 3: DOSAGE FORM */}
            {step === 3 && (
              <div className="space-y-6">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-10 h-10 rounded-xl bg-[#E8EFE9] flex items-center justify-center text-[#163C27]">
                    <Pill className="w-5 h-5 text-[#10B981]" />
                  </div>
                  <h2 className="text-2xl font-serif-heading font-bold text-[#14281D]">Select dosage form</h2>
                </div>
                <div className="flex flex-wrap gap-2">
                  {DOSAGE_FORMS.map(df => (
                    <button
                      key={df}
                      onClick={() => setFormData({...formData, dosage_form: df})}
                      className={`px-5 py-3 rounded-full border text-sm font-bold transition-all ${
                        formData.dosage_form === df 
                        ? 'border-[#163C27] bg-[#163C27] text-white' 
                        : 'border-[#163C27]/10 hover:bg-[#E8EFE9] text-[#14281D]'
                      }`}
                    >
                      {df}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* STEP 4: INGREDIENTS */}
            {step === 4 && (
              <div className="space-y-6">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-10 h-10 rounded-xl bg-[#E8EFE9] flex items-center justify-center text-[#163C27]">
                    <FlaskConical className="w-5 h-5 text-[#10B981]" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-serif-heading font-bold text-[#14281D]">Build your formula</h2>
                    <p className="text-sm text-[#637365]">Add active and inactive ingredients to structure your dossier.</p>
                  </div>
                </div>

                <div className="p-4 bg-[#F7F4EC] rounded-xl border border-[#163C27]/10 space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-[#14281D] mb-1">Ingredient Name</label>
                      <input 
                        type="text" 
                        value={currentIngredient.ingredient_name}
                        onChange={e => setCurrentIngredient({...currentIngredient, ingredient_name: e.target.value})}
                        placeholder="e.g. Shatavari" 
                        className="w-full p-2 border border-[#163C27]/20 rounded-lg text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#14281D] mb-1">Botanical Name (Optional)</label>
                      <input 
                        type="text" 
                        value={currentIngredient.botanical_name}
                        onChange={e => setCurrentIngredient({...currentIngredient, botanical_name: e.target.value})}
                        placeholder="Asparagus racemosus" 
                        className="w-full p-2 border border-[#163C27]/20 rounded-lg text-sm"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-4 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-[#14281D] mb-1">Plant Part</label>
                      <input 
                        type="text" 
                        value={currentIngredient.plant_part}
                        onChange={e => setCurrentIngredient({...currentIngredient, plant_part: e.target.value})}
                        placeholder="Root" 
                        className="w-full p-2 border border-[#163C27]/20 rounded-lg text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#14281D] mb-1">Form</label>
                      <input 
                        type="text" 
                        value={currentIngredient.ingredient_form}
                        onChange={e => setCurrentIngredient({...currentIngredient, ingredient_form: e.target.value})}
                        placeholder="Powder" 
                        className="w-full p-2 border border-[#163C27]/20 rounded-lg text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#14281D] mb-1">Quantity</label>
                      <input 
                        type="text" 
                        value={currentIngredient.quantity}
                        onChange={e => setCurrentIngredient({...currentIngredient, quantity: e.target.value})}
                        placeholder="400" 
                        className="w-full p-2 border border-[#163C27]/20 rounded-lg text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#14281D] mb-1">Unit</label>
                      <input 
                        type="text" 
                        value={currentIngredient.unit}
                        onChange={e => setCurrentIngredient({...currentIngredient, unit: e.target.value})}
                        placeholder="mg" 
                        className="w-full p-2 border border-[#163C27]/20 rounded-lg text-sm"
                      />
                    </div>
                  </div>
                  <button 
                    onClick={addIngredient}
                    disabled={!currentIngredient.ingredient_name}
                    className="flex items-center gap-2 px-4 py-2 bg-[#163C27] text-white rounded-lg text-sm font-bold disabled:opacity-50"
                  >
                    <Plus className="w-4 h-4" /> Add Ingredient
                  </button>
                </div>

                <div className="space-y-2">
                  <h3 className="text-sm font-bold text-[#14281D]">Current Formula</h3>
                  {formData.ingredients.length === 0 ? (
                    <div className="text-sm text-[#637365] italic">No ingredients added yet.</div>
                  ) : (
                    formData.ingredients.map((ing, idx) => (
                      <div key={idx} className="flex items-center justify-between p-3 border border-[#163C27]/10 rounded-lg">
                        <div>
                          <div className="font-bold text-sm text-[#14281D]">{ing.ingredient_name} <span className="text-[#637365] font-normal">— {ing.quantity} {ing.unit}</span></div>
                          {ing.botanical_name && <div className="text-xs text-[#637365] italic">{ing.botanical_name} • {ing.plant_part} • {ing.ingredient_form}</div>}
                        </div>
                        <button onClick={() => removeIngredient(idx)} className="p-2 text-red-500 hover:bg-red-50 rounded-lg">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* STEP 5: INTENDED USE */}
            {step === 5 && (
              <div className="space-y-6">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-10 h-10 rounded-xl bg-[#E8EFE9] flex items-center justify-center text-[#163C27]">
                    <Stethoscope className="w-5 h-5 text-[#10B981]" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-serif-heading font-bold text-[#14281D]">What do you want this product to help with?</h2>
                  </div>
                </div>
                <div>
                  <textarea
                    value={formData.intended_use}
                    onChange={(e) => setFormData({...formData, intended_use: e.target.value})}
                    placeholder="e.g. Supports women's reproductive health and maintains hormonal balance..."
                    className="w-full p-4 border border-[#163C27]/20 rounded-xl focus:ring-2 focus:ring-[#10B981]/30 outline-none text-[#14281D]"
                    rows={4}
                    autoFocus
                  />
                  <p className="text-xs text-[#637365] mt-2 flex gap-1 items-center">
                    <CheckCircle2 className="w-3 h-3 text-[#10B981]" /> IP-SAKTI will extract therapeutic concepts from this text.
                  </p>
                </div>
              </div>
            )}

            {/* STEP 6: CLAIMS */}
            {step === 6 && (
              <div className="space-y-6">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-10 h-10 rounded-xl bg-[#E8EFE9] flex items-center justify-center text-[#163C27]">
                    <MessageSquareQuote className="w-5 h-5 text-[#10B981]" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-serif-heading font-bold text-[#14281D]">What do you want to say about your product?</h2>
                    <p className="text-sm text-[#637365]">Add marketing or therapeutic claims for risk assessment.</p>
                  </div>
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={currentClaim.claim_text}
                    onChange={e => setCurrentClaim({...currentClaim, claim_text: e.target.value})}
                    placeholder="e.g. Treats PCOS permanently"
                    className="flex-1 p-3 border border-[#163C27]/20 rounded-lg text-sm"
                  />
                  <button 
                    onClick={addClaim}
                    disabled={!currentClaim.claim_text}
                    className="px-4 py-2 bg-[#163C27] text-white rounded-lg text-sm font-bold disabled:opacity-50"
                  >
                    Add Claim
                  </button>
                </div>

                <div className="space-y-2">
                  {formData.claims.length === 0 ? (
                    <div className="text-sm text-[#637365] italic">No claims added yet.</div>
                  ) : (
                    formData.claims.map((c, idx) => (
                      <div key={idx} className="flex items-center justify-between p-3 border border-[#163C27]/10 rounded-lg">
                        <div className="font-medium text-sm text-[#14281D]">"{c.claim_text}"</div>
                        <button onClick={() => removeClaim(idx)} className="p-2 text-red-500 hover:bg-red-50 rounded-lg">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* STEP 7: MANUFACTURING */}
            {step === 7 && (
              <div className="space-y-6">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-10 h-10 rounded-xl bg-[#E8EFE9] flex items-center justify-center text-[#163C27]">
                    <Factory className="w-5 h-5 text-[#10B981]" />
                  </div>
                  <h2 className="text-2xl font-serif-heading font-bold text-[#14281D]">How will you manufacture this product?</h2>
                </div>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {MANUFACTURING_TYPES.map(mt => (
                    <button
                      key={mt}
                      onClick={() => setFormData({...formData, manufacturing_type: mt})}
                      className={`p-4 rounded-xl border text-left font-semibold transition-all ${
                        formData.manufacturing_type === mt 
                        ? 'border-[#10B981] bg-[#10B981]/10 text-[#163C27]' 
                        : 'border-[#163C27]/10 hover:bg-[#E8EFE9] text-[#637365]'
                      }`}
                    >
                      {mt}
                    </button>
                  ))}
                </div>

                {(formData.manufacturing_type === 'My own manufacturing facility' || formData.manufacturing_type === 'Third-party manufacturer') && (
                  <motion.div initial={{opacity:0, height:0}} animate={{opacity:1, height:'auto'}} className="space-y-4 pt-4">
                    <div>
                      <label className="block text-xs font-bold text-[#14281D] mb-1">Manufacturer Name</label>
                      <input 
                        type="text" 
                        value={formData.manufacturer_name}
                        onChange={e => setFormData({...formData, manufacturer_name: e.target.value})}
                        className="w-full p-3 border border-[#163C27]/20 rounded-lg text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#14281D] mb-1">Licence Number</label>
                      <input 
                        type="text" 
                        value={formData.licence_number}
                        onChange={e => setFormData({...formData, licence_number: e.target.value})}
                        className="w-full p-3 border border-[#163C27]/20 rounded-lg text-sm"
                      />
                    </div>
                  </motion.div>
                )}
              </div>
            )}

            {/* STEP 8: REVIEW & CREATE */}
            {step === 8 && (
              <div className="space-y-6 text-center">
                <div className="w-20 h-20 rounded-full bg-[#10B981]/20 flex items-center justify-center mx-auto mb-4">
                  <CheckCircle2 className="w-10 h-10 text-[#10B981]" />
                </div>
                <h2 className="text-3xl font-serif-heading font-bold text-[#14281D]">Ready for Audit</h2>
                <p className="text-[#637365] max-w-md mx-auto">
                  Your product profile is saved. We will now generate your Product Dossier, analyze compliance readiness, and calculate your regulatory roadmap.
                </p>
                <div className="pt-6">
                  <button onClick={nextStep} className="px-8 py-4 bg-[#163C27] text-white rounded-xl font-bold text-lg hover:bg-[#1B4D31] transition-colors shadow-lg hover:shadow-xl inline-flex items-center gap-2">
                    Create Product Dossier <ChevronRight className="w-5 h-5" />
                  </button>
                </div>
              </div>
            )}

          </motion.div>
        </AnimatePresence>
        
        {/* Navigation Footer */}
        {step < totalSteps && (
          <div className="mt-auto pt-8 flex items-center justify-between border-t border-[#163C27]/10">
            <button 
              onClick={prevStep}
              disabled={step === 1}
              className="px-6 py-3 rounded-xl font-bold text-[#637365] hover:bg-[#E8EFE9] transition-colors disabled:opacity-30 disabled:hover:bg-transparent flex items-center gap-2"
            >
              <ChevronLeft className="w-4 h-4" /> Back
            </button>
            <button 
              onClick={nextStep}
              className="px-6 py-3 bg-[#163C27] text-white rounded-xl font-bold hover:bg-[#1B4D31] transition-colors flex items-center gap-2"
            >
              Next <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

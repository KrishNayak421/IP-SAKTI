'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { productApi } from '@/lib/api';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { IPStrategyClient } from '@/components/IPStrategyClient';
import Link from 'next/link';
import { ArrowLeft, AlertTriangle } from 'lucide-react';

export default function IPStrategyPage() {
  const params = useParams();
  const productId = Number(params.id);

  const [product, setProduct] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadData();
  }, [productId]);

  const loadData = async () => {
    try {
      setLoading(true);
      const prodData = await productApi.get(productId);
      setProduct(prodData);
    } catch (err: any) {
      setError(err.message || 'Failed to load product');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <ProtectedRoute>
        <div className="h-screen w-screen cyber-canvas-bg flex flex-col items-center justify-center space-y-3">
          <div className="w-8 h-8 border-3 border-[#163C27] border-t-transparent rounded-full animate-spin" />
          <p className="text-sm font-semibold text-[#637365]">Loading workspace...</p>
        </div>
      </ProtectedRoute>
    );
  }

  if (error || !product) {
    return (
      <ProtectedRoute>
        <div className="h-screen w-screen cyber-canvas-bg flex items-center justify-center p-4">
          <div className="rounded-2xl bg-white/80 backdrop-blur-md border border-[#163C27]/10 p-8 max-w-md text-center shadow-sm">
            <AlertTriangle className="w-10 h-10 text-[#E05D44] mx-auto mb-3" />
            <h2 className="text-lg font-bold text-[#14281D] mb-2 font-serif-heading">Formulation Not Found</h2>
            <p className="text-sm text-[#637365] mb-6">{error || 'Could not find the requested product.'}</p>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#163C27] hover:bg-[#10B981] text-white rounded-xl text-sm font-bold transition shadow-sm"
            >
              <ArrowLeft className="w-4 h-4" /> Back to Dashboard
            </Link>
          </div>
        </div>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute>
      <div className="min-h-screen cyber-canvas-bg flex flex-col py-10">
        <div className="max-w-6xl mx-auto w-full px-4 flex flex-col h-[calc(100vh-80px)]">
          <div className="shrink-0 mb-6">
            <Link
              href={`/products/${productId}`}
              className="inline-flex items-center text-xs font-semibold text-[#163C27] hover:text-[#10B981] transition px-4 py-2 bg-white/60 backdrop-blur-md rounded-full border border-[#163C27]/10 shadow-sm"
            >
              <ArrowLeft className="w-4 h-4 mr-1.5" /> Back to Product
            </Link>
          </div>

          <div className="flex-1 overflow-hidden rounded-3xl bg-white/40 backdrop-blur-md border border-[#163C27]/10 shadow-sm flex flex-col relative">
            <IPStrategyClient 
              productId={productId} 
              productName={product.name}
            />
          </div>
        </div>
      </div>
    </ProtectedRoute>
  );
}

'use client';

import { useState, useEffect } from "react";
import { UserMenu } from "@/components/UserMenu";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { productApi } from "@/lib/api";
import Link from "next/link";

export default function Home() {
  return (
    <ProtectedRoute>
      <DashboardContent />
    </ProtectedRoute>
  );
}

function DashboardContent() {
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    productApi.getAll()
      .then(setProducts)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Header */}
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <h1 className="text-xl font-bold text-blue-900 tracking-tight">IP-SAKTI Sahayak</h1>
            </div>
            <div className="flex items-center">
              <UserMenu />
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 w-full">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Welcome back</h2>
            <p className="text-gray-500 text-sm">Analyze and protect your innovation.</p>
          </div>
          <Link href="/products/new" className="bg-blue-600 text-white px-5 py-2 rounded-md hover:bg-blue-700 transition font-medium text-sm">
            + Analyze New Product
          </Link>
        </div>

        <h3 className="text-lg font-semibold text-gray-800 mb-4">Recent Products</h3>
        
        {loading ? (
          <p className="text-gray-500">Loading products...</p>
        ) : products.length === 0 ? (
          <div className="bg-white shadow-sm rounded-lg p-8 border border-gray-100 text-center">
            <p className="text-gray-500 mb-4">You have not analyzed any products yet.</p>
            <Link href="/products/new" className="text-blue-600 font-medium hover:underline">
              Start your first analysis &rarr;
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {products.map((p: any) => (
              <Link key={p.id} href={`/products/${p.id}`} className="block group">
                <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 hover:shadow-md transition">
                  <h4 className="font-bold text-gray-900 mb-1 group-hover:text-blue-600 transition truncate">{p.name}</h4>
                  <p className="text-gray-500 text-sm mb-4 line-clamp-2 h-10">{p.description}</p>
                  
                  <div className="flex items-center justify-between text-xs border-t pt-4">
                    <span className="text-gray-400">
                      {new Date(p.created_at).toLocaleDateString()}
                    </span>
                    <span className="text-blue-600 font-medium flex items-center">
                      View Analysis &rarr;
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

import { Suspense } from "react";
import RiskScannerClient from "@/components/RiskScannerClient";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default async function RiskScanPage({ params }: { params: { id: string } }) {
  const { id } = await params;
  
  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-gray-50 flex flex-col py-10">
        <div className="max-w-6xl mx-auto w-full px-4">
          <Link href={`/products/${id}`} className="inline-flex items-center text-sm font-medium text-gray-500 hover:text-gray-900 mb-6 transition">
            <ArrowLeft className="w-4 h-4 mr-1" /> Back to Product
          </Link>
          
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">COMPLIANCE RISK SCANNER</h1>
            <p className="text-gray-600">Automated assessment of regulatory, IP, and compliance risks.</p>
          </div>
          
          <Suspense fallback={
            <div className="flex justify-center items-center h-64">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
              <span className="ml-4 text-gray-600">Analyzing product...</span>
            </div>
          }>
            <RiskScannerClient productId={parseInt(id)} />
          </Suspense>
        </div>
      </div>
    </ProtectedRoute>
  );
}

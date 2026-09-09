import { Suspense } from "react";
import { ComplianceRoadmap } from "@/components/ComplianceRoadmap";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default async function RoadmapPage({ params }: { params: { id: string } }) {
  const { id } = await params;
  
  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-[#f4eee1] flex flex-col py-10">
        <div className="max-w-6xl mx-auto w-full px-4">
          <Link 
            href={`/products/${id}`} 
            className="inline-flex items-center px-4 py-2 bg-[#ffffff] border border-[#dacdb7] text-sm font-bold text-[#1b5e3a] hover:bg-[#f6efe4] rounded-xl mb-6 transition shadow-2xs"
          >
            <ArrowLeft className="w-4 h-4 mr-1.5" /> Back to Product
          </Link>
          
          <div className="mb-8">
            <h1 className="text-3xl font-black text-[#12442d] mb-2 font-serif-heading uppercase tracking-tight">
              Regulatory Roadmap
            </h1>
            <p className="text-[#667768] font-medium">Step-by-step compliance and commercialization path based on product classification.</p>
          </div>
          
          <Suspense fallback={
            <div className="flex flex-col justify-center items-center h-64 space-y-4">
              <div className="w-8 h-8 border-3 border-[#1b5e3a] border-t-transparent rounded-full animate-spin"></div>
              <span className="text-[#57695a] font-semibold text-sm">Loading roadmap engine...</span>
            </div>
          }>
            <ComplianceRoadmap productId={parseInt(id)} />
          </Suspense>
        </div>
      </div>
    </ProtectedRoute>
  );
}

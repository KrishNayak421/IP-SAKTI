import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Playfair_Display } from "next/font/google";
import { AuthProvider } from "@/context/AuthContext";
import { PersistentIconRail } from "@/components/PersistentIconRail";
import "./globals.css";

const sans = Plus_Jakarta_Sans({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
  display: "swap",
});

const serif = Playfair_Display({
  variable: "--font-serif",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800", "900"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "IP-SAKTI Sahayak | xAI Ayurveda IP & Regulatory Guardrails",
  description: "Multilingual, Agentic RAG System for Intellectual Property Guardrails & Regulatory Formulation Classification in Ayurveda",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${sans.variable} ${serif.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#F7F4EC] text-[#14281D]">
        <AuthProvider>
          <PersistentIconRail />
          <div className="ml-16 min-h-screen dot-matrix-bg w-[calc(100vw-64px)] overflow-x-hidden relative">
            {children}
          </div>
        </AuthProvider>
      </body>
    </html>
  );
}

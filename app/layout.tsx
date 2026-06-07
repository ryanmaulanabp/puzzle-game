import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { TopNavbar } from "@/components/layout/TopNavbar";
import { CyberBackground } from "@/components/layout/CyberBackground";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "Futuristic Puzzle Portal",
  description: "Pristine Space-Deck Puzzle Portal featuring high-tech logic, word, and spatial challenges.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${inter.variable} font-sans antialiased bg-slate-50 text-slate-800`}>
        {/* Futuristic Space-Deck background with active canvas particles */}
        <CyberBackground />
        
        <TopNavbar />
        
        <main className="w-full min-h-screen pt-16">
          <div className="max-w-7xl mx-auto p-4 md:p-8">
            {children}
          </div>
        </main>
      </body>
    </html>
  );
}

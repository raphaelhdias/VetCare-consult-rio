import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { AppShell } from "@/components/AppShell";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "VetCare • Gestão Veterinária & Atendimento Domiciliar",
  description:
    "Sistema completo para clínica veterinária, consultório e atendimento domiciliar: agenda, prontuário, vacinas, receituário, internação, cirurgias, estoque e PDV.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full bg-[#f4f7f9] text-slate-900">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}

import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "PRD Studio — AI Product Requirement Document Generator",
  description: "Ubah ide produk menjadi dokumen PRD lengkap yang siap digunakan oleh AI tools",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={`${inter.variable} dark h-full antialiased`}>
      <body className="min-h-screen flex flex-col bg-brand-bg text-brand-text">{children}</body>
    </html>
  );
}

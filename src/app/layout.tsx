import type { Metadata } from "next";
import {
  Noto_Sans_Bengali,
  Noto_Sans_Devanagari,
  Plus_Jakarta_Sans,
} from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jakarta",
  display: "swap",
});

const devanagari = Noto_Sans_Devanagari({
  subsets: ["devanagari"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-devanagari",
  display: "swap",
});

const bengali = Noto_Sans_Bengali({
  subsets: ["bengali"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-bengali",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Unwritten – AI-Powered Bureaucracy Translator",
  description:
    "Understand the process, not the portal. Speak in English, Hindi, or Bengali and let your voice-guided assistant help you complete simulated government forms with OCR verification.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${jakarta.variable} ${devanagari.variable} ${bengali.variable}`}
    >
      <body className="min-h-screen antialiased selection:bg-[#faece3] selection:text-[#172b2a]">
        {children}
      </body>
    </html>
  );
}

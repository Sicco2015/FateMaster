import type { Metadata } from "next";
import { DM_Sans, Source_Serif_4 } from "next/font/google";
import { SiteHeader } from "@/components/SiteHeader";
import "./globals.css";

const bodyFont = DM_Sans({
  subsets: ["latin"],
  variable: "--font-dm-sans",
});

const displayFont = Source_Serif_4({
  subsets: ["latin"],
  variable: "--font-source-serif",
});

export const metadata: Metadata = {
  title: "FateMaster Local — AI 命理工作台",
  description:
    "本地版命理工作台：八字、紫微、六爻、梅花、奇门、塔罗、黄历与 AI Agent。确定性排盘 + AI 解读。",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body className={`${bodyFont.variable} ${displayFont.variable} antialiased`}>
        <SiteHeader />
        {children}
      </body>
    </html>
  );
}

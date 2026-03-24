import type { Metadata } from "next";
import "./globals.css";
import { Geist } from "next/font/google";
import { cn } from "@/lib/utils";
import BottomNav from "@/components/BottomNav";
import JotaiProvider from "@/components/JotaiProvider";

const geist = Geist({subsets:['latin'],variable:'--font-sans'});

export const metadata: Metadata = {
  title: "철도교통안전관리자 기출문제",
  description: "철도교통안전관리자 시험 기출문제 풀이 사이트",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ko" className={cn("h-full", "font-sans", geist.variable)}>
      <body className="min-h-full pb-16">
        <JotaiProvider>
          {children}
          <BottomNav />
        </JotaiProvider>
      </body>
    </html>
  );
}

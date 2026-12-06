import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "English Item Studio | 영어 문항 개발 및 품질 관리",
  description: "영어 문항 출제, 변형, 난이도 분석 및 통합 검수",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" className="h-full antialiased">
      <body className="min-h-full">{children}</body>
    </html>
  );
}

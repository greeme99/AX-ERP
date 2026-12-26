import type { Metadata } from "next";
import Script from "next/script";
import "./globals.css";

export const metadata: Metadata = {
  title: "AX-ERP | Enterprise Resource Platform",
  description: "AX-EP 표준 3단 구조 기반 엔터프라이즈 웹 ERP (Rust :4020)",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ko">
      <body>
        {children}
        <Script src="http://localhost:3010/ax-common.js?v=3" strategy="afterInteractive" />
      </body>
    </html>
  );
}

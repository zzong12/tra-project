import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "世界杯嘴替 · AI预言家",
  description: "一顿分析猛如虎，一看结果...哎哟不错哦！AI 四大智能体联手预测世界杯比赛结果",
  openGraph: {
    title: "世界杯嘴替 · AI预言家",
    description: "别问准不准，就问狠不狠。",
    type: "website",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-CN">
      <body className="min-h-screen bg-[var(--background)] text-[var(--foreground)]">
        <main className="mx-auto max-w-md min-h-screen">
          {children}
        </main>
      </body>
    </html>
  );
}

import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Auto Refine — AI Prompt Enhancement",
  description: "Transform any topic into a complete knowledge experience with AI-powered content, charts, videos, and quizzes.",
  keywords: "AI, prompt enhancement, knowledge, education, charts, video generation",
  openGraph: {
    title: "Auto Refine — AI Prompt Enhancement",
    description: "Transform any topic into a complete knowledge experience.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        {children}
      </body>
    </html>
  );
}

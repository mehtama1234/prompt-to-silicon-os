import type { Metadata } from "next";
import "./s2s.css";
import { Chrome } from "@/components/Chrome";

export const metadata: Metadata = {
  title: "Prompt-to-Silicon OS — Architectural Bench for AI Systems",
  description:
    "Five architectural sheets tracing a prompt from client transport to GPU silicon across 96 SOTA subtopics, 24 Zero-GPU labs, and a SHA-256 hash-chained audit vault.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <Chrome>{children}</Chrome>
      </body>
    </html>
  );
}

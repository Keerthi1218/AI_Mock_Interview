import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "AI Mock Interview",
  description: "Adaptive AI-powered technical mock interview practice."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}

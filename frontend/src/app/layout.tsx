import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { AuthProvider } from "@/context/AuthContext";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "CareerOrbit AI — AI-Powered Career Navigation",
    template: "%s | CareerOrbit AI",
  },
  description:
    "Discover your career path, identify skill gaps, build personalized roadmaps, and become career ready with CareerOrbit AI.",
  applicationName: "CareerOrbit AI",
  keywords: [
    "career guidance",
    "career roadmap",
    "skill gap analysis",
    "AI career guidance",
    "student career platform",
    "career readiness",
  ],
  authors: [{ name: "CareerOrbit AI" }],
  creator: "CareerOrbit AI",
  metadataBase: new URL("http://localhost:3000"),
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable}`}
    >
      <body>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
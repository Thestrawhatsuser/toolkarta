import type { Metadata } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import type { LocalizationResource } from "@clerk/shared/types";
import "./globals.css";
import { Geist } from "next/font/google";
import { cn } from "@/lib/utils";
import { ThemeProvider } from "@/components/ThemeProvider";

const geist = Geist({ subsets: ["latin"], variable: "--font-sans" });

const clerkLocalization: Partial<LocalizationResource> = {
  signUp: {
    start: {
      title: "Create your account",
      subtitle: "Welcome! Please fill in the details to get started.",
    },
  },
};

export const metadata: Metadata = {
  title: "KartaTool - Audio Annotation",
  description: "Audio annotation tool for training smart turn detection models.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ClerkProvider localization={clerkLocalization}>
      <html lang="en" suppressHydrationWarning className={cn("font-sans", geist.variable)}>
        <head>
          <link rel="preconnect" href="https://fonts.googleapis.com" />
          <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
          <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap" rel="stylesheet" />
        </head>
        <body suppressHydrationWarning>
          <ThemeProvider>{children}</ThemeProvider>
        </body>
      </html>
    </ClerkProvider>
  );
}

"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@clerk/nextjs";

export default function Home() {
  const { isSignedIn, isLoaded } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoaded) return;
    if (isSignedIn) {
      router.replace("/annotate");
    } else {
      router.replace("/sign-in");
    }
  }, [isSignedIn, isLoaded, router]);

  return (
    <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-slate-100">
      <div className="flex flex-col items-center gap-4">
        <div className="relative">
          <div className="absolute inset-0 bg-gradient-to-r from-primary to-secondary blur-xl opacity-20 rounded-full" />
          <div className="relative w-16 h-16 rounded-full border-4 border-t-primary border-r-primary border-b-slate-200 border-l-slate-200 animate-spin" />
        </div>
        <p className="text-slate-600 font-medium">Loading Smart Turn Annotator...</p>
      </div>
    </div>
  );
}

"use client";

import { AppBar } from "@/components/AppBar";
import { Bunnlenker } from "@/components/Bunnlenker";
import { Metodeoversikt } from "@/components/metoder/Metodeoversikt";

export default function MetoderPage() {
  return (
    <div className="flex flex-col flex-1">
      <AppBar back="/" backLabel="Hjem" />
      <main id="innhold" className="flex-1">
        <Metodeoversikt />
      </main>
      <div className="w-full max-w-5xl mx-auto px-5 sm:px-8 pb-10">
        <Bunnlenker className="pt-8 border-t border-border" />
      </div>
    </div>
  );
}

"use client";

import { Suspense } from "react";
import { Metoderamme } from "@/components/metoder/Metoderamme";
import { PomodoroOkt } from "@/components/metoder/PomodoroOkt";
import { Laster } from "@/components/Tilstand";

export default function PomodoroPage() {
  return (
    <Suspense fallback={<Laster />}>
      <Metoderamme id="pomodoro" oppsett>
        <PomodoroOkt />
      </Metoderamme>
    </Suspense>
  );
}

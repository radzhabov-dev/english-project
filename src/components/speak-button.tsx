"use client";

import { useState } from "react";
import { speak, stopSpeaking } from "@/lib/speech";

export function SpeakButton({
  text,
  label,
  rate,
  className = "",
  children,
}: {
  text: string;
  label?: string;
  rate?: number;
  className?: string;
  children?: React.ReactNode;
}) {
  const [playing, setPlaying] = useState(false);
  return (
    <button
      type="button"
      aria-label={label ?? `Прослушать: ${text}`}
      onClick={async () => {
        if (playing) {
          stopSpeaking();
          setPlaying(false);
          return;
        }
        stopSpeaking();
        setPlaying(true);
        await speak(text, { rate });
        setPlaying(false);
      }}
      className={`inline-flex min-h-9 min-w-9 items-center justify-center gap-1.5 rounded-md border border-line bg-surface px-2 text-sm hover:bg-surface-2 ${className}`}
    >
      <span aria-hidden>{playing ? "■" : "🔊"}</span>
      {children}
    </button>
  );
}

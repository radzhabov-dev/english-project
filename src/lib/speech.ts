"use client";

/** Озвучка через Web Speech API. Работает офлайн в большинстве браузеров. */
export function speechSupported() {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

function pickVoice(index = 0): SpeechSynthesisVoice | undefined {
  const voices = window.speechSynthesis.getVoices().filter((v) => v.lang.startsWith("en"));
  const preferred = voices.filter((v) => /en-(GB|US)/.test(v.lang));
  const pool = preferred.length ? preferred : voices;
  return pool.length ? pool[index % pool.length] : undefined;
}

export function speak(text: string, { rate = 0.9, voice = 0 } = {}): Promise<void> {
  return new Promise((resolve) => {
    if (!speechSupported()) return resolve();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "en-GB";
    u.rate = rate;
    const v = pickVoice(voice);
    if (v) {
      u.voice = v;
      u.lang = v.lang;
    }
    u.onend = () => resolve();
    u.onerror = () => resolve();
    window.speechSynthesis.speak(u);
  });
}

export function stopSpeaking() {
  if (speechSupported()) window.speechSynthesis.cancel();
}

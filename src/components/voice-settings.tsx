"use client";

import { setSavedVoice, speak, speechSupported, stopSpeaking, useSavedVoice, useVoices } from "@/lib/speech";
import { Button, Card } from "./ui";

const SAMPLE = "Hi! I'm a frontend developer. I work with React and TypeScript.";

function accent(lang: string) {
  const l = lang.replace("_", "-").toUpperCase();
  if (l.endsWith("-GB")) return "британский";
  if (l.endsWith("-US")) return "американский";
  if (l.endsWith("-AU")) return "австралийский";
  if (l.endsWith("-IN")) return "индийский";
  if (l.endsWith("-IE")) return "ирландский";
  if (l.endsWith("-ZA")) return "южноафриканский";
  return lang;
}

/** Выбор голоса озвучки: список голосов браузера, лучшие сверху. */
export function VoiceSettings() {
  const voices = useVoices();
  const saved = useSavedVoice();
  const current = voices.find((v) => v.voiceURI === saved) ?? voices[0];

  return (
    <Card id="voice" className="scroll-mt-20">
      <h2 className="mb-1 text-lg font-semibold">Озвучка</h2>
      <p className="mb-4 text-sm text-muted">Голос, которым читаются слова, фразы и диалоги.</p>

      {!speechSupported() || voices.length === 0 ? (
        <p className="text-sm text-muted">Браузер не предоставил английских голосов. Попробуйте Chrome, Edge или Safari.</p>
      ) : (
        <>
          <label htmlFor="voice-select" className="mb-2 block text-sm font-medium">
            Голос
          </label>
          <select
            id="voice-select"
            className="mb-3 min-h-11 w-full rounded-lg border border-line bg-surface px-3 text-base"
            value={current?.voiceURI ?? ""}
            onChange={(e) => {
              const uri = e.target.value;
              setSavedVoice(uri === voices[0]?.voiceURI ? "" : uri);
              stopSpeaking();
              void speak(SAMPLE, { voiceURI: uri });
            }}
          >
            {voices.map((v, i) => (
              <option key={v.voiceURI} value={v.voiceURI}>
                {v.name} · {accent(v.lang)}
                {i === 0 ? " · рекомендуется" : ""}
              </option>
            ))}
          </select>
          <div className="mb-4 flex flex-wrap gap-2">
            <Button
              variant="secondary"
              onClick={() => {
                stopSpeaking();
                void speak(SAMPLE, { voiceURI: current?.voiceURI });
              }}
            >
              🔊 Прослушать
            </Button>
            {saved && (
              <Button variant="secondary" onClick={() => setSavedVoice("")}>
                Вернуть рекомендуемый
              </Button>
            )}
          </div>
          <p className="text-sm text-muted">
            Голоса зависят от браузера. Самые естественные — «Google» в Chrome на компьютере и «Natural» в Edge. На Mac и
            iPhone можно скачать улучшенные голоса: Настройки → Универсальный доступ → Устный контент → Системный голос → Управлять голосами.
          </p>
        </>
      )}
    </Card>
  );
}

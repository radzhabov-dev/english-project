"use client";

import { useEffect, useRef, useState } from "react";
import { assignDialogueVoices, speak, stopSpeaking } from "@/lib/speech";
import { Button, Card } from "./ui";

type Line = { speaker: string; text: string };
type Status = "idle" | "playing" | "paused" | "done";

const SPEEDS = [
  { rate: 0.95, label: "1×" },
  { rate: 0.75, label: "0.75×" },
  { rate: 0.6, label: "0.6×" },
];
const GAP_MS = 300; // пауза между репликами, как в живом разговоре

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Плеер диалога. Реплики читаются по одной; каждый запуск получает свой номер,
 * и старый цикл сразу останавливается, если начался новый — поэтому подсветка
 * всегда совпадает с тем, что звучит, а «Пауза» действительно останавливает.
 */
export function DialoguePlayer({ lines }: { lines: Line[] }) {
  const [index, setIndex] = useState(0);
  const [status, setStatus] = useState<Status>("idle");
  const [rate, setRate] = useState(SPEEDS[0].rate);
  const [showText, setShowText] = useState(true);
  const run = useRef(0);
  const listRef = useRef<HTMLOListElement>(null);
  const speakers = [...new Set(lines.map((l) => l.speaker))];
  const last = lines.length - 1;

  async function playFrom(start: number, r = rate) {
    const id = ++run.current;
    stopSpeaking();
    setIndex(start);
    setStatus("playing");
    await wait(80); // Chrome может проглотить фразу, запущенную сразу после cancel()
    const voices = assignDialogueVoices(speakers);
    for (let i = start; i <= last; i++) {
      if (run.current !== id) return;
      setIndex(i);
      const v = voices[lines[i].speaker];
      await speak(lines[i].text, { rate: r, voice: v?.voice, pitch: v?.pitch ?? 1 });
      if (run.current !== id) return;
      if (i < last) await wait(GAP_MS);
    }
    if (run.current === id) setStatus("done");
  }

  function pause() {
    run.current++;
    stopSpeaking();
    setStatus("paused");
  }

  function seek(i: number) {
    const to = Math.max(0, Math.min(last, i));
    if (status === "playing") void playFrom(to);
    else {
      run.current++;
      stopSpeaking();
      setIndex(to);
      setStatus(to === 0 ? "idle" : "paused");
    }
  }

  function changeRate(r: number) {
    setRate(r);
    if (status === "playing") void playFrom(index, r);
  }

  // Остановить речь при уходе со страницы.
  useEffect(
    () => () => {
      run.current++;
      stopSpeaking();
    },
    [],
  );

  // Держим звучащую реплику в поле зрения.
  useEffect(() => {
    if (status !== "playing") return;
    listRef.current?.children[index]?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [index, status]);

  const main =
    status === "playing"
      ? { icon: "⏸", label: "Пауза", onClick: pause }
      : status === "paused"
        ? { icon: "▶", label: "Продолжить", onClick: () => playFrom(index) }
        : status === "done"
          ? { icon: "↻", label: "Ещё раз", onClick: () => playFrom(0) }
          : { icon: "▶", label: "Слушать", onClick: () => playFrom(0) };

  const active = status !== "idle";
  const position = status === "done" ? lines.length : index + (status === "idle" ? 0 : 1);

  return (
    <Card>
      <h2 className="mb-3 font-semibold">Диалог</h2>

      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={main.onClick} className="min-w-36">
          <span aria-hidden>{main.icon}</span> {main.label}
        </Button>
        <Button variant="secondary" onClick={() => playFrom(0)} disabled={status === "idle"} aria-label="С начала">
          <span aria-hidden>⏮</span> С начала
        </Button>
        <div className="flex gap-1">
          <Button
            variant="secondary"
            onClick={() => seek(index - 1)}
            disabled={!active || index === 0}
            aria-label="Предыдущая реплика"
            className="px-3"
          >
            <span aria-hidden>◀</span>
          </Button>
          <Button
            variant="secondary"
            onClick={() => seek(index + 1)}
            disabled={index >= last}
            aria-label="Следующая реплика"
            className="px-3"
          >
            <span aria-hidden>▶</span>
          </Button>
        </div>
        <div role="radiogroup" aria-label="Скорость" className="flex rounded-lg border border-line p-0.5">
          {SPEEDS.map((s) => (
            <button
              key={s.rate}
              type="button"
              role="radio"
              aria-checked={rate === s.rate}
              onClick={() => changeRate(s.rate)}
              className={`min-h-10 rounded-md px-3 text-sm ${rate === s.rate ? "bg-accent-soft font-medium" : "text-muted hover:text-fg"}`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4">
        <input
          type="range"
          min={0}
          max={last}
          step={1}
          value={Math.min(index, last)}
          onChange={(e) => seek(Number(e.target.value))}
          aria-label="Перемотка по репликам"
          aria-valuetext={`Реплика ${index + 1} из ${lines.length}: ${lines[index]?.speaker}`}
          className="w-full accent-[var(--accent)]"
        />
        <div className="mt-1 flex justify-between text-sm text-muted" aria-live="polite">
          <span>{active && status !== "done" ? `Говорит: ${lines[index]?.speaker}` : status === "done" ? "Диалог закончился" : " "}</span>
          <span>
            {position} / {lines.length}
          </span>
        </div>
      </div>

      <Button variant="ghost" aria-expanded={showText} onClick={() => setShowText((v) => !v)} className="mt-2 px-0">
        {showText ? "Скрыть текст" : "Показать текст"}
      </Button>

      {showText && (
        <ol ref={listRef} className="mt-2 space-y-1">
          {lines.map((l, i) => {
            const current = active && status !== "done" && i === index;
            return (
              <li key={i}>
                <button
                  type="button"
                  onClick={() => playFrom(i)}
                  aria-current={current || undefined}
                  className={`w-full rounded-md px-2 py-1.5 text-left transition-colors ${
                    current ? "bg-accent-soft" : "hover:bg-surface-2"
                  }`}
                  lang="en"
                >
                  <strong>{l.speaker}:</strong> {l.text}
                </button>
              </li>
            );
          })}
        </ol>
      )}
      {showText && <p className="mt-2 text-sm text-muted">Нажмите на реплику, чтобы слушать с неё.</p>}
    </Card>
  );
}

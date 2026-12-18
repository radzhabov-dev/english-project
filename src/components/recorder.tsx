"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "./ui";

type Take = { url: string; seconds: number; at: string };

/**
 * Запись голоса через MediaRecorder с таймером.
 * Записи живут только в памяти вкладки: на сервер ничего не уходит.
 */
export function Recorder({ seconds = 60, label = "Записать ответ" }: { seconds?: number; label?: string }) {
  const [state, setState] = useState<"idle" | "recording" | "denied" | "unsupported">("idle");
  const [elapsed, setElapsed] = useState(0);
  const [takes, setTakes] = useState<Take[]>([]);
  const rec = useRef<MediaRecorder | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const startedAt = useRef(0);

  useEffect(
    () => () => {
      if (timer.current) clearInterval(timer.current);
      rec.current?.stream.getTracks().forEach((t) => t.stop());
    },
    [],
  );

  // Освобождаем blob-URL, когда запись удаляется или компонент размонтируется.
  const takesRef = useRef(takes);
  useEffect(() => {
    takesRef.current = takes;
  }, [takes]);
  useEffect(() => () => takesRef.current.forEach((t) => URL.revokeObjectURL(t.url)), []);

  function stop() {
    if (timer.current) clearInterval(timer.current);
    if (rec.current?.state === "recording") rec.current.stop();
  }

  async function start() {
    if (typeof MediaRecorder === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setState("unsupported");
      return;
    }
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setState("denied");
      return;
    }
    const chunks: Blob[] = [];
    const r = new MediaRecorder(stream);
    r.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    r.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      const blob = new Blob(chunks, { type: r.mimeType || "audio/webm" });
      const secs = Math.round((Date.now() - startedAt.current) / 1000);
      setTakes((prev) => [
        { url: URL.createObjectURL(blob), seconds: secs, at: new Date().toLocaleTimeString("ru-RU") },
        ...prev,
      ]);
      setState("idle");
    };
    rec.current = r;
    startedAt.current = Date.now();
    setElapsed(0);
    r.start();
    setState("recording");
    timer.current = setInterval(() => {
      const s = Math.floor((Date.now() - startedAt.current) / 1000);
      setElapsed(s);
      if (s >= seconds) stop();
    }, 250);
  }

  const left = Math.max(0, seconds - elapsed);
  const mm = (n: number) => `${Math.floor(n / 60)}:${String(n % 60).padStart(2, "0")}`;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        {state === "recording" ? (
          <Button onClick={stop} className="bg-bad! text-white!">
            <span aria-hidden>■</span> Остановить
          </Button>
        ) : (
          <Button onClick={start}>
            <span aria-hidden>●</span> {label}
          </Button>
        )}
        <span className="font-mono text-lg tabular-nums" aria-live="off">
          {state === "recording" ? mm(left) : mm(seconds)}
        </span>
        {state === "recording" && (
          <span role="status" className="text-sm text-bad">
            Идёт запись…
          </span>
        )}
      </div>
      {state === "denied" && (
        <p role="alert" className="text-sm text-bad">
          Нет доступа к микрофону. Разрешите его в настройках браузера и попробуйте снова.
        </p>
      )}
      {state === "unsupported" && (
        <p role="alert" className="text-sm text-bad">
          Этот браузер не поддерживает запись звука.
        </p>
      )}
      {takes.length > 0 && (
        <ul className="space-y-2" aria-label="Ваши записи">
          {takes.map((t, i) => (
            <li key={t.url} className="flex flex-wrap items-center gap-2 rounded-lg bg-surface-2 p-2">
              <span className="text-sm text-muted">
                Запись {takes.length - i} · {t.at} · {mm(t.seconds)}
              </span>
              <audio controls src={t.url} className="h-9 max-w-full flex-1" />
              <a href={t.url} download={`answer-${takes.length - i}.webm`} className="text-sm underline">
                Скачать
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

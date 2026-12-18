// Отдельный модуль без "use client": строку импортирует серверный layout.
const KEY = "appearance";

/** Инлайн-скрипт для <head>: применяет настройки до первой отрисовки, без вспышки. */
export const appearanceScript = `(function(){try{var a=JSON.parse(localStorage.getItem('${KEY}')||'{}');var t=a.theme||'system';var d=t==='dark'||(t==='system'&&matchMedia('(prefers-color-scheme: dark)').matches);var r=document.documentElement;r.classList.toggle('dark',d);r.dataset.accent=a.accent||'blue';r.dataset.text=a.text||'md';r.dataset.motion=a.reduceMotion?'reduce':'auto'}catch(e){}})()`;

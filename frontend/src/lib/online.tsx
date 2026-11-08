"use client";

import { useSyncExternalStore } from "react";

/**
 * Internet bormi — sarlavhadagi «Internetsiz rejim» belgisi uchun (B38).
 *
 * `navigator.onLine` + `online`/`offline` voqealari. Serverda va gidratatsiya
 * paytida har doim `true` (onlayn): bolaga yolg'on «oflayn» yorlig'i
 * chaqnab o'tmasin. Saqlash — lib/lang.tsx dagi kabi tashqi ombor.
 */

function subscribe(onChange: () => void): () => void {
  window.addEventListener("online", onChange);
  window.addEventListener("offline", onChange);
  return () => {
    window.removeEventListener("online", onChange);
    window.removeEventListener("offline", onChange);
  };
}

function getSnapshot(): boolean {
  return navigator.onLine;
}

function getServerSnapshot(): boolean {
  return true;
}

export function useOnline(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

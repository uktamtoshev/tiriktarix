import { useSyncExternalStore } from "react";

/**
 * Titrash (M8.4, W4.6). Rang va silkinish har doim bor; titrash — faqat qurilma
 * qo'llasa (Android Chrome). iOS Safari'da `navigator.vibrate` yo'q — jim o'tadi.
 *
 * Titramaydi:
 * - engil rejimda va «harakatni kamaytirish» yoqilganda;
 * - bola (yoki ota-ona) futerdagi «Titrash» ni o'chirgan bo'lsa — bu xato
 *   javobdagi titrashni ham o'chiradi, nafaqat mukofotnikini.
 */

const STORAGE_KEY = "tirik-titrash";

/** Mukofot marosimi: qisqa — pauza — uzunroq, «orden qo'lga tushdi». */
export const CELEBRATE_PATTERN = [18, 50, 18, 50, 60];

let cache: boolean | null = null;
const listeners = new Set<() => void>();

function read(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) !== "off";
  } catch {
    return true;
  }
}

/** Titrash sozlamasi yoqilganmi (standart — yoqilgan). */
export function isHapticsEnabled(): boolean {
  if (typeof window === "undefined") return true;
  if (cache === null) cache = read();
  return cache;
}

export function setHapticsEnabled(on: boolean): void {
  cache = on;
  try {
    window.localStorage.setItem(STORAGE_KEY, on ? "on" : "off");
  } catch {
    // xususiy rejim — sozlama shu sessiyada amal qiladi
  }
  for (const l of [...listeners]) l();
}

function subscribe(onChange: () => void): () => void {
  listeners.add(onChange);
  const onStorage = (e: StorageEvent) => {
    if (e.key !== STORAGE_KEY) return;
    cache = null;
    onChange();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onStorage);
  };
}

/** Futerdagi tugma uchun: [yoqilganmi, o'zgartirish]. */
export function useHapticsSetting(): [boolean, (on: boolean) => void] {
  const on = useSyncExternalStore(subscribe, isHapticsEnabled, () => true);
  return [on, setHapticsEnabled];
}

/** Telefonda titrash bormi — futer tugmani faqat shunda ko'rsatadi. */
export function canVibrate(): boolean {
  return typeof navigator !== "undefined" && typeof navigator.vibrate === "function";
}

export function buzz(pattern: number | number[] = 30): boolean {
  if (!canVibrate()) return false;
  if (!isHapticsEnabled()) return false;
  // Sahifaga hali tegilmagan bo'lsa, Chrome baribir rad etadi va konsolga xato yozadi
  const activation = (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation;
  if (activation && !activation.hasBeenActive) return false;
  if (typeof document !== "undefined" && document.documentElement.hasAttribute("data-lite")) return false;
  try {
    if (typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
    return navigator.vibrate(pattern);
  } catch {
    return false;
  }
}

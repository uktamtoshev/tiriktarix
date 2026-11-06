"use client";

import { useSyncExternalStore } from "react";
import type { TeacherClass } from "@/lib/api";

/**
 * O'qituvchi onboardingi (B81): «Birinchi dars» cheklisti va sinf sahifasidagi
 * birinchi marta ko'rsatiladigan maslahatlar.
 *
 * To'rt qadamdan ikkitasi (sinf bor, o'quvchi bor) MA'LUMOTDAN hisoblanadi —
 * boshqa kompyuterda ham to'g'ri chiqadi. Qolgan ikkitasi (Sinf jangi
 * o'tkazildi, hisobot ochildi) serverda saqlanmaydi: ularni sahifalar
 * `markStep` bilan shu brauzerning localStorage ga yozadi.
 *
 * Saqlash — lib/lite.tsx dagi kabi tashqi ombor (useSyncExternalStore):
 * serverda localStorage yo'q, shuning uchun gidratatsiyada bo'sh holat.
 */

export type StepId = "sinf" | "oquvchi" | "jang" | "hisobot";

/** Qadamlar tartibi — cheklist qatorlari shu tartibda chiziladi. */
export const STEPS: StepId[] = ["sinf", "oquvchi", "jang", "hisobot"];

export const STORAGE_KEY = "tirik-tarix-oqituvchi-qadamlar";

export type OnboardingState = {
  /** Qo'lda belgilangan qadamlar (jang, hisobot). */
  manual: StepId[];
  /** O'qituvchi cheklistni yashirdi. */
  hidden: boolean;
  /** Sinf sahifasidagi maslahatlar ko'rilgan. */
  tipsSeen: boolean;
};

const EMPTY: OnboardingState = Object.freeze({
  manual: Object.freeze([]) as unknown as StepId[],
  hidden: false,
  tipsSeen: false,
});

function isStepId(v: unknown): v is StepId {
  return typeof v === "string" && (STEPS as string[]).includes(v);
}

/** Saqlangan matnni holatga aylantirish. Buzuq yoki begona JSON — bo'sh holat. */
export function parseState(raw: string | null): OnboardingState {
  if (!raw) return EMPTY;
  try {
    const v: unknown = JSON.parse(raw);
    if (typeof v !== "object" || v === null || Array.isArray(v)) return EMPTY;
    const o = v as Record<string, unknown>;
    const manual = Array.isArray(o.manual)
      ? Array.from(new Set(o.manual.filter(isStepId)))
      : [];
    return { manual, hidden: o.hidden === true, tipsSeen: o.tipsSeen === true };
  } catch {
    return EMPTY;
  }
}

/* ---------- Tashqi ombor ---------- */

let lastRaw: string | null = null;
let lastState: OnboardingState = EMPTY;
/** localStorage ga yozib bo'lmadi (shaxsiy rejim): holat faqat xotirada, o'qishda tiklab tashlamaymiz. */
let memoryOverride = false;
const listeners = new Set<() => void>();

function rawFromStorage(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

/**
 * Joriy holat. Xom matn o'zgarmagan bo'lsa — o'sha obyekt qaytariladi
 * (useSyncExternalStore barqaror havola talab qiladi).
 */
export function readState(): OnboardingState {
  const raw = rawFromStorage();
  if (raw === null && memoryOverride) return lastState;
  if (raw !== lastRaw) {
    lastRaw = raw;
    lastState = parseState(raw);
  }
  return lastState;
}

function write(next: OnboardingState): void {
  const raw = JSON.stringify(next);
  // Saqlanmasa ham (shaxsiy rejim) sahifa qayta yuklangunicha xotirada ishlaydi
  lastRaw = raw;
  lastState = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, raw);
    memoryOverride = false;
  } catch {
    memoryOverride = true;
  }
  for (const l of listeners) l();
}

function subscribe(onChange: () => void): () => void {
  listeners.add(onChange);
  // Boshqa oynada o'zgarsa ham yangilanadi
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY || e.key === null) onChange();
  };
  if (typeof window !== "undefined") window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(onChange);
    if (typeof window !== "undefined") window.removeEventListener("storage", onStorage);
  };
}

/** Qadamni qo'lda belgilash. Takror chaqirilsa — takrorlanmaydi va bildirishnoma yubormaydi. */
export function markStep(id: StepId): void {
  const s = readState();
  if (s.manual.includes(id)) return;
  write({ ...s, manual: [...s.manual, id] });
}

export function hideChecklist(): void {
  const s = readState();
  if (s.hidden) return;
  write({ ...s, hidden: true });
}

export function markTipsSeen(): void {
  const s = readState();
  if (s.tipsSeen) return;
  write({ ...s, tipsSeen: true });
}

/** Holat va uning o'zgarishlariga obuna. Serverda va gidratatsiyada — bo'sh holat. */
export function useOnboarding(): OnboardingState {
  return useSyncExternalStore(subscribe, readState, () => EMPTY);
}

/* ---------- Sof funksiyalar ---------- */

/**
 * Qadamlar holati. Sinf va o'quvchi — ma'lumotdan; jang va hisobot —
 * qo'lda belgilanganlardan.
 */
export function deriveSteps(
  classes: Pick<TeacherClass, "pupils">[],
  manual: StepId[],
): Record<StepId, boolean> {
  return {
    sinf: classes.length > 0,
    oquvchi: classes.some((c) => c.pupils > 0),
    jang: manual.includes("jang"),
    hisobot: manual.includes("hisobot"),
  };
}

export function allDone(steps: Record<StepId, boolean>): boolean {
  return STEPS.every((s) => steps[s]);
}

export function doneCount(steps: Record<StepId, boolean>): number {
  return STEPS.filter((s) => steps[s]).length;
}

/** Birinchi sinf identifikatori — «o'quvchi qo'shish» va «hisobot» havolalari uchun. */
export function firstClassId(classes: Pick<TeacherClass, "id">[]): number | null {
  return classes.length > 0 ? classes[0].id : null;
}

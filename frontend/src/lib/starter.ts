import type { SubmitResult } from "@/lib/api";

/**
 * «Boshlash» oqimining brauzerdagi holati (B34): tanlangan maskot va yakunlangan
 * «Birinchi sandiq» natijasi. Hammasi ixtiyoriy qulaylik — saqlash yopiq bo'lsa oqim
 * baribir ishlaydi (yangidan boshlanadi; server «sandiq bir marta» qoidasini o'zi biladi).
 */

const MASCOT_KEY = "tirik-boshlash-mascot";
const DONE_KEY = "tirik-boshlash-done";

/** Eslab qolinadigan natija: tahlillarsiz (ular keyin kerak emas). */
export type StarterDone = Pick<
  SubmitResult,
  "score" | "total" | "xpEarned" | "totalXp" | "streakDays" | "firstAttempt" | "newlyUnlocked"
>;

export function loadMascot(): string | null {
  try {
    return localStorage.getItem(MASCOT_KEY);
  } catch {
    return null;
  }
}

export function saveMascot(code: string): void {
  try {
    localStorage.setItem(MASCOT_KEY, code);
  } catch {
    // saqlash yopiq — maskot shu sessiyadagina qoladi
  }
}

/** Natijaning qisqa nusxasi. */
export function toDone(result: SubmitResult): StarterDone {
  return {
    score: result.score,
    total: result.total,
    xpEarned: result.xpEarned,
    totalXp: result.totalXp,
    streakDays: result.streakDays,
    firstAttempt: result.firstAttempt,
    newlyUnlocked: result.newlyUnlocked ?? [],
  };
}

/** Sandiq ochilgani shu clientId bilan eslab qolinadi: boshqa hisobga o'tilsa u ko'rinmaydi. */
export function saveDone(clientId: string, result: SubmitResult): void {
  try {
    localStorage.setItem(DONE_KEY, JSON.stringify({ clientId, result: toDone(result) }));
  } catch {
    // saqlash yopiq — keyingi safar server baribir «avval ochilgan» deydi
  }
}

/** Shu clientId uchun saqlangan natija; yo'q yoki buzuq bo'lsa null. */
export function loadDone(clientId: string): StarterDone | null {
  try {
    const raw = localStorage.getItem(DONE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { clientId?: unknown; result?: Partial<StarterDone> };
    const r = parsed.result;
    if (parsed.clientId !== clientId || !r) return null;
    if (typeof r.score !== "number" || typeof r.total !== "number" || typeof r.xpEarned !== "number") return null;
    return {
      score: r.score,
      total: r.total,
      xpEarned: r.xpEarned,
      totalXp: typeof r.totalXp === "number" ? r.totalXp : r.xpEarned,
      streakDays: typeof r.streakDays === "number" ? r.streakDays : 0,
      firstAttempt: r.firstAttempt !== false,
      newlyUnlocked: Array.isArray(r.newlyUnlocked) ? r.newlyUnlocked : [],
    };
  } catch {
    return null;
  }
}

export function clearDone(): void {
  try {
    localStorage.removeItem(DONE_KEY);
  } catch {
    // e'tibor berilmaydi
  }
}

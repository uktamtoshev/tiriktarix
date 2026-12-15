// Jurnalga eksport (B79): foizni 5 ballik baholarga aylantirish — Kundalik / eMaktab / Excel uchun.
//
// Hammasi mijozda: backendga yangi so'rov yo'q. Chegaralar va «tekshirildi»
// belgisi o'qituvchi brauzerining localStorage'ida turadi (boshqa kompyuterda
// qaytadan boshlanadi).

import { csvCell, journalName } from "@/lib/teacher";
import type { Lang } from "@/lib/lang";

export type Grade = 5 | 4 | 3 | 2;

/** Chegaralar (foiz): five dan yuqori — 5, four dan — 4, three dan — 3, undan past — 2. */
export type Thresholds = { five: number; four: number; three: number };

export const DEFAULT_THRESHOLDS: Thresholds = { five: 90, four: 70, three: 50 };

const THRESHOLDS_KEY = "tirik-teacher-baho";
const TRANSFERRED_KEY = "tirik-teacher-tekshirildi";

/** 100 ≥ five > four > three ≥ 0, hammasi butun son. */
export function validThresholds(th: Thresholds): boolean {
  const { five, four, three } = th;
  return [five, four, three].every(Number.isInteger) && five <= 100 && five > four && four > three && three >= 0;
}

/** null — bolada natija yo'q (bajarmagan): bahosi ham yo'q. */
export function gradeFor(pct: number | null | undefined, th: Thresholds = DEFAULT_THRESHOLDS): Grade | null {
  if (pct === null || pct === undefined || Number.isNaN(pct)) return null;
  if (pct >= th.five) return 5;
  if (pct >= th.four) return 4;
  if (pct >= th.three) return 3;
  return 2;
}

// ============================ localStorage ============================

export function loadThresholds(): Thresholds {
  try {
    const raw = window.localStorage.getItem(THRESHOLDS_KEY);
    if (!raw) return { ...DEFAULT_THRESHOLDS };
    const p = JSON.parse(raw) as Partial<Thresholds> | null;
    const th: Thresholds = { five: Number(p?.five), four: Number(p?.four), three: Number(p?.three) };
    return validThresholds(th) ? th : { ...DEFAULT_THRESHOLDS };
  } catch {
    return { ...DEFAULT_THRESHOLDS };
  }
}

/** Yaroqsiz chegaralar saqlanmaydi (false qaytadi). */
export function saveThresholds(th: Thresholds): boolean {
  if (!validThresholds(th)) return false;
  try {
    window.localStorage.setItem(THRESHOLDS_KEY, JSON.stringify(th));
    return true;
  } catch {
    return false;
  }
}

function loadTransferred(): Set<string> {
  try {
    const raw = window.localStorage.getItem(TRANSFERRED_KEY);
    const list: unknown = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(list) ? list.filter((x): x is string => typeof x === "string") : []);
  } catch {
    return new Set();
  }
}

/** «assignment:{id}», «topic:{classId}:{scope}» yoki «avg:{classId}» — jurnalga ko'chirilganmi. */
export function isTransferred(key: string): boolean {
  return loadTransferred().has(key);
}

export function markTransferred(key: string, on: boolean): void {
  const set = loadTransferred();
  if (on) set.add(key);
  else set.delete(key);
  try {
    window.localStorage.setItem(TRANSFERRED_KEY, JSON.stringify([...set]));
  } catch {
    // saqlab bo'lmadi (maxfiy rejim) — belgi shu sessiyada ko'rinadi, xolos
  }
}

// ============================ Qatorlar ============================

export type GradeRow = {
  profileId: number;
  name: string;
  score: number | null;
  total: number | null;
  pct: number | null;
  grade: Grade | null;
};

/** Natija: yoki ball/jami (foiz hisoblanadi), yoki tayyor foiz; null — bajarmagan. */
export type PupilScore = { score: number; total: number } | { pct: number | null } | null;

export type NamedPupil = {
  profileId: number;
  firstName: string | null;
  lastName: string | null;
  displayName: string | null;
};

/**
 * Jurnal qatorlari: «Familiya Ism» tartibida (jurnaldagidek), familiya bo'yicha
 * saralangan. `scores` da yo'q yoki null bola — bajarmagan: ball ham, baho ham bo'sh.
 */
export function buildRows(
  pupils: NamedPupil[],
  scores: Map<number, PupilScore>,
  th: Thresholds = DEFAULT_THRESHOLDS,
): GradeRow[] {
  return pupils
    .map((p): GradeRow => {
      const s = scores.get(p.profileId) ?? null;
      let score: number | null = null;
      let total: number | null = null;
      let pct: number | null = null;
      if (s && "total" in s) {
        score = s.score;
        total = s.total;
        pct = s.total > 0 ? Math.round((s.score / s.total) * 100) : null;
      } else if (s && s.pct !== null && s.pct !== undefined) {
        pct = s.pct;
      }
      return { profileId: p.profileId, name: journalName(p), score, total, pct, grade: gradeFor(pct, th) };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * Mavzu bo'yicha har bir o'quvchining eng yaxshi foizi (B57: `TopicStat.perPupil`).
 * Maydon yo'q yoki bo'sh bo'lsa — null: «Jurnal» tugmasi yashiriladi.
 */
export function topicScores(topic: object): Map<number, PupilScore> | null {
  const list = (topic as { perPupil?: { profileId: number; bestPct: number }[] | null }).perPupil;
  if (!Array.isArray(list) || list.length === 0) return null;
  return new Map(list.map((x) => [x.profileId, { pct: x.bestPct }]));
}

// ============================ Matn va CSV ============================

const HEAD: Record<Lang, string[]> = {
  uz: ["Ism", "Ball", "Baho"],
  ru: ["Имя", "Балл", "Оценка"],
  en: ["Name", "Score", "Grade"],
};

/** «Ball» ustuni: 8/10, aks holda 80%, aks holda bo'sh. */
function scoreCell(r: GradeRow): string {
  if (r.score !== null && r.total !== null) return `${r.score}/${r.total}`;
  if (r.pct !== null) return `${r.pct}%`;
  return "";
}

/** Bufer uchun TSV: ustunlar \t bilan, qatorlar \r\n, BOM yo'q — Excel/Sheets/Kundalik ustunlarga bo'ladi. */
export function gradesTsv(rows: GradeRow[], lang: Lang = "uz"): string {
  // Taxallusni o'quvchining o'zi yozadi: «=HYPERLINK(...)» jadvalga formula bo'lib tushmasin (csvCell kabi)
  const clean = (s: string) => {
    const flat = s.replace(/[\t\r\n]+/g, " ").trimStart();
    return /^[=+\-@]/.test(flat) ? `'${flat}` : flat;
  };
  const head = HEAD[lang] ?? HEAD.uz;
  const lines = rows.map((r) => [clean(r.name), scoreCell(r), r.grade === null ? "" : String(r.grade)].join("\t"));
  return [head.join("\t"), ...lines].join("\r\n");
}

/** Fayl uchun CSV: pupilsCsv kabi — BOM va «;» (o'zbek/rus lokalidagi Excel uchun). */
export function gradesCsv(rows: GradeRow[], lang: Lang = "uz"): string {
  const head = HEAD[lang] ?? HEAD.uz;
  const lines = rows.map((r) => [r.name, scoreCell(r), r.grade ?? ""].map(csvCell).join(";"));
  return "﻿" + [head.map(csvCell).join(";"), ...lines].join("\r\n");
}

"use client";

import { useSyncExternalStore } from "react";
import { api } from "@/lib/api";
import { read, useResource } from "@/lib/cache";

/**
 * O'quvchining sinfi (B34): «Nechinchi sinfdasan?» savoliga javob.
 *
 * Sinf bitta raqam — shuning uchun ism yoki maktab so'ralmasdan ham bosh sahifa va
 * sinovlar bolaga mos davrni BIRINCHI qilib ko'rsata oladi. Qiymat qurilmada
 * (localStorage) turadi; ro'yxatdan o'tganda serverga ham yuboriladi.
 *
 * Sof mantiq ({@link orderErasForGrade}) alohida — vitest bilan tekshiriladi.
 */

export const GRADE_KEY = "tirik-sinf";

/** Onboardingdagi plitkalar; «Boshqa» — sinfsiz (null). */
export const GRADE_OPTIONS = [6, 7, 8, 9] as const;

/** `/api/eras/curriculum` qatori: sinf, chorak va shu chorakdagi davr kodlari. */
export type CurriculumRow = { grade: number; quarter: number; eras: string[] };

const GRADE_EVENT = "tirik-sinf";

function parseGrade(raw: string | null): number | null {
  if (raw === null) return null;
  const n = Number(raw);
  return Number.isInteger(n) && n >= 1 && n <= 11 ? n : null;
}

/** Saqlangan sinf; yo'q, buzuq yoki saqlash yopiq bo'lsa — null. */
export function getGrade(): number | null {
  if (typeof window === "undefined") return null;
  try {
    return parseGrade(window.localStorage.getItem(GRADE_KEY));
  } catch {
    return null;
  }
}

/** Sinfni eslab qoladi; null — o'chiradi («Boshqa»). */
export function setGrade(grade: number | null): void {
  if (typeof window === "undefined") return;
  try {
    if (grade === null || parseGrade(String(grade)) === null) {
      window.localStorage.removeItem(GRADE_KEY);
    } else {
      window.localStorage.setItem(GRADE_KEY, String(grade));
    }
  } catch {
    // saqlash yopiq — sinf shu sessiyada eslab qolinmaydi, ammo sayt ishlayveradi
  }
  window.dispatchEvent(new Event(GRADE_EVENT));
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener(GRADE_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(GRADE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

/** Sinf hook'i: serverda va gidratsiyada null, so'ng haqiqiy saqlangan qiymat. */
export function useGrade(): number | null {
  return useSyncExternalStore(subscribe, getGrade, () => null);
}

/**
 * Sinfning davr kodlari: choraklar tartibida, takrorlarsiz. Sinf jadvalda
 * bo'lmasa (6-sinf, «boshqa») — bo'sh ro'yxat.
 */
export function gradeEraCodes(rows: CurriculumRow[], grade: number | null): string[] {
  if (grade === null) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  [...rows]
    .filter((r) => r.grade === grade)
    .sort((a, b) => a.quarter - b.quarter)
    .forEach((r) =>
      r.eras.forEach((code) => {
        if (!seen.has(code)) {
          seen.add(code);
          out.push(code);
        }
      }),
    );
  return out;
}

/**
 * Davrlarni sinfga qarab tartiblaydi: sinfning davrlari birinchi (choraklar
 * tartibida), qolganlari avvalgi tartibda. Sinf noma'lum bo'lsa — ro'yxat o'zgarmaydi
 * (yangi massiv qaytadi, asl massivga tegilmaydi).
 */
export function orderErasForGrade<T extends { code: string }>(
  eras: T[],
  rows: CurriculumRow[],
  grade: number | null,
): T[] {
  const codes = gradeEraCodes(rows, grade);
  if (codes.length === 0) return [...eras];
  const rank = new Map(codes.map((code, i) => [code, i]));
  const mine = eras
    .filter((e) => rank.has(e.code))
    .sort((a, b) => (rank.get(a.code) ?? 0) - (rank.get(b.code) ?? 0));
  const rest = eras.filter((e) => !rank.has(e.code));
  return [...mine, ...rest];
}

/** Davr shu sinfniki mi (badge «Sening sinfing» uchun). */
export function isGradeEra(rows: CurriculumRow[], grade: number | null, code: string): boolean {
  return gradeEraCodes(rows, grade).includes(code);
}

const CURRICULUM_TTL_MS = 3_600_000;

/** Bo'sh jadval — yuklanguncha yoki xato bo'lganda BIR XIL havola (effekt bog'liqliklari uchun). */
export const EMPTY_CURRICULUM: CurriculumRow[] = [];

const loadCurriculum = () => api<CurriculumRow[]>("/api/eras/curriculum");

/** Jadval umumiy keshdan (`read("curriculum")`): sahifalar orasida qayta so'ralmaydi. */
export function fetchCurriculum(): Promise<CurriculumRow[]> {
  return read("curriculum", loadCurriculum, CURRICULUM_TTL_MS);
}

/** Jadval hook'i: yuklanguncha (yoki xato bo'lsa) bo'sh ro'yxat — tartib o'zgarmaydi. */
export function useCurriculum(): CurriculumRow[] {
  return useResource<CurriculumRow[]>("curriculum", loadCurriculum, { ttl: CURRICULUM_TTL_MS }).data ??
    EMPTY_CURRICULUM;
}

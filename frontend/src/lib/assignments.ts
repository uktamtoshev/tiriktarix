// O'qituvchi topshiriqlari (B27): o'quvchi kartasi va o'qituvchi paneli uchun umumiy sof yordamchilar.
//
// Bu yerda API/DOM yo'q — shu sabab o'quvchi kartasi lib/teacher.ts (u sessiya
// kalitlarini o'qiydi) ni tortmaydi va testlarda mock kerak emas.

import type { AssignmentKind, MyAssignment } from "@/lib/api";
import type { Texts } from "@/lib/lang";

/** Topshiriq turlari nomi — o'qituvchi paneli ham, o'quvchi kartasi ham shuni ishlatadi. */
export const ASSIGNMENT_KIND_LABEL: Texts<Record<AssignmentKind, string>> = {
  uz: {
    QUIZ_ERA: "Davr testi",
    QUIZ_HERO: "Ajdod testi",
    FILM: "Film",
    HERO_TALK: "Ajdod bilan suhbat",
    CARDS: "Flesh-kartalar",
    QUESTIONS: "Savollar ro'yxati",
  },
  ru: {
    QUIZ_ERA: "Тест по эпохе",
    QUIZ_HERO: "Тест о предке",
    FILM: "Фильм",
    HERO_TALK: "Беседа с предком",
    CARDS: "Флеш-карточки",
    QUESTIONS: "Список вопросов",
  },
};

/**
 * Muddatgacha necha kun qoldi: kalendar kunlari bo'yicha (soat hisobga olinmaydi).
 * 0 — bugun oxirgi kun, manfiy — muddat o'tgan. Yaroqsiz sana — 0.
 */
export function daysLeft(dueAt: string | Date, now: Date = new Date()): number {
  const due = new Date(dueAt);
  if (Number.isNaN(due.getTime())) return 0;
  const a = Date.UTC(due.getFullYear(), due.getMonth(), due.getDate());
  const b = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((a - b) / 86_400_000);
}

/** Bajarilgan topshiriq («Bajarildi ✓ +XP») shuncha kun ko'rinib turadi. */
export const DONE_VISIBLE_DAYS = 7;

/**
 * O'quvchi kartasida ko'rsatiladigan topshiriqlar: avval bajarilmaganlar —
 * muddati o'tganlari birinchi, so'ng muddati yaqinlari; keyin yaqinda
 * bajarilganlar (bonus ko'rinsin), eng yangisi birinchi. `limit` tagacha.
 */
export function selectAssignments(items: MyAssignment[], limit: number, now: Date = new Date()): MyAssignment[] {
  const time = (iso: string | null) => {
    const t = iso ? new Date(iso).getTime() : NaN;
    return Number.isNaN(t) ? 0 : t;
  };
  const open = items
    .filter((a) => a.status !== "DONE_THRESHOLD")
    .sort((a, b) => time(a.dueAt) - time(b.dueAt));
  const cutoff = now.getTime() - DONE_VISIBLE_DAYS * 86_400_000;
  const done = items
    .filter((a) => a.status === "DONE_THRESHOLD" && time(a.completedAt) >= cutoff)
    .sort((a, b) => time(b.completedAt) - time(a.completedAt));
  return [...open, ...done].slice(0, limit);
}

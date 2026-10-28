// O'qituvchi platformasi API mijozi (V320).
//
// Sessiya bolaning sessiyasidan ham, administratornikidan ham ALOHIDA
// saqlanadi: bir brauzerda uchala hisob ochiq turishi mumkin. Kirish oddiy
// /api/auth/login orqali, lekin rol TEACHER yoki ADMIN bo'lmasa — qabul
// qilinmaydi: bu platforma bolalar uchun emas.

import { API_URL, AuthResponse, ClassPupil, ClassReport, HeroTalk, TeacherClass, TopicStat, WeekActivity } from "@/lib/api";
import { currentLang, Lang, Texts } from "@/lib/lang";

const TOKEN_KEY = "tirik-tarix-teacher-token";
const NAME_KEY = "tirik-tarix-teacher-name";

export function getTeacherToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY);
}

export function getTeacherName(): string {
  if (typeof window === "undefined") return "";
  return localStorage.getItem(NAME_KEY) ?? "";
}

export function teacherLogout() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(NAME_KEY);
}

/** 401/403 — sessiya tugagan yoki rol yetmaydi: qayta kirish sahifasiga. */
export class TeacherApiError extends Error {
  constructor(
    message: string,
    readonly status: number
  ) {
    super(message);
  }

  get unauthorized() {
    return this.status === 401 || this.status === 403;
  }
}

export async function teacherApi<T>(path: string, init?: RequestInit): Promise<T> {
  const token = getTeacherToken();
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init?.headers,
    },
  });
  if (!res.ok) {
    let message = currentLang() === "ru" ? `Ошибка: ${res.status}` : `Xato: ${res.status}`;
    try {
      const body = await res.json();
      if (body?.message) message = body.message;
    } catch {
      // javob JSON emas
    }
    throw new TeacherApiError(message, res.status);
  }
  if (res.status === 204) return undefined as T;
  const text = await res.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

export async function teacherLogin(username: string, password: string): Promise<AuthResponse> {
  const auth = await teacherApi<AuthResponse>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ username, password }),
  });
  if (auth.role !== "TEACHER" && auth.role !== "ADMIN") {
    throw new TeacherApiError(
      currentLang() === "ru"
        ? "Этот аккаунт не учительский. Доступ учителя выдаёт методист."
        : "Bu hisob o'qituvchi emas. O'qituvchi ruxsatini metodistdan so'rang.",
      403,
    );
  }
  if (auth.token) {
    localStorage.setItem(TOKEN_KEY, auth.token);
    localStorage.setItem(NAME_KEY, auth.username ?? username);
  }
  return auth;
}

// ============================ Turlar ============================

export type QuizRow = { at: string; scopeLabel: string; scopeLabelRu?: string | null; score: number; total: number; xp: number };
export type FilmRow = { titleUz: string; titleRu?: string | null; startedAt: string; completedAt: string | null };
export type Achievement = {
  code: string; titleUz: string; descriptionUz: string; emoji: string;
  earned: boolean; progress: number; target: number;
  titleRu?: string | null; descriptionRu?: string | null;
};

// ============================ Til ============================

/** Ruscha matn bo'lsa va til «RU» — ruschasi, aks holda o'zbekcha asl (V335). */
export function inLang(ruText: string | null | undefined, uzText: string, lang: Lang): string {
  return lang === "ru" && ruText ? ruText : uzText;
}

/** Ruscha ko'plik: 1 тест, 2 теста, 5 тестов. */
export function ruPlural(n: number, one: string, few: string, many: string): string {
  const a = Math.abs(n) % 100;
  const b = a % 10;
  if (a > 10 && a < 20) return many;
  if (b > 1 && b < 5) return few;
  if (b === 1) return one;
  return many;
}
export type PupilDetail = {
  pupil: ClassPupil;
  schoolUz: string | null;
  classroomName: string;
  classroomId: number;
  /** Sinfdagi o'rni jami XP bo'yicha, 1 dan boshlab. */
  classRank: number;
  classSize: number;
  xpIntoLevel: number;
  xpForNext: number;
  weeks: WeekActivity[];
  quizzes: QuizRow[];
  heroes: HeroTalk[];
  achievements: Achievement[];
  films: FilmRow[];
};

export type { ClassPupil, ClassReport, HeroTalk, TeacherClass, TopicStat, WeekActivity };

// ============================ Umumiy statistika ============================

/** Bitta sinfning qisqa ko'rsatkichlari — sinflarni yonma-yon solishtirish uchun. */
export type ClassSummary = {
  id: number;
  code: string;
  nameUz: string;
  schoolUz: string | null;
  pupils: number;
  activeWeek: number;
  quizzesWeek: number;
  chatsWeek: number;
  xpWeek: number;
  avgScorePct: number | null;
};

/** Barcha sinflar ichidagi eng faol bola — qaysi sinfdanligi bilan. */
export type TopPupil = Pick<ClassPupil, "profileId" | "displayName" | "firstName" | "lastName" | "xp" | "xpWeek" | "level" | "rankUz" | "rankRu" | "streakDays" | "avatar"> & {
  classroomId: number;
  classroomName: string;
};

export type TeacherOverview = {
  classes: number;
  pupils: number;
  activeWeek: number;
  idleWeek: number;
  quizzesWeek: number;
  chatsWeek: number;
  xpWeek: number;
  avgScorePct: number | null;
  quizzesTotal: number;
  chatsTotal: number;
  perClass: ClassSummary[];
  weeks: WeekActivity[];
  topics: TopicStat[];
  topWeek: TopPupil[];
  topAll: TopPupil[];
  heroes: HeroTalk[];
};

/** Ism (yoki taxallus) — sinf nomisiz; umumiy ro'yxatda sinf alohida ustunda. */
export function topPupilName(p: TopPupil): string {
  const real = [p.firstName, p.lastName].filter(Boolean).join(" ");
  return real || p.displayName?.trim() || `#${p.profileId}`;
}

/** «2026-09-19T10:12:00+05:00» → «19.09.2026». */
export function fmtDate(iso: string | null | undefined, lang: Lang = "uz"): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(lang === "ru" ? "ru-RU" : "uz-UZ", { day: "2-digit", month: "2-digit", year: "numeric" });
}

/** To'liq ism (taxallus) — o'qituvchi bolani haqiqiy ismidan taniydi. */
export function pupilName(p: ClassPupil): string {
  const real = [p.firstName, p.lastName].filter(Boolean).join(" ");
  const nick = p.displayName?.trim();
  if (real && nick) return `${real} (${nick})`;
  return real || nick || `#${p.profileId}`;
}

// ============================ Sinf reytingi ============================

/** Reyting davri: hafta va oy — sinovlardan olingan XP, «hammasi» — jami XP. */
export type Period = "WEEK" | "MONTH" | "ALL";

export const PERIODS: Period[] = ["WEEK", "MONTH", "ALL"];

export const PERIOD_LABEL: Texts<Record<Period, string>> = {
  uz: { WEEK: "Hafta", MONTH: "Oy", ALL: "Hammasi" },
  ru: { WEEK: "Неделя", MONTH: "Месяц", ALL: "Всё время" },
};

export function xpFor(p: ClassPupil, period: Period): number {
  if (period === "WEEK") return p.xpWeek;
  if (period === "MONTH") return p.xpMonth;
  return p.xp;
}

/**
 * Sinf reytingi: davr XP si bo'yicha kamayish tartibida, teng bo'lsa jami XP,
 * so'ng ism. Hafta/oy kesimida XP olmaganlar chiqarilmaydi — bo'sh qatorlar
 * ro'yxatni cho'zib, yutganlarni ko'mib yuboradi. «Hammasi»da hamma bor:
 * o'qituvchi 0 XP li bolani ham ko'rishi kerak.
 */
export function rankPupils(pupils: ClassPupil[], period: Period): ClassPupil[] {
  return pupils
    .filter((p) => period === "ALL" || xpFor(p, period) > 0)
    .sort((a, b) => xpFor(b, period) - xpFor(a, period) || b.xp - a.xp || pupilName(a).localeCompare(pupilName(b)));
}

/** Sinf o'rtacha natijasi — test yechgan bolalar bo'yicha; hech kim yechmagan bo'lsa null. */
export function classAverage(pupils: ClassPupil[]): number | null {
  const scored = pupils.map((p) => p.avgScorePct).filter((v): v is number => v !== null);
  if (scored.length === 0) return null;
  return Math.round(scored.reduce((s, v) => s + v, 0) / scored.length);
}

/** Oxirgi 7 kunda hech narsa qilmagan bola. */
export function isIdle(p: ClassPupil): boolean {
  return p.quizzesWeek + p.chatsWeek === 0;
}

/**
 * Jadvalni CSV ga (Excel uchun BOM va «;» ajratuvchi — o'zbek/rus lokalida
 * Excel vergulni ustun ajratuvchi deb tushunmaydi). Matnlar qo'shtirnoqda.
 */
const CSV_HEAD: Texts<string[]> = {
  uz: ["Ism", "Familiya", "Taxallus", "Daraja", "Unvon", "XP", "XP (hafta)", "XP (oy)", "Seriya (kun)",
    "Testlar", "Testlar (hafta)", "O'rtacha %", "Xatosiz testlar", "Suhbatlar", "Ajdodlar", "Filmlar", "Yutuqlar", "Oxirgi faollik"],
  ru: ["Имя", "Фамилия", "Ник", "Уровень", "Звание", "XP", "XP (неделя)", "XP (месяц)", "Серия (дней)",
    "Тесты", "Тесты (неделя)", "Средний %", "Тесты без ошибок", "Беседы", "Предки", "Фильмы", "Достижения", "Последняя активность"],
};

export function pupilsCsv(pupils: ClassPupil[], lang: Lang = "uz"): string {
  const q = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const head = CSV_HEAD[lang] ?? CSV_HEAD.uz;
  const rows = pupils.map((p) => [p.firstName, p.lastName, p.displayName, p.level, inLang(p.rankRu, p.rankUz, lang), p.xp, p.xpWeek, p.xpMonth,
    p.streakDays, p.quizzesTotal, p.quizzesWeek, p.avgScorePct ?? "", p.perfectQuizzes, p.chatsTotal, p.heroesTalked,
    p.filmsCompleted, `${p.achievementsEarned}/${p.achievementsTotal}`, p.lastActiveDate ?? ""].map(q).join(";"));
  return "\ufeff" + [head.map(q).join(";"), ...rows].join("\r\n");
}

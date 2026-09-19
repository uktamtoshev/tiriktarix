// O'qituvchi platformasi API mijozi (V320).
//
// Sessiya bolaning sessiyasidan ham, administratornikidan ham ALOHIDA
// saqlanadi: bir brauzerda uchala hisob ochiq turishi mumkin. Kirish oddiy
// /api/auth/login orqali, lekin rol TEACHER yoki ADMIN bo'lmasa — qabul
// qilinmaydi: bu platforma bolalar uchun emas.

import { API_URL, AuthResponse, ClassPupil, ClassReport, TeacherClass } from "@/lib/api";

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
    let message = `Xato: ${res.status}`;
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
      "Bu hisob o'qituvchi emas. O'qituvchi ruxsatini metodistdan so'rang.",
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

export type WeekActivity = { weeksAgo: number; quizzes: number; chats: number; xp: number };
export type QuizRow = { at: string; scopeLabel: string; score: number; total: number; xp: number };
export type HeroTalk = { slug: string | null; nameUz: string; conversations: number; last: string | null };
export type FilmRow = { titleUz: string; startedAt: string; completedAt: string | null };
export type Achievement = {
  code: string; titleUz: string; descriptionUz: string; emoji: string;
  earned: boolean; progress: number; target: number;
};
export type PupilDetail = {
  pupil: ClassPupil;
  schoolUz: string | null;
  classroomName: string;
  classroomId: number;
  weeks: WeekActivity[];
  quizzes: QuizRow[];
  heroes: HeroTalk[];
  achievements: Achievement[];
  films: FilmRow[];
};

export type { ClassPupil, ClassReport, TeacherClass };

/** «2026-09-19T10:12:00+05:00» → «19.09.2026». */
export function fmtDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("uz-UZ", { day: "2-digit", month: "2-digit", year: "numeric" });
}

/** To'liq ism (taxallus) — o'qituvchi bolani haqiqiy ismidan taniydi. */
export function pupilName(p: ClassPupil): string {
  const real = [p.firstName, p.lastName].filter(Boolean).join(" ");
  return real ? `${real} (${p.displayName})` : p.displayName;
}

// O'qituvchi platformasi API mijozi (V320).
//
// Sessiya bolaning sessiyasidan ham, administratornikidan ham ALOHIDA
// saqlanadi: bir brauzerda uchala hisob ochiq turishi mumkin. Kirish oddiy
// /api/auth/login orqali, lekin rol TEACHER yoki ADMIN bo'lmasa — qabul
// qilinmaydi: bu platforma bolalar uchun emas.

import { API_URL, AssignmentKind, AssignmentStatus, AuthResponse, ClassPupil, ClassReport, getRole, getToken, HeroTalk, jsonHeaders, logout, PupilTopicScore, QuestionStat, Role, TEACHER_NAME_KEY, TEACHER_TOKEN_KEY, TeacherClass, TopicStat, WeekActivity } from "@/lib/api";
import { currentLang, Lang, Texts } from "@/lib/lang";
import { suggestUsername } from "@/lib/username";
import { gameHref, type GameKind } from "@/lib/games";
import { printHref } from "@/lib/print";
import { gameScope, parseGameScope } from "@/lib/assignments";

const TOKEN_KEY = TEACHER_TOKEN_KEY;
const NAME_KEY = TEACHER_NAME_KEY;

export function getTeacherToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY);
}

export function getTeacherName(): string {
  if (typeof window === "undefined") return "";
  return localStorage.getItem(NAME_KEY) ?? "";
}

/** Faqat panel sessiyasi o'chadi — saytdagi (bola) sessiyasiga tegilmaydi. */
export function teacherLogout() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(NAME_KEY);
}

/**
 * Paneldan chiqish. Panel sayt tokenini «qarz olgan» bo'lsa (B51), faqat
 * panel kalitini o'chirish yetmaydi: /oqituvchi/kirish sayt sessiyasini darrov
 * qayta qarz olib, panel ochilib qolardi. Shuning uchun bu holda sayt sessiyasi
 * ham yopiladi. Alohida kirilgan panel sessiyasida saytdagi bola sessiyasiga
 * tegilmaydi.
 */
export function teacherSignOut() {
  const own = getTeacherToken();
  const borrowed = !!own && own === getToken();
  teacherLogout();
  if (borrowed) logout();
}

/**
 * Sayt sessiyasini panelga «qarz olish» (B51).
 *
 * O'qituvchi saytga o'z hisobi bilan kirgan bo'lsa, panelga qayta login
 * qilmaydi: sayt tokeni TEACHER/ADMIN rolini JWT ichida olib yuradi va server
 * uni /api/teacher/** ga qo'yadi. Panel tokeni allaqachon bor bo'lsa — hech
 * narsa o'zgarmaydi (false). Ism keyin fetchTeacherName() bilan olinadi.
 */
export function adoptSiteSession(): boolean {
  if (typeof window === "undefined") return false;
  if (getTeacherToken()) return false;
  const siteToken = getToken();
  if (!siteToken) return false;
  const role = getRole();
  if (role !== "TEACHER" && role !== "ADMIN") return false;
  localStorage.setItem(TOKEN_KEY, siteToken);
  return true;
}

/**
 * Panel sarlavhasi uchun ism — qarz olingan token bilan /api/auth/me dan.
 * ADMIN da o'quvchi profili yo'q (404) — bo'sh qaytadi, hech narsa yozilmaydi.
 */
export async function fetchTeacherName(): Promise<string> {
  try {
    const me = await teacherApi<AuthResponse>("/api/auth/me");
    const name = me.username ?? "";
    if (name) localStorage.setItem(NAME_KEY, name);
    return name;
  } catch {
    return "";
  }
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
    // Content-Type faqat tana bo'lganda (api.ts jsonHeaders): GET lar preflight'siz ketadi
    headers: jsonHeaders(init, token ? { Authorization: `Bearer ${token}` } : undefined),
  });
  if (!res.ok) {
    const cl = currentLang();
    let message = cl === "ru" ? `Ошибка: ${res.status}` : cl === "en" ? `Error: ${res.status}` : `Xato: ${res.status}`;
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

/** Panelga kirgan hisob — faqat sarlavhaga kerak bo'lgan qismi. */
export type TeacherSession = { username: string; role: Role };

/** /api/admin/auth/login javobi (AdminAuthController.LoginResponse). */
type AdminLoginResponse = { token: string | null; username: string; role: string };

/**
 * Rol TEACHER bo'lmagan hisob uchun xabar: ariza bergan o'qituvchiga uning arizasi
 * holati aytiladi (ariza yo'q hisobga — umumiy matn).
 */
export function notTeacherMessage(teacherStatus: string | null | undefined, lang: Lang): string {
  const ru = lang === "ru";
  if (lang === "en") {
    if (teacherStatus === "PENDING") {
      return "Your application is still under review. The status is visible on the site's \"Profile\" page; once the methodologist confirms access, the panel will open.";
    }
    if (teacherStatus === "REJECTED") {
      return "The application was rejected. If this is a mistake, contact the methodologist (the contact is on the \"Profile\" page).";
    }
    return "This account is not a teacher account. Teacher access is granted by the methodologist.";
  }
  if (teacherStatus === "PENDING") {
    return ru
      ? "Ваша заявка ещё рассматривается. Статус виден на странице «Профиль» сайта; когда методист подтвердит доступ, панель откроется."
      : "Arizangiz hali ko'rib chiqilmoqda. Holatini saytdagi «Profil» sahifasida ko'rasiz; metodist tasdiqlagach, panel ochiladi.";
  }
  if (teacherStatus === "REJECTED") {
    return ru
      ? "Заявка отклонена. Если это ошибка, свяжитесь с методистом (контакт указан на странице «Профиль»)."
      : "Ariza rad etilgan. Agar xato bo'lsa, metodist bilan bog'laning (aloqa «Profil» sahifasida ko'rsatilgan).";
  }
  return ru
    ? "Этот аккаунт не учительский. Доступ учителя выдаёт методист."
    : "Bu hisob o'qituvchi emas. O'qituvchi ruxsatini metodistdan so'rang.";
}

/**
 * Panelga kirish. Oddiy /api/auth/login orqali; administrator uchun server u
 * yerda 403 qaytaradi («Bu hisob boshqaruv paneli uchun») — unda o'sha
 * ma'lumotlar bilan /api/admin/auth/login sinab ko'riladi (B51): server
 * ADMIN ni /api/teacher/** ga qo'yadi, demak panel unga ham ochiq.
 */
export async function teacherLogin(username: string, password: string): Promise<TeacherSession> {
  const body = JSON.stringify({ username, password });
  let auth: AuthResponse;
  try {
    auth = await teacherApi<AuthResponse>("/api/auth/login", { method: "POST", body });
  } catch (err) {
    if (!(err instanceof TeacherApiError) || err.status !== 403) throw err;
    let admin: AdminLoginResponse;
    try {
      admin = await teacherApi<AdminLoginResponse>("/api/admin/auth/login", { method: "POST", body });
    } catch {
      // Admin ham emas — asl xabar («boshqaruv paneli uchun») ko'rsatiladi
      throw err;
    }
    if (admin.role !== "ADMIN" || !admin.token) throw err;
    localStorage.setItem(TOKEN_KEY, admin.token);
    localStorage.setItem(NAME_KEY, admin.username || username);
    return { username: admin.username || username, role: "ADMIN" };
  }
  if (auth.role !== "TEACHER" && auth.role !== "ADMIN") {
    throw new TeacherApiError(notTeacherMessage(auth.teacherStatus, currentLang()), 403);
  }
  const name = auth.username ?? username;
  if (auth.token) {
    localStorage.setItem(TOKEN_KEY, auth.token);
    localStorage.setItem(NAME_KEY, name);
  }
  return { username: name, role: auth.role };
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

/**
 * Xato matni foydalanuvchiga: server xabarlari o'zbekcha, shuning uchun ruscha interfeysda
 * ular ko'rsatilmaydi (o'rniga o'z ruscha matni). O'zbekchada server xabari (aniqroq) ustun.
 */
export function errorText(e: unknown, fallback: string, lang: Lang): string {
  return lang === "uz" && e instanceof Error && e.message ? e.message : fallback;
}

/** Ruscha ko'plik (asl joyi lib/lang.tsx): eski importlar buzilmasin. */
export { ruPlural } from "@/lib/lang";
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
  /** Xatolar (B57): har savol bo'yicha eng oxirgisi, yangilari birinchi; eski serverda yo'q. */
  mistakes?: MistakeRow[];
};

/** O'quvchining xatosi (server: `QuestionReport.MistakeRow`). `fixed` — keyin to'g'ri javob bergan. */
export type MistakeRow = {
  questionId: number;
  questionUz: string;
  questionRu: string | null;
  chosen: string;
  chosenRu: string | null;
  correct: string;
  correctRu: string | null;
  factCardId: number | null;
  at: string | null;
  fixed: boolean;
};

export type { ClassPupil, ClassReport, HeroTalk, PupilTopicScore, QuestionStat, TeacherClass, TopicStat, WeekActivity };
// Qo'ng'iroqcha (B29): o'qituvchi va o'quvchi bir xil turdan foydalanadi
export type { NotificationFeed, NotificationItem } from "@/lib/api";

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
  return d.toLocaleDateString(lang === "ru" ? "ru-RU" : lang === "en" ? "en-GB" : "uz-UZ", { day: "2-digit", month: "2-digit", year: "numeric" });
}

/** To'liq ism (taxallus) — o'qituvchi bolani haqiqiy ismidan taniydi. */
export function pupilName(p: ClassPupil): string {
  const real = [p.firstName, p.lastName].filter(Boolean).join(" ");
  const nick = p.displayName?.trim();
  if (real && nick) return `${real} (${nick})`;
  return real || nick || `#${p.profileId}`;
}

/** Qisqa ism: haqiqiy ism-familiya yoki taxallus (qavssiz) — proyektor/podium kabi tor joylar uchun. */
export function pupilShortName(p: ClassPupil): string {
  const real = [p.firstName, p.lastName].filter(Boolean).join(" ");
  return real || p.displayName?.trim() || `#${p.profileId}`;
}

/**
 * Jurnal tartibidagi ism: «Familiya Ism» (B79). Haqiqiy ism-familiya bo'lmasa —
 * taxallus, u ham bo'lmasa — #id.
 */
export function journalName(p: { profileId: number; firstName: string | null; lastName: string | null; displayName: string | null }): string {
  const real = [p.lastName, p.firstName].map((s) => s?.trim()).filter(Boolean).join(" ");
  return real || p.displayName?.trim() || `#${p.profileId}`;
}

// ============================ Sinf reytingi ============================

/** Reyting davri: hafta va oy — sinovlardan olingan XP, «hammasi» — jami XP. */
export type Period = "WEEK" | "MONTH" | "ALL";

export const PERIODS: Period[] = ["WEEK", "MONTH", "ALL"];

export const PERIOD_LABEL: Texts<Record<Period, string>> = {
  uz: { WEEK: "Hafta", MONTH: "Oy", ALL: "Hammasi" },
  ru: { WEEK: "Неделя", MONTH: "Месяц", ALL: "Всё время" },
  en: { WEEK: "Week", MONTH: "Month", ALL: "All time" },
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
 * CSV katagi: qo'shtirnoq ekranlanadi; matn =, +, -, @, TAB yoki CR bilan boshlansa
 * oldiga apostrof qo'yiladi — Excel/Sheets uni formula deb bajarmasin (taxallusni
 * o'quvchining o'zi yozadi: «=HYPERLINK(...)»). Raqamlarga tegilmaydi.
 */
export function csvCell(v: unknown): string {
  let text = String(v ?? "");
  if (typeof v !== "number" && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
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
  en: ["First name", "Last name", "Nickname", "Level", "Rank", "XP", "XP (week)", "XP (month)", "Streak (days)",
    "Quizzes", "Quizzes (week)", "Average %", "Quizzes with no mistakes", "Chats", "Ancestors", "Films", "Achievements", "Last activity"],
};

export function pupilsCsv(pupils: ClassPupil[], lang: Lang = "uz"): string {
  const q = csvCell;
  const head = CSV_HEAD[lang] ?? CSV_HEAD.uz;
  const rows = pupils.map((p) => [p.firstName, p.lastName, p.displayName, p.level, inLang(p.rankRu, p.rankUz, lang), p.xp, p.xpWeek, p.xpMonth,
    p.streakDays, p.quizzesTotal, p.quizzesWeek, p.avgScorePct ?? "", p.perfectQuizzes, p.chatsTotal, p.heroesTalked,
    p.filmsCompleted, `${p.achievementsEarned}/${p.achievementsTotal}`, p.lastActiveDate ?? ""].map(q).join(";"));
  return "\ufeff" + [head.map(q).join(";"), ...rows].join("\r\n");
}

// ============================ O'quvchilarni ommaviy qo'shish (B53) ============================

/** Serverdagi `PupilProvisioningService` yozuvlari bilan bir xil. */
export type PupilInput = {
  firstName: string;
  lastName: string;
  /** Matn maydonidagi ASL qator raqami (1 dan) — server «o'tkazib yuborildi» ro'yxatida shuni qaytaradi. */
  line?: number;
};
export type Credential = { profileId: number; firstName: string; lastName: string; username: string; password: string };
/** `code` — mashina kodi (uz/ru matnni mijoz tanlaydi); `reason` — zaxira o'zbekcha matn. */
export type SkipCode = "BAD_NAME" | "DUPLICATE_IN_LIST" | "ALREADY_IN_CLASS";
export type Skipped = { line: number; firstName: string; lastName: string; code?: SkipCode | string; reason: string };
export type BulkResult = { created: Credential[]; skipped: Skipped[] };
export type PupilLogin = {
  profileId: number;
  firstName: string;
  lastName: string;
  displayName: string | null;
  username: string;
  nicknameChosen: boolean;
};

/** Server bir so'rovda shuncha qatorni qabul qiladi (`PupilProvisioningService.MAX_BULK`). */
export const MAX_BULK_PUPILS = 60;

/**
 * «Ism Familiya» ro'yxatini qatorlarga ajratish. Ajratuvchi: bo'sh joy, «,» yoki
 * «;» — birinchi so'z ism, qolgani familiya («Ali Valiyev Karimovich» → familiya
 * «Valiyev Karimovich»). Boshidagi raqam («1.», «2)») tashlanadi — o'qituvchi
 * raqamlangan ro'yxatni ham tashlay oladi. Bo'sh qatorlar o'tkazib yuboriladi;
 * bir so'zli qator `bad` ga tushadi (qator raqami 1 dan, bo'sh qatorlar bilan).
 * `ok` dagi har yozuvda ham asl qator raqami (`line`) bor — server uni javobda qaytaradi.
 */
export function parsePupilLines(text: string): { ok: PupilInput[]; bad: { line: number; text: string }[] } {
  const ok: PupilInput[] = [];
  const bad: { line: number; text: string }[] = [];
  text.split(/\r?\n/).forEach((raw, i) => {
    const line = raw.trim();
    if (!line) return;
    const words = line
      .replace(/^\d+\s*[.)]\s*/, "")
      .split(/[\s,;]+/)
      .filter(Boolean);
    if (words.length < 2) {
      bad.push({ line: i + 1, text: line });
      return;
    }
    ok.push({ firstName: words[0], lastName: words.slice(1).join(" "), line: i + 1 });
  });
  return { ok, bad };
}

/**
 * Taxminiy login — ko'rsatma uchun (haqiqiyini server beradi: band bo'lsa
 * «2», «3» qo'shiladi). Qoida serverdagi `baseUsername` bilan bir xil.
 */
export function previewUsername(first: string, last: string): string {
  let base = `${suggestUsername(first)}_${suggestUsername(last)}`.slice(0, 20);
  while (base.length < 3) base += "_o";
  return base;
}

/**
 * Yaratishdan keyin matn maydonida nima qoladi: o'tkazib yuborilgan va yaroqsiz
 * qatorlar (o'qituvchi tuzatib qayta yuborsin); yaratilganlar va bo'sh qatorlar tushadi.
 */
export function remainingText(text: string, skippedLines: number[], badLines: number[]): string {
  const keep = new Set([...skippedLines, ...badLines]);
  return text
    .split(/\r?\n/)
    .filter((raw, i) => raw.trim() !== "" && keep.has(i + 1))
    .join("\n");
}

export const bulkCreatePupils = (classId: number | string, pupils: PupilInput[]) =>
  teacherApi<BulkResult>(`/api/teacher/classes/${classId}/pupils/bulk`, {
    method: "POST",
    body: JSON.stringify({ pupils }),
  });

export const resetPupilPassword = (classId: number | string, profileId: number) =>
  teacherApi<Credential>(`/api/teacher/classes/${classId}/pupils/${profileId}/password`, { method: "POST" });

export const fetchPupilLogins = (classId: number | string) =>
  teacherApi<PupilLogin[]>(`/api/teacher/classes/${classId}/pupils/logins`);

const CARD_TEXT: Texts<{ site: string; login: string; password: string; code: string }> = {
  uz: { site: "Sayt", login: "Login", password: "Parol", code: "Sinf kodi" },
  ru: { site: "Сайт", login: "Логин", password: "Пароль", code: "Код класса" },
  en: { site: "Site", login: "Login", password: "Password", code: "Class code" },
};

/** Bitta kartochka matni — «Nusxa olish» tugmasi uchun. */
export function loginCardText(c: Credential, code: string, lang: Lang = "uz", siteUrl = "https://tiriktarix.uz"): string {
  const l = CARD_TEXT[lang] ?? CARD_TEXT.uz;
  return [
    `${c.firstName} ${c.lastName}`,
    `${l.site}: ${siteUrl.replace(/^https?:\/\//, "")}`,
    `${l.login}: ${c.username}`,
    `${l.password}: ${c.password}`,
    `${l.code}: ${code}`,
  ].join("\n");
}

// ============================ Topshiriqlar (B27) ============================

export type { AssignmentKind, AssignmentStatus };
export { ASSIGNMENT_KIND_LABEL, daysLeft } from "@/lib/assignments";

/** Sinf ro'yxatidagi topshiriq (server: `AssignmentService.AssignmentView`). */
export type AssignmentView = {
  id: number;
  kind: AssignmentKind;
  /** quiz_results dagi kabi: era:{code}, hero:{slug}, film:{id}. */
  scope: string;
  titleUz: string;
  titleRu: string | null;
  dueAt: string;
  minScore: number | null;
  attempts: number | null;
  bonusXp: number;
  createdAt: string;
  closedAt: string | null;
  /** Nishonga olingan bolalar soni; null — butun sinf. */
  targets: number | null;
  /** Biror narsa qilganlar (chegaradan o'tgan yoki o'tmagan). */
  done: number;
  doneWithThreshold: number;
  notStarted: number;
  total: number;
  /** Kirishsiz qisqa havola kodi (B77), masalan K7P3; eski serverda yo'q. */
  guestCode?: string | null;
  /** O'yin-topshiriq maqsadi (B90): jami ball; boshqa turlarda null. */
  goalPoints?: number | null;
  /** Halol nazorat (B91): javoblar muddatdan keyin / har kimga o'z varianti; eski serverda yo'q. */
  revealAfterDue?: boolean;
  perPupilVariant?: boolean;
  /** «O'z varianti» bo'lsa — mavzu pulidagi savollar soni; aks holda null. */
  variantPool?: number | null;
};

export type GridRow = {
  profileId: number;
  displayName: string | null;
  firstName: string | null;
  lastName: string | null;
  status: AssignmentStatus;
  bestScorePct: number | null;
  attempts: number;
  completedAt: string | null;
  late: boolean;
  /** O'yin-topshiriq (B90): yig'ilgan ballar; boshqa turlarda null. */
  points?: number | null;
};

export type AssignmentGrid = { assignment: AssignmentView; rows: GridRow[] };

export type CreateAssignmentInput = {
  kind: AssignmentKind;
  scope: string;
  titleUz?: string;
  dueAt: string;
  minScore?: number | null;
  attempts?: number | null;
  /** Bo'sh yoki yo'q — butun sinf. */
  profileIds?: number[];
  /** O'yin-topshiriq (B90): maqsad — jami ball (1..200); faqat GAME. */
  goalPoints?: number | null;
  /** Halol nazorat (B91): faqat QUIZ_ERA / QUIZ_HERO. */
  revealAfterDue?: boolean;
  perPupilVariant?: boolean;
};

export const fetchAssignments = (classId: number | string) =>
  teacherApi<AssignmentView[]>(`/api/teacher/classes/${classId}/assignments`);

export const createAssignment = (classId: number | string, input: CreateAssignmentInput) =>
  teacherApi<AssignmentView>(`/api/teacher/classes/${classId}/assignments`, {
    method: "POST",
    body: JSON.stringify(input),
  });

export const fetchAssignmentGrid = (assignmentId: number) =>
  teacherApi<AssignmentGrid>(`/api/teacher/assignments/${assignmentId}`);

export const extendAssignment = (assignmentId: number, dueAt: string) =>
  teacherApi<AssignmentView>(`/api/teacher/assignments/${assignmentId}`, {
    method: "PATCH",
    body: JSON.stringify({ dueAt }),
  });

export const closeAssignment = (assignmentId: number) =>
  teacherApi<void>(`/api/teacher/assignments/${assignmentId}/close`, { method: "POST" });

/** Halol nazorat (B91): mavzu pulidagi savollar soni — «o'z varianti» mumkinmi. */
export const fetchVariantPool = (scope: string) =>
  teacherApi<{ pool: number; size: number; min: number }>(
    `/api/teacher/assignments/pool?scope=${encodeURIComponent(scope)}`,
  );

// ===================== Kirishsiz havola (B77) =====================

/** Havola orqali yechgan mehmon (server: `GuestAssignmentService.GuestRow`). */
export type GuestResult = {
  id: number;
  displayName: string;
  score: number;
  total: number;
  xpEarned: number;
  at: string;
  /** Ro'yxatdagi bolaga bog'langan bo'lsa — uning profil id si. */
  attachedProfileId: number | null;
  attachedName: string | null;
};

export type AttachResult = { attachedProfileId: number; counted: boolean };

/** Ommaviy domen; mahalliy ishlab chiqishda sahifaning o'z manzili olinadi. */
export const PUBLIC_ORIGIN = "https://tiriktarix.uz";

/** Mahalliy tarmoq nomi (localhost, 127.0.0.1, *.localhost) — havola o'sha manzilda ochiladi. */
function isLocalHost(origin: string): boolean {
  try {
    const host = new URL(origin).hostname;
    return host === "localhost" || host === "127.0.0.1" || host === "[::1]" || host.endsWith(".localhost");
  } catch {
    return false;
  }
}

/**
 * Kirishsiz havola: ishlab chiqarishda `https://tiriktarix.uz/v/K7P3`, mahalliy
 * serverda (`localhost`) — `${origin}/v/K7P3`, shunda o'qituvchi havolani sinab ko'ra oladi.
 */
export function guestUrl(code: string, origin?: string): string {
  const here = origin ?? (typeof window === "undefined" ? "" : window.location.origin);
  const base = here && isLocalHost(here) ? here : PUBLIC_ORIGIN;
  return `${base}/v/${encodeURIComponent(code)}`;
}

/**
 * Havola orqali yechish mumkin bo'lgan turlar (suhbat, kartalar va o'yin — yo'q).
 * Halol nazorat (B91, `honest`) ham yo'q: mehmonda variant uchun profil yo'q, /v/ esa javobni darrov ko'rsatadi.
 */
export const isGuestSolvable = (kind: AssignmentKind, honest = false): boolean =>
  kind !== "HERO_TALK" && kind !== "CARDS" && kind !== "GAME" && !honest;

/** Mehmon ismi qoidasi (server bilan bir xil): 2–40 belgi, harf bilan, @ va faqat raqam yo'q. */
const GUEST_NAME = /^[\p{L}\p{N}][\p{L}\p{N}'’‘ʻʼ`\- ]{1,39}$/u;

export function guestNameOk(raw: string): boolean {
  const name = raw.trim().replace(/\s+/g, " ");
  return GUEST_NAME.test(name) && /\p{L}/u.test(name);
}

export const fetchGuestResults = (assignmentId: number) =>
  teacherApi<GuestResult[]>(`/api/teacher/assignments/${assignmentId}/guests`);

/** Keraksiz mehmon qatorini o'chirish; begona topshiriq yoki qator — 404. */
export const removeGuestResult = (assignmentId: number, guestId: number) =>
  teacherApi<void>(`/api/teacher/assignments/${assignmentId}/guests/${guestId}`, { method: "DELETE" });

/** Mehmon natijasini ro'yxatdagi bolaga bog'lash; boshqa sinf bolasi — 404, allaqachon bog'langan — 409. */
export const attachGuestResult = (assignmentId: number, guestId: number, profileId: number) =>
  teacherApi<AttachResult>(`/api/teacher/assignments/${assignmentId}/guests/${guestId}/attach`, {
    method: "POST",
    body: JSON.stringify({ profileId }),
  });

/** Panelning «Diqqat talab» qatori uchun ochiq topshiriqning qisqa ko'rinishi (B55). */
export type AssignmentSummary = {
  id: number;
  classroomId: number;
  titleUz: string;
  titleRu: string | null;
  dueAt: string;
  /** Talabni bajarganlar (AssignmentView.doneWithThreshold; chegaradan past urinish hisobga olinmaydi). */
  done: number;
  total: number;
};

/**
 * Barcha sinflarning ochiq (yopilmagan) topshiriqlari. Umumiy endpoint yo'q —
 * har bir sinf alohida so'raladi; bitta sinf xato bersa, qolganlari ko'rsatiladi
 * (ko'rsatmalar topshiriqsiz ham ishlashi kerak).
 */
export async function fetchOpenAssignments(classes: { id: number }[]): Promise<AssignmentSummary[]> {
  const lists = await Promise.all(
    classes.map((c) =>
      fetchAssignments(c.id)
        .then((rows) =>
          rows
            .filter((a) => !a.closedAt)
            .map((a): AssignmentSummary => ({
              id: a.id, classroomId: c.id, titleUz: a.titleUz, titleRu: a.titleRu, dueAt: a.dueAt, done: a.doneWithThreshold, total: a.total,
            })),
        )
        .catch((): AssignmentSummary[] => []),
    ),
  );
  return lists.flat();
}

/** «2026-09-19T10:12:00+05:00» → «19.09.2026» (brauzer lokaliga bog'liq emas — xabar va CSV uchun). */
export function ddmmyyyy(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const two = (n: number) => String(n).padStart(2, "0");
  return `${two(d.getDate())}.${two(d.getMonth() + 1)}.${d.getFullYear()}`;
}

/** Sana → «yyyy-mm-dd» (`<input type="date">` qiymati), brauzerning mahalliy kuni bo'yicha. */
export function dateInputValue(d: Date): string {
  const two = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
}

/**
 * «yyyy-mm-dd» → shu kunning oxiri (23:59, mahalliy vaqt) ISO ko'rinishida:
 * «muddat 19-sentabr» — butun 19-kun davomida. Yaroqsiz qiymat — null.
 */
export function endOfDayIso(day: string): string | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 23, 59, 0, 0);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

/**
 * Muddatni `days` kunga uzaytirish: muddat hali o'tmagan bo'lsa — undan, o'tib
 * ketgan bo'lsa — bugun oxiridan boshlab (o'tgan sanaga qo'shib yana o'tmishda
 * qolmasin).
 */
export function extendedDue(dueAt: string, days: number, now: Date = new Date()): string {
  const due = new Date(dueAt);
  let base: Date;
  if (!Number.isNaN(due.getTime()) && due.getTime() > now.getTime()) {
    base = due;
  } else {
    base = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 0, 0);
  }
  const next = new Date(base.getTime());
  next.setDate(next.getDate() + days);
  return next.toISOString();
}

/** Sarlavha tilga qarab: ruscha bo'lsa va til RU — ruscha, aks holda o'zbekcha. */
export function assignmentTitle(a: Pick<AssignmentView, "titleUz" | "titleRu">, lang: Lang): string {
  return inLang(a.titleRu, a.titleUz, lang);
}

/** Ism (Telegram xabari va CSV uchun): haqiqiy ism-familiya, bo'lmasa taxallus. */
export function gridName(r: Pick<GridRow, "profileId" | "firstName" | "lastName" | "displayName">): string {
  const real = [r.firstName, r.lastName].filter(Boolean).join(" ");
  return real || r.displayName?.trim() || `#${r.profileId}`;
}

/** Talabni bajarmaganlar: boshlamaganlar va natijasi chegaradan past bo'lganlar. */
export function notDoneRows(grid: AssignmentGrid): GridRow[] {
  return grid.rows.filter((r) => r.status !== "DONE_THRESHOLD");
}

const REMINDER: Texts<(title: string, names: string, date: string) => string> = {
  uz: (title, names, date) =>
    `Assalomu alaykum! «${title}» topshirig'ini hali bajarmaganlar: ${names}. Muddat: ${date}. Sayt: tiriktarix.uz`,
  ru: (title, names, date) =>
    `Здравствуйте! Задание «${title}» ещё не выполнили: ${names}. Срок: ${date}. Сайт: tiriktarix.uz`,
  en: (title, names, date) =>
    `Hello! The assignment "${title}" has not been completed by: ${names}. Due: ${date}. Site: tiriktarix.uz`,
};

/**
 * Telegram guruhiga tayyor eslatma matni. Hamma bajargan bo'lsa — bo'sh
 * qator (eslatish kerak emas).
 */
export function reminderText(grid: AssignmentGrid, lang: Lang = "uz"): string {
  const names = notDoneRows(grid).map(gridName);
  if (names.length === 0) return "";
  const make = REMINDER[lang] ?? REMINDER.uz;
  return make(assignmentTitle(grid.assignment, lang), names.join(", "), ddmmyyyy(grid.assignment.dueAt));
}

const ASSIGNMENT_CSV: Texts<{
  head: string[];
  headGame: string;
  status: Record<AssignmentStatus, string>;
  /** O'yin-topshiriq (B90): DONE — o'ynashni boshlagan, lekin maqsadga yetmagan. */
  statusGame: Record<AssignmentStatus, string>;
  late: string;
}> = {
  uz: {
    head: ["Ism", "Familiya", "Holat", "Eng yaxshi %", "Bajarilgan sana", "Kech"],
    headGame: "Ball",
    status: { DONE_THRESHOLD: "Bajardi", DONE: "Bajardi (chegaradan past)", NOT_STARTED: "Boshlamadi" },
    statusGame: { DONE_THRESHOLD: "Bajardi", DONE: "O'ynamoqda (maqsadga yetmadi)", NOT_STARTED: "Boshlamadi" },
    late: "Ha",
  },
  ru: {
    head: ["Имя", "Фамилия", "Статус", "Лучший %", "Дата выполнения", "Опоздал"],
    headGame: "Очки",
    status: { DONE_THRESHOLD: "Выполнил", DONE: "Выполнил (ниже порога)", NOT_STARTED: "Не начал" },
    statusGame: { DONE_THRESHOLD: "Выполнил", DONE: "Играет (цель не достигнута)", NOT_STARTED: "Не начал" },
    late: "Да",
  },
  en: {
    head: ["First name", "Last name", "Status", "Best %", "Completion date", "Late"],
    headGame: "Points",
    status: { DONE_THRESHOLD: "Done", DONE: "Done (below the threshold)", NOT_STARTED: "Not started" },
    statusGame: { DONE_THRESHOLD: "Done", DONE: "Playing (goal not reached)", NOT_STARTED: "Not started" },
    late: "Yes",
  },
};

/** Topshiriq jadvali CSV (Excel uchun BOM va «;» — pupilsCsv bilan bir xil qoida). */
export function assignmentCsv(grid: AssignmentGrid, lang: Lang = "uz"): string {
  const q = csvCell;
  const l = ASSIGNMENT_CSV[lang] ?? ASSIGNMENT_CSV.uz;
  // O'yin-topshiriq (B90): foiz o'rniga «ball/maqsad»
  const game = grid.assignment.kind === "GAME";
  const head = game ? l.head.map((h, i) => (i === 3 ? l.headGame : h)) : l.head;
  const rows = grid.rows.map((r) =>
    [
      r.firstName ?? r.displayName ?? "",
      r.lastName ?? "",
      (game ? l.statusGame : l.status)[r.status] ?? r.status,
      game ? `${r.points ?? 0}/${grid.assignment.goalPoints ?? ""}` : (r.bestScorePct ?? ""),
      ddmmyyyy(r.completedAt),
      r.late ? l.late : "",
    ].map(q).join(";"),
  );
  return "\ufeff" + [head.map(q).join(";"), ...rows].join("\r\n");
}

// ============================ Savollar hisoboti (B57) ============================

/** Savol matni tilga qarab (ruscha yo'q bo'lsa — o'zbekcha). */
export function questionText(q: { questionUz: string; questionRu: string | null }, lang: Lang): string {
  return inLang(q.questionRu, q.questionUz, lang);
}

/** Variantlar tilga qarab; ruscha ro'yxat uzunligi mos kelmasa — o'zbekcha. */
export function questionOptions(q: Pick<QuestionStat, "options" | "optionsRu">, lang: Lang): string[] {
  return lang === "ru" && q.optionsRu && q.optionsRu.length === q.options.length ? q.optionsRu : q.options;
}

/** To'g'ri javob matni tilga qarab. */
export function correctAnswerText(q: Pick<QuestionStat, "options" | "optionsRu" | "correctIndex">, lang: Lang): string {
  return questionOptions(q, lang)[q.correctIndex] ?? "—";
}

/** «Eng qiyin» deb sanaladigan xato ulushi: tanlov bo'lmasa shu chegaradan yuqorilari olinadi. */
export const HARD_WRONG_PCT = 40;

/** Topshiriq va «keyingi dars» uchun savollar: tanlanganlar, bo'lmasa — xatosi ≥ 40 % bo'lganlarning hammasi. */
export function pickedQuestionIds(stats: QuestionStat[], selected: Set<number> | number[]): number[] {
  const chosen = new Set(selected);
  const manual = stats.filter((s) => chosen.has(s.questionId));
  return (manual.length > 0 ? manual : stats.filter((s) => s.wrongPct >= HARD_WRONG_PCT)).map((s) => s.questionId);
}

const QUESTIONS_CSV: Texts<string[]> = {
  uz: ["Savol", "Urinishlar", "O'quvchilar", "Xato %", "To'g'ri javob", "A/B/C/D taqsimot", "Maslahat"],
  ru: ["Вопрос", "Попытки", "Ученики", "Ошибок %", "Правильный ответ", "Распределение A/B/C/D", "Подсказки"],
  en: ["Question", "Attempts", "Pupils", "Mistakes %", "Correct answer", "Distribution A/B/C/D", "Hints"],
};

/**
 * «Eng qiyin savollar» CSV (Excel uchun BOM va «;» — pupilsCsv bilan bir xil qoida).
 * Taqsimot — variantlar tartibida «3/1/0/2», oxirgi raqam — javobsiz.
 */
export function questionsCsv(stats: QuestionStat[], lang: Lang = "uz"): string {
  const l = QUESTIONS_CSV[lang] ?? QUESTIONS_CSV.uz;
  const rows = stats.map((s) =>
    [
      questionText(s, lang),
      s.attempts,
      s.pupils,
      s.wrongPct,
      correctAnswerText(s, lang),
      s.distribution.join("/"),
      s.hintUsed,
    ].map(csvCell).join(";"),
  );
  return "\ufeff" + [l.map(csvCell).join(";"), ...rows].join("\r\n");
}

// ---- «Keyingi darsga qo'shish»: savollar ro'yxati brauzerda saqlanadi (B64 o'qiydi) ----

export const NEXT_LESSON_KEY = "tirik-teacher-next-lesson";

/** Saqlangan savollar; ombor yo'q yoki buzilgan bo'lsa — bo'sh ro'yxat. */
export function getNextLesson(): number[] {
  try {
    const raw = JSON.parse(localStorage.getItem(NEXT_LESSON_KEY) ?? "[]");
    return Array.isArray(raw) ? raw.filter((v): v is number => typeof v === "number" && Number.isFinite(v)) : [];
  } catch {
    return [];
  }
}

/** Savollarni qo'shadi (takrorlanmaydi); yangi ro'yxatni qaytaradi. Ombor yozilmasa ham ro'yxat qaytadi. */
export function addManyToNextLesson(questionIds: number[]): number[] {
  const next = [...new Set([...getNextLesson(), ...questionIds])];
  try {
    localStorage.setItem(NEXT_LESSON_KEY, JSON.stringify(next));
  } catch {
    // ombor to'la yoki yopiq — tugma baribir ishlaganday ko'rinmasin: chaqiruvchi ro'yxatga qaraydi
  }
  return next;
}

export const addToNextLesson = (questionId: number): number[] => addManyToNextLesson([questionId]);

export function clearNextLesson(): void {
  try {
    localStorage.removeItem(NEXT_LESSON_KEY);
  } catch {
    // ombor yopiq — tozalanadigan narsa ham yo'q
  }
}

// ---- Ustun × o'quvchi × savol jadvali va «Shu savollardan topshiriq» ----

export type GridQuestion = { id: number; questionUz: string; questionRu: string | null };
export type GridPupil = { profileId: number; name: string };
/** `cells`: profil → savol → OK | WRONG; javob yo'q — yozuv yo'q (JSON kalitlari matn). */
export type QuestionGrid = {
  assignmentId: number;
  questions: GridQuestion[];
  pupils: GridPupil[];
  cells: Record<string, Record<string, "OK" | "WRONG">>;
};

export const fetchQuestionGrid = (assignmentId: number) =>
  teacherApi<QuestionGrid>(`/api/teacher/assignments/${assignmentId}/grid`);

/** Aniq savollar ro'yxatidan topshiriq (≤20 ta); tur serverda QUESTIONS deb aniqlanadi. */
export const createQuestionsAssignment = (
  classId: number | string,
  input: { questionIds: number[]; dueAt: string; titleUz?: string },
) =>
  teacherApi<AssignmentView>(`/api/teacher/classes/${classId}/assignments`, {
    method: "POST",
    body: JSON.stringify({ questionIds: input.questionIds.slice(0, 20), dueAt: input.dueAt, titleUz: input.titleUz }),
  });

/** Muddat: bugundan `days` kun keyin, shu kunning oxiri (mahalliy vaqt). */
export function dueInDays(days: number, now: Date = new Date()): string {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + days);
  return endOfDayIso(dateInputValue(d)) ?? d.toISOString();
}

// ============================ Maqtov va ballar (B30) ============================

export type AwardSkillCode = "BARAKALLA" | "FAOL" | "DARSDA_SORAYMAN" | "YANA_URIN" | "TEZ_OSDI" | "YORDAMCHI";

/**
 * Maqtov plitkalari. Kodlar, emoji, XP va nomlar serverdagi `AwardSkill` enumi bilan
 * bir xil (classroom/AwardSkill.java) — o'zgarsa ikkalasini birga o'zgartiring.
 */
export const AWARD_SKILLS: { code: AwardSkillCode; emoji: string; xp: number; title: Texts<string> }[] = [
  { code: "BARAKALLA", emoji: "🌟", xp: 10, title: { uz: "Barakalla!", ru: "Молодец!", en: "Well done!" } },
  { code: "FAOL", emoji: "🙋", xp: 5, title: { uz: "Faol ishtirok", ru: "Активное участие", en: "Active participation" } },
  { code: "DARSDA_SORAYMAN", emoji: "📣", xp: 5, title: { uz: "Darsda javobingni kutaman", ru: "Жду твой ответ на уроке", en: "I await your answer in class" } },
  { code: "YANA_URIN", emoji: "💪", xp: 5, title: { uz: "Yana urinib ko'r", ru: "Попробуй ещё", en: "Try again" } },
  { code: "TEZ_OSDI", emoji: "🚀", xp: 10, title: { uz: "Tez o'sding", ru: "Быстро растёшь", en: "You are growing fast" } },
  { code: "YORDAMCHI", emoji: "🤝", xp: 10, title: { uz: "Sinfdoshga yordam", ru: "Помог однокласснику", en: "Helped a classmate" } },
];

/** Qo'shimcha matn uzunligi — serverdagi `TeacherAwardService.MAX_TEXT` bilan bir xil. */
export const AWARD_TEXT_MAX = 300;

/** POST /api/teacher/classes/{id}/award javobi. Takror (bugun maqtalgan) bolalar `skippedProfileIds` da. */
export type AwardResult = { awarded: number; skipped: number; skippedProfileIds: number[] };

/** Sinfning so'nggi maqtovi (GET /api/teacher/classes/{id}/awards). */
export type ClassAward = {
  id: number;
  profileId: number;
  skillCode: AwardSkillCode | string;
  emoji: string;
  titleUz: string;
  titleRu: string | null;
  xp: number;
  text: string | null;
  createdAt: string;
  seen: boolean;
  thanked: boolean;
};

/** `profileIds: null` — butun sinfga. Kuniga bitta o'qituvchidan bitta stiker: takrorlar o'tkazib yuboriladi. */
export const awardPupils = (
  classId: number | string,
  profileIds: number[] | null,
  skillCode: AwardSkillCode,
  text?: string,
) =>
  teacherApi<AwardResult>(`/api/teacher/classes/${classId}/award`, {
    method: "POST",
    body: JSON.stringify({ profileIds, skillCode, text: text?.trim() ? text.trim() : null }),
  });

export const fetchClassAwards = (classId: number | string, days = 7) =>
  teacherApi<ClassAward[]>(`/api/teacher/classes/${classId}/awards?days=${days}`);

// ============================ Chop etish materiallari (B63) ============================

/** Chop etish uchun savol — kalit (correctIndex) va izoh bilan; faqat o'qituvchi so'rovida keladi. */
export type PrintQuestion = {
  id: number;
  questionUz: string;
  questionRu: string | null;
  options: string[];
  optionsRu: string[] | null;
  correctIndex: number;
  explanationUz: string | null;
  explanationRu: string | null;
};
export type PrintCard = {
  id: number;
  questionUz: string;
  questionRu: string | null;
  factUz: string | null;
  factRu: string | null;
  source: string | null;
};
export type PrintHero = {
  slug: string;
  nameUz: string;
  nameRu: string | null;
  titleUz: string | null;
  titleRu: string | null;
  birthYear: number | null;
  deathYear: number | null;
};
export type PrintPack = {
  scope: string;
  titleUz: string;
  titleRu: string | null;
  summaryUz: string;
  summaryRu: string | null;
  heroes: PrintHero[];
  questions: PrintQuestion[];
  cards: PrintCard[];
  discussionUz: string[];
  discussionRu: string[];
};

/** Mavzu bo'yicha chop materiali: scope «era:{code}» | «hero:{slug}», n — 5..20 (serverda ham to'g'rilanadi). */
export const fetchPrintPack = (scope: string, n: number, seed: number) =>
  teacherApi<PrintPack>(`/api/teacher/print/${encodeURIComponent(scope)}?n=${n}&seed=${seed}`);

// ============================ Profil (B52) ============================

/** O'qituvchining o'z profili: GET/PUT /api/teacher/me. `classes` — o'zi yaratgan sinflar soni. */
export type TeacherProfile = {
  username: string;
  firstName: string | null;
  lastName: string | null;
  schoolUz: string | null;
  regionUz: string | null;
  districtUz: string | null;
  classes: number;
};

/** Saqlanadigan maydonlar (username o'zgarmaydi). */
export type TeacherProfileInput = {
  firstName: string;
  lastName: string;
  schoolUz: string;
  regionUz: string;
  districtUz: string;
};

export const fetchTeacherProfile = () => teacherApi<TeacherProfile>("/api/teacher/me");

export const updateTeacherProfile = (body: TeacherProfileInput) =>
  teacherApi<TeacherProfile>("/api/teacher/me", { method: "PUT", body: JSON.stringify(body) });

/** Joriy parol noto'g'ri bo'lsa server 401 qaytaradi — TeacherApiError.unauthorized shu holatda ham true. */
export const changeTeacherPassword = (currentPassword: string, newPassword: string) =>
  teacherApi<void>("/api/teacher/me/password", {
    method: "POST",
    body: JSON.stringify({ currentPassword, newPassword }),
  });

// ===================== «Bugungi dars» (B64) =====================

/** Dars to'plamidagi savol — o'qituvchi DTO'si: to'g'ri javob indeksi va izoh bilan. */
export type KitQuestion = {
  id: number;
  questionUz: string;
  questionRu: string | null;
  options: string[];
  optionsRu: string[] | null;
  correctIndex: number;
  explanationUz: string | null;
  explanationRu: string | null;
  heroSlug: string | null;
  heroNameUz: string | null;
  heroNameRu: string | null;
};
export type KitHero = {
  slug: string;
  nameUz: string;
  nameRu: string | null;
  titleUz: string | null;
  titleRu: string | null;
  portraitUrl: string | null;
  questionCount: number;
};
export type KitFilm = { id: number; titleUz: string; titleRu: string | null; durationMinutes: number | null; posterEmoji: string | null };
export type ChatPrompt = { heroSlug: string; heroNameUz: string; heroNameRu: string | null; questionUz: string; questionRu: string | null };
export type KitEvent = { id: number; titleUz: string; titleRu: string | null; yearFrom: number };
export type LessonKit = {
  eraCode: string;
  eraNameUz: string;
  eraNameRu: string | null;
  grades: number[];
  questions: KitQuestion[];
  heroes: KitHero[];
  film: KitFilm | null;
  filmQuestions: KitQuestion[];
  chatPrompts: ChatPrompt[];
  events: KitEvent[];
  games: string[];
};
export type KitHeroHit = KitHero & { eraCode: string };
export type CurriculumRow = { grade: number; quarter: number; eras: string[] };

export const GRADES = [7, 8, 9] as const;
export type Grade = (typeof GRADES)[number];

/** Server jadvali (era/Curriculum.java) nusxasi: tarmoq yiqilsa ham panel bo'sh qolmasin. METODIST TEKSHIRADI. */
export const FALLBACK_CURRICULUM: CurriculumRow[] = [
  { grade: 7, quarter: 1, eras: ["qadimgi", "antik"] },
  { grade: 7, quarter: 2, eras: ["arab"] },
  { grade: 7, quarter: 3, eras: ["xorazmshohlar"] },
  { grade: 7, quarter: 4, eras: ["temuriylar"] },
  { grade: 8, quarter: 1, eras: ["xonliklar"] },
  { grade: 8, quarter: 2, eras: ["xonliklar"] },
  { grade: 8, quarter: 3, eras: ["jadidlar"] },
  { grade: 8, quarter: 4, eras: ["jadidlar"] },
  { grade: 9, quarter: 1, eras: ["jadidlar", "xx-asr"] },
  { grade: 9, quarter: 2, eras: ["xx-asr"] },
  { grade: 9, quarter: 3, eras: ["xx-asr"] },
  { grade: 9, quarter: 4, eras: ["mustaqillik"] },
];

/** Javob jadval shaklidami (tarmoq/mock xatosidan himoya). */
export function isCurriculum(v: unknown): v is CurriculumRow[] {
  return (
    Array.isArray(v) &&
    v.length > 0 &&
    v.every((r) => r && typeof r.grade === "number" && typeof r.quarter === "number" && Array.isArray(r.eras))
  );
}

/** Sinfdagi davr kodlari: takrorsiz, choraklar tartibida. */
export function erasForGrade(rows: CurriculumRow[], grade: number): string[] {
  const out: string[] = [];
  for (const r of [...rows].sort((a, b) => a.quarter - b.quarter)) {
    if (r.grade !== grade) continue;
    for (const e of r.eras) if (!out.includes(e)) out.push(e);
  }
  return out;
}

/** Davr qaysi sinf/chorakda o'tiladi — birinchi uchragan joy (kartadagi «7-sinf · 4-chorak»). */
export function eraPlacement(rows: CurriculumRow[], eraCode: string, grade?: number | null): { grade: number; quarter: number } | null {
  const hits = rows
    .filter((r) => r.eras.includes(eraCode) && (grade == null || r.grade === grade))
    .sort((a, b) => a.grade - b.grade || a.quarter - b.quarter);
  return hits.length ? { grade: hits[0].grade, quarter: hits[0].quarter } : null;
}

/** Tanlangan sinf bo'yicha davrlar (grade=null — hammasi, Hammasi ro'yxati o'zgarishsiz). */
export function filterErasByGrade<T extends { code: string }>(eras: T[], rows: CurriculumRow[], grade: number | null): T[] {
  if (grade == null) return eras;
  const codes = erasForGrade(rows, grade);
  return codes.map((c) => eras.find((e) => e.code === c)).filter((e): e is T => !!e);
}

/** Topshiriq muddati standarti (kun). */
export const KIT_DUE_DAYS = 7;

/** Davrda o'ynash mumkin bo'lgan o'yinlar (B90: o'yin-topshiriq mastyori; «Bugungi dars» bilan bir xil hisob). */
export const fetchKitGames = (eraCode: string) =>
  teacherApi<string[]>(`/api/teacher/kit/${encodeURIComponent(eraCode)}/games`);

/**
 * «Bugungi dars» havolalari — hammasi shu yerda, yo'llar o'zgarsa bitta joyda tuzatiladi.
 * Sinf jangi: /oqituvchi/jang — sahifa `?scope=` (mavzu oldindan tanlanadi) va `?mode=qala`
 * (B88: «Qal'ani himoya qil» rejimi) query'larini o'qiydi.
 * Topshiriq: sinf sahifasining «Topshiriqlar» yorlig'i, mavzu va muddat query bilan.
 */
export function kitLinks(eraCode: string) {
  const scope = `era:${eraCode}`;
  return {
    sinfJangi: `/oqituvchi/jang?scope=${encodeURIComponent(scope)}`,
    /** «Qal'ani himoya qil» (B88): butun sinf qo'shinga qarshi, davr mavzusi tanlangan. */
    qala: `/oqituvchi/jang?scope=${encodeURIComponent(scope)}&mode=qala`,
    games: (kind: GameKind) => gameHref(kind, eraCode, { projector: true }),
    print: printHref(scope, "packet"),
    assign: (classId?: number | string | null) => assignHref(classId, scope),
    /** O'yin-topshiriq (B90): mastyor o'yin va davr tanlangan holda ochiladi. */
    assignGame: (kind: GameKind, classId?: number | string | null) => assignHref(classId, gameScope(kind, eraCode)),
    film: (id: number) => `/filmlar?film=${id}`,
    hero: (slug: string) => `/qahramonlar/${slug}`,
    lesson: `/oqituvchi/dars/${eraCode}`,
  };
}

/** Sinf sahifasidagi topshiriq yaratish: mavzu va muddat oldindan to'ldiriladi. Sinf noma'lum — sinflar ro'yxati. */
export function assignHref(classId: number | string | null | undefined, scope: string, days: number = KIT_DUE_DAYS): string {
  if (classId == null || classId === "") return "/oqituvchi";
  return `/oqituvchi/sinf/${classId}?scope=${encodeURIComponent(scope)}&due=${days}#topshiriqlar`;
}

/** «scope=era:x&due=7» (B90: «game:juftlash:temuriylar» ham) query'ini o'qiydi; noto'g'ri bo'lsa null. */
export function parseAssignPrefill(search: string): { scope: string; days: number } | null {
  const q = new URLSearchParams(search);
  const scope = q.get("scope");
  if (!scope || !/^(era|hero|film):.+|^game:[a-z-]{2,20}:[A-Za-z0-9_-]{1,80}$/.test(scope)) return null;
  if (scope.startsWith("game:") && parseGameScope(scope) === null) return null;
  const due = Number(q.get("due"));
  const days = Number.isInteger(due) && due >= 1 && due <= 60 ? due : KIT_DUE_DAYS;
  return { scope, days };
}

const kitHeroName = (q: Pick<KitQuestion, "heroNameUz" | "heroNameRu">, lang: Lang) =>
  q.heroNameUz ? inLang(q.heroNameRu, q.heroNameUz, lang) : null;
export { kitHeroName };

/** Savol matni va variantlari tilga mos (ruscha yo'q bo'lsa — o'zbekcha). */
export function kitQuestionView(q: KitQuestion, lang: Lang): { text: string; options: string[]; explanation: string | null } {
  const ruOk = lang === "ru" && !!q.questionRu && !!q.optionsRu && q.optionsRu.length === q.options.length;
  return {
    text: ruOk ? (q.questionRu as string) : q.questionUz,
    options: ruOk ? (q.optionsRu as string[]) : q.options,
    explanation: lang === "ru" && q.explanationRu ? q.explanationRu : q.explanationUz,
  };
}

/** Messenjerga yopishtirish uchun oddiy matn: savollar, A) B) C) variantlar, to'g'risi «✓» bilan. */
export function kitQuestionsText(questions: KitQuestion[], lang: Lang, title?: string): string {
  const letters = "ABCDEFGH";
  const lines: string[] = [];
  if (title) lines.push(title, "");
  questions.forEach((q, i) => {
    const v = kitQuestionView(q, lang);
    lines.push(`${i + 1}. ${v.text}`);
    v.options.forEach((o, j) => lines.push(`   ${letters[j] ?? j + 1}) ${o}${j === q.correctIndex ? " ✓" : ""}`));
    lines.push("");
  });
  return lines.join("\n").trimEnd();
}

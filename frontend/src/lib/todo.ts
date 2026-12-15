// «Vazifalar» (B28): sof yordamchilar — sarlavhadagi belgi soni, hafta chizig'i,
// kun bo'yicha saralash va belgi keshi.
//
// Bu yerda tarmoq yo'q (api.ts dan faqat TURLAR olinadi), shu sabab api.ts bu faylni
// (logout da keshni tozalash uchun) aylanma bog'lanishsiz import qila oladi.

import type { TodoBoard, TodoItem } from "@/lib/api";
import type { Lang } from "@/lib/lang";

/** Hafta kunlari, dushanbadan boshlab. */
export const WEEKDAY_LABELS: Record<Lang, readonly string[]> = {
  uz: ["Du", "Se", "Ch", "Pa", "Ju", "Sh", "Ya"],
  ru: ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"],
  en: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
};

export type WeekDay = { date: Date; label: string };

/** Sarlavhadagi belgi: kesh shundan tez-tez serverga bormaydi. */
export const BADGE_TTL_MS = 5 * 60_000;
const BADGE_KEY = "tirik-vazifa-badge";

/**
 * Belgidagi son = muddati o'tganlar + yaqin (≤48 soat) topshiriqlar +
 * yechilmagan topishmoq + xavf ostidagi seriya.
 */
export function badgeCount(board: TodoBoard | null | undefined): number {
  if (!board) return 0;
  const soon = board.assigned.filter((i) => i.soon).length;
  const riddle = board.riddle && board.riddle.status !== "DONE" ? 1 : 0;
  return board.overdue.length + soon + riddle + (board.streak?.atRisk ? 1 : 0);
}

/** Ikki sana bitta mahalliy kunmi (soat hisobga olinmaydi). */
export function sameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

export function isToday(date: Date, now: Date = new Date()): boolean {
  return sameDay(date, now);
}

/** `now` ushlagan hafta: 7 kun, dushanbadan yakshanbagacha (mahalliy sana). */
export function weekDays(now: Date, lang: Lang = "uz"): WeekDay[] {
  const labels = WEEKDAY_LABELS[lang] ?? WEEKDAY_LABELS.uz;
  const offset = (now.getDay() + 6) % 7; // yakshanba (0) -> 6, dushanba (1) -> 0
  return labels.map((label, i) => ({
    date: new Date(now.getFullYear(), now.getMonth(), now.getDate() - offset + i),
    label,
  }));
}

/** Topshiriq ro'yxatlari (muddati bor ishlar), ustma-ust: tayinlangan, kechikkan, bajarilgan. */
export function allItems(board: TodoBoard | null | undefined): TodoItem[] {
  if (!board) return [];
  return [...board.assigned, ...board.overdue, ...board.done];
}

/** Muddati shu mahalliy kunga tushgan ishlar. Yaroqsiz yoki bo'sh muddat — hech qaysi kunga tegishli emas. */
export function itemsOn(board: TodoBoard | null | undefined, date: Date): TodoItem[] {
  return allItems(board).filter((item) => {
    if (!item.dueAt) return false;
    const due = new Date(item.dueAt);
    return !Number.isNaN(due.getTime()) && sameDay(due, date);
  });
}

/** Kun tanlangan bo'lsa — faqat shu kunning ishlari; tanlanmagan (null) bo'lsa — hammasi. */
export function filterByDay(items: TodoItem[], day: Date | null): TodoItem[] {
  if (!day) return items;
  return items.filter((item) => {
    if (!item.dueAt) return false;
    const due = new Date(item.dueAt);
    return !Number.isNaN(due.getTime()) && sameDay(due, day);
  });
}

/**
 * «Bugun» blokining birinchi qatori uchun: eng yaqin o'qituvchi topshirig'i.
 * Muddati hali kelmaganlardan eng yaqini; yo'q bo'lsa — eng so'nggi kechikkani.
 * Server ro'yxatlari muddat bo'yicha o'sish tartibida. Noto'g'ri javob — null.
 */
export function nextTeacherTask(board: Partial<TodoBoard> | null | undefined): TodoItem | null {
  if (!board) return null;
  const assigned = Array.isArray(board.assigned) ? board.assigned : [];
  const overdue = Array.isArray(board.overdue) ? board.overdue : [];
  return assigned[0] ?? overdue[overdue.length - 1] ?? null;
}

/** Muddat matni: «12.11, 18:00» (mahalliy vaqt). Yaroqsiz sana — bo'sh qator. */
export function formatDue(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const two = (n: number) => String(n).padStart(2, "0");
  return `${two(d.getDate())}.${two(d.getMonth() + 1)}, ${two(d.getHours())}:${two(d.getMinutes())}`;
}

/**
 * Hammasi tayyor: topshiriq yo'q (tayinlangan, kechikkan, bajarilgan — hech biri),
 * topishmoq yechilgan, seriya xavfsiz. «Bajarilgan» ham bo'sh bo'lishi shart:
 * bajarilganlar ro'yxati ko'rinib tursa, bo'sh holat chizilmaydi.
 */
export function isAllClear(board: TodoBoard | null | undefined): boolean {
  if (!board) return false;
  const riddleDone = !board.riddle || board.riddle.status === "DONE";
  return (
    board.assigned.length === 0 &&
    board.overdue.length === 0 &&
    board.done.length === 0 &&
    riddleDone &&
    !board.streak?.atRisk
  );
}

// ============================== Belgi keshi ==============================

type BadgeCache = { count: number; at: number; uid: string };

/**
 * Keshdagi son, agar u shu foydalanuvchiniki va {@link BADGE_TTL_MS} dan yangi bo'lsa.
 * `fresh: false` — son baribir ko'rsatish mumkin (darhol chizish uchun), lekin qayta so'rash kerak.
 */
export function readBadgeCache(uid: string, now: number = Date.now()): { count: number; fresh: boolean } | null {
  try {
    const raw = sessionStorage.getItem(BADGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<BadgeCache> | null;
    if (!parsed || parsed.uid !== uid || typeof parsed.count !== "number" || typeof parsed.at !== "number") {
      return null;
    }
    return { count: parsed.count, fresh: now - parsed.at < BADGE_TTL_MS && now >= parsed.at };
  } catch {
    // sessionStorage yopiq yoki buzilgan — kesh yo'q
    return null;
  }
}

export function writeBadgeCache(uid: string, count: number, now: number = Date.now()): void {
  try {
    sessionStorage.setItem(BADGE_KEY, JSON.stringify({ count, at: now, uid } satisfies BadgeCache));
  } catch {
    // yopiq xotira — belgi har safar qayta so'raladi
  }
}

/** Chiqishda: keyingi hisob eski sonni ko'rmasin. */
export function clearTodoBadge(): void {
  try {
    sessionStorage.removeItem(BADGE_KEY);
  } catch {
    // e'tiborsiz
  }
}

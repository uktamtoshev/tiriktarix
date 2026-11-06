import type { Lang } from "@/lib/lang";
import { AssignmentSummary, ruPlural, TeacherOverview } from "@/lib/teacher";

/**
 * «Diqqat talab» (B55): o'qituvchi panelidagi qisqa ko'rsatmalar. Hammasi
 * allaqachon yuklangan ma'lumotdan (TeacherOverview + topshiriqlar) hisoblanadi —
 * serverga yangi so'rov yo'q. Funksiyalar sof, shuning uchun testlash oson.
 */

export type InsightKind = "idle" | "topic" | "due" | "overdue" | "goal" | "newPupils";

export type Insight = {
  kind: InsightKind;
  tone: "warn" | "info" | "ok";
  textUz: string;
  textRu: string;
  /** Sahifa yoki sahifa ichidagi langar (#oquvchilar, #mavzular, #topshiriqlar). */
  href: string;
};

/** Ekranda ko'rsatiladigan qatorlar soni. */
export const MAX_INSIGHTS = 5;
/** «Eng qiyin mavzu» faqat shu foizdan past bo'lsa va urinishlar yetarli bo'lsa chiqadi. */
export const WEAK_TOPIC_PCT = 60;
export const WEAK_TOPIC_MIN_ATTEMPTS = 3;
/** «Sinf maqsadiga yetdi»: o'rtacha natija shundan kam bo'lmasin va hamma faol bo'lsin. */
export const GOAL_PCT = 80;
const DAY_MS = 24 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;

const ms = (iso: string): number => new Date(iso).getTime();

const titleUz = (a: AssignmentSummary): string => a.titleUz;
const titleRu = (a: AssignmentSummary): string => a.titleRu?.trim() || a.titleUz;

/** Topshiriqlar bo'limi: sinf sahifasi «Topshiriqlar» yorlig'ini langar bo'yicha ochadi. */
const assignmentHref = (a: AssignmentSummary): string => `/oqituvchi/sinf/${a.classroomId}#topshiriqlar`;

/**
 * Qatorlar tartibi = ustuvorlik: muddati o'tgan → ertaga tugaydigan → kirmaganlar →
 * eng qiyin mavzu → maqsadga yetgan sinf. Ko'pi bilan {@link MAX_INSIGHTS} ta.
 */
export function buildInsights(overview: TeacherOverview, assignments: AssignmentSummary[], now: Date): Insight[] {
  const out: Insight[] = [];
  const t = now.getTime();
  const open = assignments.filter((a) => Number.isFinite(ms(a.dueAt)) && a.total > 0);

  // a) muddati o'tgan, hali hamma bajarmagan
  open
    .filter((a) => ms(a.dueAt) < t && a.done < a.total)
    .sort((a, b) => ms(a.dueAt) - ms(b.dueAt))
    .forEach((a) => {
      const n = a.total - a.done;
      out.push({
        kind: "overdue",
        tone: "warn",
        textUz: `${titleUz(a)}: ${n} o'quvchi bajarmadi`,
        textRu: `${titleRu(a)}: не выполнили ${n} ${ruPlural(n, "ученик", "ученика", "учеников")}`,
        href: assignmentHref(a),
      });
    });

  // b) keyingi 24 soatda tugaydi
  open
    .filter((a) => ms(a.dueAt) >= t && ms(a.dueAt) - t <= DAY_MS && a.done < a.total)
    .sort((a, b) => ms(a.dueAt) - ms(b.dueAt))
    .forEach((a) => {
      // Muddat bugun kechqurun bo'lsa — «bugun», aks holda «ertaga» (kalendar kunlari bo'yicha)
      const today = new Date(a.dueAt).toDateString() === now.toDateString();
      out.push({
        kind: "due",
        tone: "info",
        textUz: `Topshiriq muddati ${today ? "bugun" : "ertaga"}: ${a.done}/${a.total} — ${titleUz(a)}`,
        textRu: `Срок задания ${today ? "сегодня" : "завтра"}: ${a.done}/${a.total} — ${titleRu(a)}`,
        href: assignmentHref(a),
      });
    });

  // c) 7 kun kirmaganlar — eng ko'p kirmaganlar bor sinf
  if (overview.idleWeek >= 1) {
    let worst: { id: number; nameUz: string; pupils: number; idle: number } | null = null;
    for (const c of overview.perClass) {
      const idle = c.pupils - c.activeWeek;
      if (idle > 0 && (worst === null || idle > worst.idle)) worst = { id: c.id, nameUz: c.nameUz, pupils: c.pupils, idle };
    }
    if (worst) {
      const n = worst.idle;
      out.push({
        kind: "idle",
        tone: n >= worst.pupils / 3 ? "warn" : "info",
        textUz: `${n} o'quvchi 7 kun kirmadi (${worst.nameUz})`,
        textRu: `${n} ${ruPlural(n, "ученик", "ученика", "учеников")} не заходили 7 дней (${worst.nameUz})`,
        href: `/oqituvchi/sinf/${worst.id}#oquvchilar`,
      });
    }
  }

  // d) eng zaif mavzu (urinishlar yetarli bo'lsa)
  const weak = overview.topics
    .filter((x) => x.attempts >= WEAK_TOPIC_MIN_ATTEMPTS && x.avgScorePct < WEAK_TOPIC_PCT)
    .sort((a, b) => a.avgScorePct - b.avgScorePct)[0];
  if (weak) {
    const pct = Math.round(weak.avgScorePct);
    out.push({
      kind: "topic",
      tone: "warn",
      textUz: `Eng qiyin mavzu: ${weak.label} — ${pct}%`,
      textRu: `Самая трудная тема: ${weak.labelRu?.trim() || weak.label} — ${pct}%`,
      href: "/oqituvchi/statistika#mavzular",
    });
  }

  // e) maqsadga yetgan sinf: o'rtacha >= 80% va hamma faol
  const goal = overview.perClass
    .filter((c) => c.pupils > 0 && c.activeWeek === c.pupils && c.avgScorePct !== null && c.avgScorePct >= GOAL_PCT)
    .sort((a, b) => (b.avgScorePct ?? 0) - (a.avgScorePct ?? 0))[0];
  if (goal) {
    const pct = Math.round(goal.avgScorePct ?? 0);
    out.push({
      kind: "goal",
      tone: "ok",
      textUz: `${goal.nameUz} sinf maqsadiga yetdi: ${pct}% va hamma faol`,
      textRu: `Класс ${goal.nameUz} достиг цели: ${pct}% и все активны`,
      href: `/oqituvchi/sinf/${goal.id}`,
    });
  }

  return out.slice(0, MAX_INSIGHTS);
}

// ============================ «O'tgan tashrifdan» ============================

export type VisitMark = { at: string; quizzesTotal: number; chatsTotal: number; activeWeek: number };

export type SinceVisit = { quizzes: number; chats: number; stopped: number; at: string };

export const VISIT_KEY = "tirik-teacher-visit";
/** Metka shundan yangi bo'lsa — baner ko'rsatilmaydi (sahifalar orasida yurish tashrif emas). */
export const MIN_VISIT_GAP_MS = HOUR_MS;

const isCount = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v) && v >= 0;

/** localStorage dagi metka; buzilgan yoki yo'q bo'lsa — null. */
export function readVisit(): VisitMark | null {
  try {
    const raw = window.localStorage.getItem(VISIT_KEY);
    if (!raw) return null;
    const v: unknown = JSON.parse(raw);
    if (typeof v !== "object" || v === null) return null;
    const m = v as Record<string, unknown>;
    if (typeof m.at !== "string" || !Number.isFinite(ms(m.at))) return null;
    if (!isCount(m.quizzesTotal) || !isCount(m.chatsTotal) || !isCount(m.activeWeek)) return null;
    return { at: m.at, quizzesTotal: m.quizzesTotal, chatsTotal: m.chatsTotal, activeWeek: m.activeWeek };
  } catch {
    return null;
  }
}

export function writeVisit(mark: VisitMark): void {
  try {
    window.localStorage.setItem(VISIT_KEY, JSON.stringify(mark));
  } catch {
    // Saqlay olmadik (yopiq rejim) — baner keyingi safar chiqmaydi, xolos
  }
}

/** Hozirgi umumiy raqamlardan yangi metka. */
export function visitMarkFor(overview: TeacherOverview, at: Date = new Date()): VisitMark {
  return { at: at.toISOString(), quizzesTotal: overview.quizzesTotal, chatsTotal: overview.chatsTotal, activeWeek: overview.activeWeek };
}

/**
 * O'tgan tashrifdan beri o'zgarish. Metka yo'q, buzilgan yoki bir soatdan yangi
 * bo'lsa — null. «To'xtadi» manfiy bo'lmaydi (faol bolalar ko'paygan bo'lsa — 0).
 */
export function sinceLastVisit(prev: VisitMark | null, overview: TeacherOverview, now: Date = new Date()): SinceVisit | null {
  if (!prev) return null;
  const at = ms(prev.at);
  if (!Number.isFinite(at) || now.getTime() - at < MIN_VISIT_GAP_MS) return null;
  return {
    quizzes: Math.max(0, overview.quizzesTotal - prev.quizzesTotal),
    chats: Math.max(0, overview.chatsTotal - prev.chatsTotal),
    stopped: Math.max(0, prev.activeWeek - overview.activeWeek),
    at: prev.at,
  };
}

/** «14:05» — yangilangan vaqt. */
export function fmtTime(date: Date, lang: Lang = "uz"): string {
  void lang; // 24 soatlik format ikkala tilda bir xil
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(date.getHours())}:${p(date.getMinutes())}`;
}

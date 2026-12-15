"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useLang, useT } from "@/lib/lang";
import { buildInsights, fmtTime, Insight, InsightKind, SinceVisit } from "@/lib/insights";
import { AssignmentSummary, fmtDate, TeacherOverview } from "@/lib/teacher";
import { AdminButton, AdminCard, Empty, Pill } from "@/components/admin/ui";

const TXT = {
  uz: {
    attention: "Diqqat talab",
    refresh: "Yangilash",
    refreshing: "Yangilanmoqda…",
    updatedAt: (t: string) => `Yangilangan: ${t}`,
    allGood: "Hammasi joyida — sinflar faol, muddatlar o'z vaqtida",
    sinceVisit: (d: string, n: number, m: number) => `O'tgan tashrifdan (${d}): +${n} test, +${m} suhbat`,
    stopped: (k: number) => `${k} bola to'xtadi`,
    close: "Yopish",
    pill: { warn: "Diqqat", info: "Eslatma", ok: "Yaxshi" },
    list: "Diqqat talab qiladigan holatlar",
  },
  ru: {
    attention: "Требует внимания",
    refresh: "Обновить",
    refreshing: "Обновляется…",
    updatedAt: (t: string) => `Обновлено: ${t}`,
    allGood: "Всё в порядке — классы активны, сроки соблюдены",
    sinceVisit: (d: string, n: number, m: number) => `С прошлого визита (${d}): +${n} тестов, +${m} бесед`,
    stopped: (k: number) => `${k} перестали заниматься`,
    close: "Закрыть",
    pill: { warn: "Внимание", info: "Напоминание", ok: "Хорошо" },
    list: "Что требует внимания",
  },
  en: {
    attention: "Needs attention",
    refresh: "Refresh",
    refreshing: "Refreshing…",
    updatedAt: (t: string) => `Updated: ${t}`,
    allGood: "All is well — classes are active, deadlines are met",
    sinceVisit: (d: string, n: number, m: number) => `Since your last visit (${d}): +${n} quizzes, +${m} chats`,
    stopped: (k: number) => `${k} stopped practising`,
    close: "Close",
    pill: { warn: "Attention", info: "Reminder", ok: "Good" },
    list: "What needs attention",
  },
};

const ICON: Record<InsightKind, string> = {
  overdue: "⚠️",
  due: "⏰",
  idle: "😴",
  topic: "📉",
  goal: "🏆",
  newPupils: "🌱",
};

type Props = {
  overview: TeacherOverview;
  assignments: AssignmentSummary[];
  loadedAt: Date;
  onRefresh: () => void;
  refreshing: boolean;
  /** «O'tgan tashrifdan» — sahifa hisoblaydi (metka faqat sahifadan chiqqanda yoziladi). */
  since?: SinceVisit | null;
  onDismissSince?: () => void;
};

/**
 * Panel boshidagi «Diqqat talab» kartasi (B55): 0–5 ta qator-havola,
 * «o'tgan tashrifdan» banneri va «Yangilash» tugmasi (proyektorda ochiq turganda
 * sahifa o'zi ham har 5 daqiqada yangilaydi).
 */
export default function Insights({ overview, assignments, loadedAt, onRefresh, refreshing, since = null, onDismissSince }: Props) {
  const t = useT(TXT);
  const { lang } = useLang();
  // loadedAt har yangilashda o'zgaradi — "hozir" ham shunga bog'liq
  const items: Insight[] = useMemo(
    () => buildInsights(overview, assignments, loadedAt),
    [overview, assignments, loadedAt],
  );

  return (
    <div className="space-y-3">
      {since && (
        <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-sm border border-zar/40 bg-zar/10 px-3 py-2 text-sm text-zar-bright">
          <p>
            {t.sinceVisit(fmtDate(since.at, lang), since.quizzes, since.chats)}
            {since.stopped > 0 && <>, {t.stopped(since.stopped)}</>}
          </p>
          {onDismissSince && (
            <AdminButton size="sm" className="min-h-[44px]" onClick={onDismissSince}>{t.close}</AdminButton>
          )}
        </div>
      )}

      <AdminCard
        title={t.attention}
        action={
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-[11px] text-dust">{t.updatedAt(fmtTime(loadedAt, lang))}</span>
            <AdminButton size="sm" className="min-h-[44px]" onClick={onRefresh} disabled={refreshing}>
              {refreshing ? t.refreshing : t.refresh}
            </AdminButton>
          </div>
        }
      >
        {items.length === 0 ? (
          <Empty>{t.allGood}</Empty>
        ) : (
          <ul aria-label={t.list} className="space-y-2">
            {items.map((it) => (
              <li key={`${it.kind}:${it.href}:${it.textUz}`}>
                <Link
                  href={it.href}
                  className="flex min-h-[44px] items-center gap-3 rounded-sm border border-zar/15 bg-steel/40 px-3 py-2 text-sm text-parchment transition hover:border-zar/50 hover:text-marble focus-visible:outline focus-visible:outline-2 focus-visible:outline-zar-bright"
                >
                  <span aria-hidden="true" className="text-lg">{ICON[it.kind]}</span>
                  <Pill tone={it.tone}>{t.pill[it.tone]}</Pill>
                  <span className="min-w-0 flex-1">{lang === "ru" ? it.textRu : it.textUz}</span>
                  <span aria-hidden="true" className="text-zar-bright">→</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </AdminCard>
    </div>
  );
}

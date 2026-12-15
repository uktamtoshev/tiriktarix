"use client";

import { useT } from "@/lib/lang";

/**
 * Profildagi 7 doira (B05): oxirgi 7 kun, o'ngdagisi — bugun. Faol kun — zar
 * rangda ✓, bugun — zar hoshiya, o'tkazilgan kun — kulrang hoshiya. Doiralar
 * ostida seriya qalqonlari soni va ularning izohi.
 */

const TXT = {
  uz: {
    days: ["Du", "Se", "Ch", "Pa", "Ju", "Sh", "Ya"],
    shields: (n: number) => `Qalqon: ${n}/2`,
    hint: "Qalqon o'tkazib yuborilgan kunda seriyani saqlaydi. Har 7 kunlik seriya va xatosiz test uchun +1 qalqon (ko'pi bilan 2).",
    active: "faol",
    missed: "o'tkazilgan",
    today: "bugun",
    weekAria: "Oxirgi 7 kun",
  },
  ru: {
    days: ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"],
    shields: (n: number) => `Щит: ${n}/2`,
    hint: "Щит сохраняет серию, если пропустишь день. +1 щит за каждые 7 дней серии и за тест без ошибок (максимум 2).",
    active: "занимался",
    missed: "пропущен",
    today: "сегодня",
    weekAria: "Последние 7 дней",
  },
  en: {
    days: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
    shields: (n: number) => `Shield: ${n}/2`,
    hint: "A shield keeps your streak if you miss a day. +1 shield for every 7 days of streak and for a quiz with no mistakes (maximum 2).",
    active: "practised",
    missed: "missed",
    today: "today",
    weekAria: "The last 7 days",
  },
};

/** Bugungi hafta kuni, Toshkent vaqti bilan: 0 — dushanba … 6 — yakshanba. */
export function tashkentWeekday(now: Date = new Date()): number {
  const name = new Intl.DateTimeFormat("en-US", { weekday: "short", timeZone: "Asia/Tashkent" }).format(now);
  const index = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].indexOf(name);
  return index < 0 ? 0 : index;
}

export default function StreakWeek({
  weekDays,
  streakDays,
  shields,
  todayIndex,
}: {
  /** 7 qiymat: kun-6 … bugun. */
  weekDays: boolean[];
  streakDays: number;
  shields: number;
  /** Sinov uchun: bugun haftaning nechanchi kuni (0 — dushanba). Odatda Toshkent vaqtidan olinadi. */
  todayIndex?: number;
}) {
  const t = useT(TXT);
  const today = todayIndex ?? tashkentWeekday();
  // Eski server weekDays bermasa — faqat bugun
  const days = weekDays?.length === 7 ? weekDays : [false, false, false, false, false, false, streakDays > 0];

  return (
    <div className="min-w-0">
      <ol aria-label={t.weekAria} className="flex items-start justify-between gap-1.5">
        {days.map((active, i) => {
          const isToday = i === 6;
          const label = t.days[(((today - (6 - i)) % 7) + 7) % 7];
          const state = isToday ? t.today : active ? t.active : t.missed;
          return (
            <li key={i} className="flex min-w-0 flex-1 flex-col items-center gap-1">
              <span
                data-testid="week-dot"
                data-active={active ? "true" : "false"}
                role="img"
                aria-label={`${label}: ${active ? t.active : state}`}
                className={`flex h-9 w-9 items-center justify-center rounded-full border-2 text-sm font-bold sm:h-10 sm:w-10 ${
                  active
                    ? "border-zar-bright bg-zar text-[#241c06]"
                    : isToday
                      ? "border-zar bg-transparent text-zar"
                      : "border-steel-2 bg-transparent text-transparent"
                } ${isToday && active ? "ring-2 ring-zar/40 ring-offset-2 ring-offset-transparent" : ""}`}
              >
                {active ? "✓" : ""}
              </span>
              <span className={`text-[11px] font-semibold ${isToday ? "text-zar" : "text-dust"}`}>{label}</span>
            </li>
          );
        })}
      </ol>
      <p className="mt-3 flex items-center gap-1.5 text-sm font-semibold text-parchment">
        <span aria-hidden>🛡️</span>
        {t.shields(shields)}
      </p>
      <p className="mt-1 text-xs leading-snug text-dust">{t.hint}</p>
    </div>
  );
}

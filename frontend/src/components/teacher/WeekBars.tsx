"use client";

import { ruPlural, WeekActivity } from "@/lib/teacher";
import { useT } from "@/lib/lang";

const TXT = {
  uz: {
    weeks: ["Shu hafta", "O'tgan hafta", "2 hafta oldin", "3 hafta oldin"],
    weeksAgo: (n: number) => `${n} hafta oldin`,
    line: (q: number, c: number) => `${q} test · ${c} suhbat · `,
  },
  ru: {
    weeks: ["Эта неделя", "Прошлая неделя", "2 недели назад", "3 недели назад"],
    weeksAgo: (n: number) => `${n} нед. назад`,
    line: (q: number, c: number) => `${q} ${ruPlural(q, "тест", "теста", "тестов")} · ${c} ${ruPlural(c, "беседа", "беседы", "бесед")} · `,
  },
  en: {
    weeks: ["This week", "Last week", "2 weeks ago", "3 weeks ago"],
    weeksAgo: (n: number) => `${n} wk ago`,
    line: (q: number, c: number) => `${q} ${q === 1 ? "quiz" : "quizzes"} · ${c} ${c === 1 ? "chat" : "chats"} · `,
  },
};

/**
 * To'rt haftalik faollik: oddiy gorizontal ustunlar, kutubxonasiz. Sinf
 * uchun ham, bitta o'quvchi uchun ham bir xil — ustun uzunligi test va
 * suhbatlar yig'indisiga qaraydi, XP yonida yozuv bilan.
 */
export default function WeekBars({ weeks }: { weeks: WeekActivity[] }) {
  const t = useT(TXT);
  const max = Math.max(1, ...weeks.map((w) => w.quizzes + w.chats));
  return (
    <div className="space-y-3">
      {weeks.map((w) => {
        const n = w.quizzes + w.chats;
        return (
          <div key={w.weeksAgo} className="flex items-center gap-3 text-xs">
            <span className="w-28 shrink-0 text-dust">{t.weeks[w.weeksAgo] ?? t.weeksAgo(w.weeksAgo)}</span>
            <div className="h-3 flex-1 rounded-sm bg-steel/60">
              <div
                className={`h-3 rounded-sm ${n === 0 ? "" : w.weeksAgo === 0 ? "bg-zar/85" : "bg-zar/55"}`}
                style={{ width: `${Math.round((n / max) * 100)}%` }}
              />
            </div>
            <span className="w-48 shrink-0 text-dust">
              {t.line(w.quizzes, w.chats)}<span className="text-parchment">{w.xp} XP</span>
            </span>
          </div>
        );
      })}
    </div>
  );
}

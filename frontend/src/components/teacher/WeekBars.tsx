import { WeekActivity } from "@/lib/teacher";

const WEEK_LABEL = ["Shu hafta", "O'tgan hafta", "2 hafta oldin", "3 hafta oldin"];

/**
 * To'rt haftalik faollik: oddiy gorizontal ustunlar, kutubxonasiz. Sinf
 * uchun ham, bitta o'quvchi uchun ham bir xil — ustun uzunligi test va
 * suhbatlar yig'indisiga qaraydi, XP yonida yozuv bilan.
 */
export default function WeekBars({ weeks }: { weeks: WeekActivity[] }) {
  const max = Math.max(1, ...weeks.map((w) => w.quizzes + w.chats));
  return (
    <div className="space-y-3">
      {weeks.map((w) => {
        const n = w.quizzes + w.chats;
        return (
          <div key={w.weeksAgo} className="flex items-center gap-3 text-xs">
            <span className="w-28 shrink-0 text-dust">{WEEK_LABEL[w.weeksAgo] ?? `${w.weeksAgo} hafta oldin`}</span>
            <div className="h-3 flex-1 rounded-sm bg-steel/60">
              <div
                className={`h-3 rounded-sm ${n === 0 ? "" : w.weeksAgo === 0 ? "bg-zar/85" : "bg-zar/55"}`}
                style={{ width: `${Math.round((n / max) * 100)}%` }}
              />
            </div>
            <span className="w-48 shrink-0 text-dust">
              {w.quizzes} test · {w.chats} suhbat · <span className="text-parchment">{w.xp} XP</span>
            </span>
          </div>
        );
      })}
    </div>
  );
}

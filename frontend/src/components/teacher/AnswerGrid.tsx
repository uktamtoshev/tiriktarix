"use client";

import { questionText, QuestionGrid } from "@/lib/teacher";
import type { Lang } from "@/lib/lang";

const TXT = {
  uz: {
    pupil: "O'quvchi",
    correctPct: "% to'g'ri",
    ok: "To'g'ri",
    wrong: "Xato",
    empty: "Javob yo'q",
    legend: "Savollar",
    caption: "Savollar bo'yicha: o'quvchi × savol",
    noData: "Hali savollarga javoblar yo'q.",
  },
  ru: {
    pupil: "Ученик",
    correctPct: "% верных",
    ok: "Верно",
    wrong: "Ошибка",
    empty: "Нет ответа",
    legend: "Вопросы",
    caption: "По вопросам: ученик × вопрос",
    noData: "Ответов на вопросы пока нет.",
  },
  en: {
    pupil: "Pupil",
    correctPct: "% correct",
    ok: "Correct",
    wrong: "Wrong",
    empty: "No answer",
    legend: "Questions",
    caption: "By question: pupil × question",
    noData: "No answers to the questions yet.",
  },
};

/**
 * Ustun bo'yicha to'g'ri javoblar ulushi (butun foiz): to'g'ri / javob berganlar.
 * Hech kim javob bermagan ustun — null (0 % emas: «hali ma'lumot yo'q»).
 */
export function columnPercents(grid: QuestionGrid): (number | null)[] {
  return grid.questions.map((q) => {
    let ok = 0;
    let answered = 0;
    for (const p of grid.pupils) {
      const cell = grid.cells[String(p.profileId)]?.[String(q.id)];
      if (cell === "OK") ok++;
      if (cell === "OK" || cell === "WRONG") answered++;
    }
    return answered === 0 ? null : Math.round((100 * ok) / answered);
  });
}

/**
 * Ustun × o'quvchi × savol jadvali (B57): ✔ yashil, ✕ qizil, javob yo'q — bo'sh.
 * Belgi rang bilan birga ma'noni o'zi aytadi (aria-label), pastda har ustun uchun
 * to'g'ri javoblar foizi. Ustun sarlavhasi — savol raqami, to'liq matn `title` da va
 * jadval ostidagi ro'yxatda (telefonda `title` ko'rinmaydi).
 */
export default function AnswerGrid({ grid, lang }: { grid: QuestionGrid; lang: Lang }) {
  const t = TXT[lang] ?? TXT.uz;
  if (grid.questions.length === 0 || grid.pupils.length === 0) {
    return <p className="text-sm text-dust">{t.noData}</p>;
  }
  const percents = columnPercents(grid);

  return (
    <div className="space-y-4">
      <div className="relative overflow-x-auto">
        <table className="w-full min-w-max border-collapse text-sm">
          <caption className="sr-only">{t.caption}</caption>
          <thead>
            <tr className="text-[11px] font-semibold uppercase tracking-[0.14em] text-dust">
              <th scope="col" className="sticky left-0 bg-basalt px-3 py-2 text-left">{t.pupil}</th>
              {grid.questions.map((q, i) => (
                <th key={q.id} scope="col" title={questionText(q, lang)} className="px-3 py-2 text-center">
                  {i + 1}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {grid.pupils.map((p) => (
              <tr key={p.profileId} className="border-t border-zar/10">
                <th scope="row" className="sticky left-0 whitespace-nowrap bg-basalt px-3 py-2 text-left font-semibold text-marble">
                  {p.name}
                </th>
                {grid.questions.map((q) => {
                  const cell = grid.cells[String(p.profileId)]?.[String(q.id)];
                  const label = cell === "OK" ? t.ok : cell === "WRONG" ? t.wrong : t.empty;
                  return (
                    <td
                      key={q.id}
                      title={`${p.name} · ${label}`}
                      data-cell={cell ?? "EMPTY"}
                      className={`min-h-[44px] px-3 py-2 text-center font-bold ${
                        cell === "OK"
                          ? "bg-feruza/15 text-feruza-bright"
                          : cell === "WRONG"
                            ? "bg-qon/20 text-[#e8a99f]"
                            : "text-dust"
                      }`}
                    >
                      <span aria-hidden>{cell === "OK" ? "✔" : cell === "WRONG" ? "✕" : ""}</span>
                      <span className="sr-only">{label}</span>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t border-zar/25 text-xs">
              <th scope="row" className="sticky left-0 bg-basalt px-3 py-2 text-left font-semibold text-zar-bright">{t.correctPct}</th>
              {percents.map((pct, i) => (
                <td key={grid.questions[i].id} data-pct={pct ?? ""} className="px-3 py-2 text-center font-semibold text-parchment">
                  {pct === null ? "—" : `${pct}%`}
                </td>
              ))}
            </tr>
          </tfoot>
        </table>
      </div>

      <div>
        <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-dust">{t.legend}</p>
        <ol className="space-y-1 text-xs text-parchment">
          {grid.questions.map((q, i) => (
            <li key={q.id} className="flex gap-2">
              <span className="w-5 shrink-0 text-right font-display font-bold text-zar-bright">{i + 1}.</span>
              <span>{questionText(q, lang)}</span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

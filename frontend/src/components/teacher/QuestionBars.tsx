"use client";

import { correctAnswerText, questionOptions, QuestionStat } from "@/lib/teacher";
import type { Lang } from "@/lib/lang";

const TXT = {
  uz: {
    noAnswer: "javobsiz",
    correct: "To'g'ri javob",
    viewCard: "Kartani ko'rish →",
    hints: (n: number) => `Maslahat bilan: ${n}`,
    pickedTimes: (letter: string, text: string, n: number, right: boolean) =>
      `${letter}: ${text} — ${n} marta${right ? " (to'g'ri)" : ""}`,
    group: "Javoblar taqsimoti",
  },
  ru: {
    noAnswer: "без ответа",
    correct: "Правильный ответ",
    viewCard: "Открыть карточку →",
    hints: (n: number) => `С подсказкой: ${n}`,
    pickedTimes: (letter: string, text: string, n: number, right: boolean) =>
      `${letter}: ${text} — ${n} раз${right ? " (верный)" : ""}`,
    group: "Распределение ответов",
  },
  en: {
    noAnswer: "no answer",
    correct: "Correct answer",
    viewCard: "Open the card →",
    hints: (n: number) => `With a hint: ${n}`,
    pickedTimes: (letter: string, text: string, n: number, right: boolean) =>
      `${letter}: ${text} — ${n} time${n === 1 ? "" : "s"}${right ? " (correct)" : ""}`,
    group: "Answer distribution",
  },
};

const LETTERS = "ABCDEFGH";

/**
 * Savol bo'yicha javoblar taqsimoti (B57): har variant uchun mini-bar — kenglik
 * barcha urinishlarga nisbatan ulush. To'g'ri variant yashil, xato tanlanganlar
 * qizil, hech kim tanlamagani xira. Pastda to'g'ri javob matni va fakt kartochkasiga
 * havola. Bar rang bilan birga harf va raqam bilan ham yoziladi (faqat rangga tayanmaydi).
 */
export default function QuestionBars({ stat, lang }: { stat: QuestionStat; lang: Lang }) {
  const t = TXT[lang] ?? TXT.uz;
  const options = questionOptions(stat, lang);
  // Bar uzunligi variantlar soniga qarab: 4 dan farqli savollar ham chiziladi
  const max = Math.max(1, ...stat.distribution);
  const noAnswer = stat.distribution[options.length] ?? 0;

  return (
    <div className="min-w-[18rem] space-y-1.5" role="group" aria-label={t.group}>
      {options.map((text, i) => {
        const n = stat.distribution[i] ?? 0;
        const right = i === stat.correctIndex;
        const tone = right ? "bg-feruza/75" : n > 0 ? "bg-qon/70" : "bg-steel/80";
        return (
          <div
            key={i}
            className="flex items-center gap-2 text-[11px]"
            title={t.pickedTimes(LETTERS[i] ?? String(i + 1), text, n, right)}
          >
            <span aria-hidden className={`w-4 shrink-0 font-display font-bold ${right ? "text-feruza-bright" : "text-dust"}`}>
              {LETTERS[i] ?? i + 1}
            </span>
            {/* Variant matni ko'rinib turadi (sichqonchasiz qurilmalarda title ishlamaydi). Kesilmaydi,
                ikkinchi qatorga o'tadi: 375 px da «Farg'ona vodiysida» 80 px ga sig'may qirqilardi */}
            <span aria-hidden className={`w-24 shrink-0 break-words leading-tight sm:w-28 ${right ? "text-feruza-bright" : "text-dust"}`}>
              {text}
            </span>
            <div className="h-2.5 min-w-[2rem] flex-1 rounded-sm bg-steel/50" aria-hidden>
              <div className={`h-2.5 rounded-sm ${tone}`} style={{ width: `${n === 0 ? 0 : Math.max(4, Math.round((n / max) * 100))}%` }} />
            </div>
            <span aria-hidden className="w-6 shrink-0 text-right tabular-nums text-parchment">{n}</span>
            <span className="sr-only">{t.pickedTimes(LETTERS[i] ?? String(i + 1), text, n, right)}</span>
          </div>
        );
      })}
      {noAnswer > 0 && (
        <div className="flex items-center gap-2 text-[11px]" title={`${t.noAnswer}: ${noAnswer}`}>
          <span className="w-4 shrink-0 font-display font-bold text-dust">—</span>
          <div className="h-2.5 flex-1 rounded-sm bg-steel/50" aria-hidden>
            <div className="h-2.5 rounded-sm bg-dust/50" style={{ width: `${Math.max(4, Math.round((noAnswer / max) * 100))}%` }} />
          </div>
          <span className="w-6 shrink-0 text-right tabular-nums text-parchment">{noAnswer}</span>
          <span className="sr-only">{t.noAnswer}</span>
        </div>
      )}
      <p className="pt-1 text-[11px] text-dust">
        {t.correct}: <span className="font-semibold text-feruza-bright">{correctAnswerText(stat, lang)}</span>
      </p>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        {stat.hintUsed > 0 && <span className="text-[11px] text-dust">{t.hints(stat.hintUsed)}</span>}
        {stat.factCardId !== null && (
          <a
            href={`/kutubxona?karta=${stat.factCardId}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center text-[11px] font-semibold text-zar-bright underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-zar"
          >
            {t.viewCard}
          </a>
        )}
      </div>
    </div>
  );
}

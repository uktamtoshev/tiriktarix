"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { answerProbe, ProbeQuestion, ProbeResult, startProbe, tellMascot } from "@/lib/api";
import Button, { ButtonLink } from "@/components/ui/Button";
import type { MedallionAccent } from "@/components/ui/HeroMedallion";
import { CornerFrame } from "@/components/ui/Ornament";
import { useLang, useT } from "@/lib/lang";
import { useLite } from "@/lib/lite";

/**
 * «Meni sinab ko'r» (B19): ajdod suhbatda aytganidan bolaga savol beradi.
 *
 * Savol ajdodning o'z xabari kabi pergamentda chiqadi. Javob — uchta variantdan
 * biri yoki o'zi yozgan matn (server kalit so'zlar bo'yicha tekshiradi). Natijada
 * kartochkaning O'Z matni va manbasi ko'rsatiladi — hech narsa to'qilmaydi.
 * Noto'g'ri javobda «xato» emas, «kartochkada shunday yozilgan» deyiladi.
 */

/** Erkin javob maydonining uzunligi (serverdagi @Size bilan bir xil). */
const TEXT_MAX = 300;

const TXT = {
  ru: {
    title: "Проверь меня",
    ask: (name: string) => `${name} спрашивает:`,
    pickHint: "Какой ответ верный? Выбери вариант или напиши сам",
    write: "Напишу сам",
    options: "Выбрать из вариантов",
    send: "Ответить",
    writeLabel: "Твой ответ",
    correct: "Верно! На пергаменте поставлена печать",
    wrong: "В этот раз нет. В карточке сказано так:",
    source: "Источник",
    xp: (n: number) => `+${n} XP`,
    again: "Ещё вопрос",
    loadFail: "У этого предка пока мало карточек для проверки",
    connectionFail: "Не удалось загрузить вопрос. Попробуй ещё раз.",
    signInFail: "Проверка привязана к аккаунту — войди, чтобы продолжить.",
    signIn: "Войти",
    answerFail: "Ответ не отправился. Попробуй ещё раз.",
    loading: "Предок обдумывает вопрос…",
    mascotCorrect: "Верно! Предок гордится тобой!",
    mascotWrong: "Ничего! Теперь ты знаешь точно — вернёмся к этому позже.",
  },
  en: {
    title: "Test me",
    ask: (name: string) => `${name} asks:`,
    pickHint: "Which answer is correct? Pick an option or write your own",
    write: "I'll write it myself",
    options: "Choose from options",
    send: "Answer",
    writeLabel: "Your answer",
    correct: "Correct! A seal is stamped on the parchment",
    wrong: "Not this time. The card says:",
    source: "Source",
    xp: (n: number) => `+${n} XP`,
    again: "Another question",
    loadFail: "This ancestor has too few cards for a check yet",
    connectionFail: "Could not load the question. Try again.",
    signInFail: "The check is tied to an account — sign in to continue.",
    signIn: "Sign in",
    answerFail: "The answer was not sent. Try again.",
    loading: "The ancestor is thinking about the question…",
    mascotCorrect: "Correct! The ancestor is proud of you!",
    mascotWrong: "It's fine! Now you know for sure — we'll come back to it later.",
  },
  uz: {
    title: "Meni sinab ko'r",
    ask: (name: string) => `${name} so'raydi:`,
    pickHint: "Qaysi javob to'g'ri? Variantni tanla yoki o'zing yoz",
    write: "O'zim yozaman",
    options: "Variantlardan tanlayman",
    send: "Javob berish",
    writeLabel: "Sening javobing",
    correct: "To'g'ri! Pergamentga muhr bosildi",
    wrong: "Bu safar emas. Kartochkada shunday yozilgan:",
    source: "Manba",
    xp: (n: number) => `+${n} XP`,
    again: "Yana savol",
    loadFail: "Bu ajdodda sinov uchun kartochka yetarli emas",
    connectionFail: "Savol yuklanmadi. Yana urinib ko'r.",
    signInFail: "Sinov hisobingga bog'langan — davom etish uchun hisobingga kir.",
    signIn: "Kirish",
    answerFail: "Javob yuborilmadi. Yana urinib ko'r.",
    loading: "Ajdod savolni o'ylamoqda…",
    mascotCorrect: "To'g'ri! Ajdod sendan faxrlanadi!",
    mascotWrong: "Hechqisi yo'q! Endi aniq bilasan — keyinroq yana qaytamiz.",
  },
};

const ACCENT_TEXT: Record<MedallionAccent, string> = {
  zar: "text-zar",
  feruza: "text-feruza-bright",
  nil: "text-[#9fb8e0]",
  qon: "text-[#e0a094]",
};

type Phase = "loading" | "question" | "answering" | "result" | "error";

/** Surg'uch muhr — manba belgisi (suhbatdagi javob bilan bir xil). */
function Seal({ accent }: { accent: MedallionAccent }) {
  return (
    <span aria-hidden className={ACCENT_TEXT[accent]}>
      <svg viewBox="0 0 24 24" className="mt-px h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.4">
        <circle cx="12" cy="12" r="9" />
        <path d="M12 5.5 L13.8 10 L18 12 L13.8 14 L12 18.5 L10.2 14 L6 12 L10.2 10 Z" strokeOpacity="0.7" />
      </svg>
    </span>
  );
}

export default function ProbeCard({
  slug,
  heroName,
  accent,
  onDone,
  onAgain,
  onFail,
}: {
  slug: string;
  heroName: string;
  accent: MedallionAccent;
  /** Javob natijasi kelganda bir marta chaqiriladi. */
  onDone: (result: ProbeResult) => void;
  /** «Yana savol» bosilganda; berilmasa tugma chizilmaydi. */
  onAgain?: () => void;
  /** Savol yuklanmasa chaqiriladi — sahifa «Meni sinab ko'r» tugmasini qayta ochadi. */
  onFail?: () => void;
}) {
  const t = useT(TXT);
  const { lang } = useLang();
  const lite = useLite();
  const [phase, setPhase] = useState<Phase>("loading");
  const [question, setQuestion] = useState<ProbeQuestion | null>(null);
  const [result, setResult] = useState<ProbeResult | null>(null);
  const [writing, setWriting] = useState(false);
  const [text, setText] = useState("");
  const [failed, setFailed] = useState<"load" | "connection" | "signIn" | null>(null);
  const [answerFailed, setAnswerFailed] = useState(false);
  const [againUsed, setAgainUsed] = useState(false);
  // onDone har chizishda yangi bo'lishi mumkin — effektga bog'lamaymiz
  const doneRef = useRef(onDone);
  const failRef = useRef(onFail);
  useEffect(() => {
    doneRef.current = onDone;
    failRef.current = onFail;
  }, [onDone, onFail]);

  useEffect(() => {
    let cancelled = false;
    startProbe(slug)
      .then((q) => {
        if (cancelled) return;
        setQuestion(q);
        setPhase("question");
      })
      .catch((e: unknown) => {
        if (cancelled) return;
        // 404 — kartochka yetarli emas; 403 — qurilma hisobga bog'langan, bola chiqib ketgan
        // (qayta urinish yordam bermaydi, kirish kerak); boshqa xato — aloqa
        const status = (e as { status?: number } | null)?.status;
        setFailed(status === 404 ? "load" : status === 403 ? "signIn" : "connection");
        setPhase("error");
        failRef.current?.();
      });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  const submit = useCallback(
    async (chosenIndex: number | null, free: string | null) => {
      if (!question) return;
      setPhase("answering");
      setAnswerFailed(false);
      try {
        const r = await answerProbe(slug, question.probeId, chosenIndex, free);
        setResult(r);
        setPhase("result");
        if (r.correct) {
          tellMascot("celebrate", t.mascotCorrect);
        } else {
          // «Xafa» emas: bola xato qilsa ham yo'lini yo'qotmasin
          tellMascot("happy", t.mascotWrong);
        }
        if (typeof window !== "undefined") {
          window.dispatchEvent(new Event("tirik-xp"));
        }
        doneRef.current(r);
      } catch {
        setAnswerFailed(true);
        setPhase("question");
      }
    },
    [question, slug, t],
  );

  const reveal = lite ? "" : "tt-reveal";

  if (phase === "loading") {
    return (
      <div className={`${reveal} flex justify-start`} role="status">
        <div className="flex items-center gap-2 rounded-md border border-zar/25 bg-steel/70 px-4 py-3">
          <span className="typing-dot" />
          <span className="typing-dot" />
          <span className="typing-dot" />
          <span className="sr-only">{t.loading}</span>
        </div>
      </div>
    );
  }

  if (phase === "error") {
    return (
      <div className={`${reveal} flex justify-start`}>
        <div className="relative max-w-[88%] rounded-md border border-dashed border-zar/40 bg-obsidian/50 px-5 py-4 text-center">
          <CornerFrame />
          <p role="status" className="font-quote text-lg italic leading-relaxed text-zar/85">
            {failed === "load" ? t.loadFail : failed === "signIn" ? t.signInFail : t.connectionFail}
          </p>
          {failed === "signIn" && (
            <ButtonLink href="/kirish" variant="zar" size="sm" className="mt-3 min-h-[44px]">
              {t.signIn}
            </ButtonLink>
          )}
        </div>
      </div>
    );
  }

  if (!question) return null;

  const questionText =
    (lang === "ru" && question.questionRu) || (lang === "en" && question.questionEn) || question.questionUz;
  const options =
    (lang === "ru" && question.optionsRu) || (lang === "en" && question.optionsEn) || question.optionsUz;

  if (phase === "result" && result) {
    const factText = (lang === "ru" && result.factRu) || (lang === "en" && result.factEn) || result.factUz;
    const sourceLine = result.source ? (
      <p className="mt-3 flex items-start gap-2 border-t border-[#7a5f1c]/30 pt-2.5 text-xs text-[#5c4a1e]">
        <Seal accent={accent} />
        <span>
          <span className="sr-only">{t.source}: </span>
          {result.source}
        </span>
      </p>
    ) : null;

    return (
      <div className={`${reveal} flex flex-col items-start gap-2`}>
        {result.correct ? (
          <div className="tt-parchment-surface max-w-[88%] rounded-bl-sm px-5 py-4" role="status">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-semibold text-[#3a2f14]">{t.correct}</p>
              {result.xpEarned > 0 && (
                <span className="rounded-sm border border-[#7a5f1c]/50 bg-[#c8a247]/25 px-2 py-0.5 font-display text-[11px] font-bold tracking-[0.08em] text-[#3a2f14]">
                  {t.xp(result.xpEarned)}
                </span>
              )}
            </div>
            <p className="mt-2 text-sm leading-relaxed">{factText}</p>
            {sourceLine}
          </div>
        ) : (
          <div
            className="relative max-w-[88%] rounded-md border border-dashed border-zar/40 bg-obsidian/50 px-5 py-4"
            role="status"
          >
            <CornerFrame />
            <p className="text-sm font-semibold text-zar/90">{t.wrong}</p>
            <p className="mt-2 font-quote text-lg italic leading-relaxed text-parchment">{factText}</p>
            {result.source && (
              <p className="mt-3 flex items-start gap-2 border-t border-zar/20 pt-2.5 text-xs text-dust">
                <Seal accent={accent} />
                <span>
                  <span className="sr-only">{t.source}: </span>
                  {result.source}
                </span>
              </p>
            )}
          </div>
        )}
        {onAgain && !againUsed && (
          <Button
            type="button"
            variant="steel"
            size="sm"
            className="min-h-[44px]"
            onClick={() => {
              setAgainUsed(true);
              onAgain();
            }}
          >
            {t.again}
          </Button>
        )}
      </div>
    );
  }

  const busy = phase === "answering";
  return (
    <div className={`${reveal} flex flex-col items-start gap-2`}>
      <div className="tt-parchment-surface w-full max-w-[88%] rounded-bl-sm px-5 py-4">
        <p className="font-display text-[10px] font-semibold uppercase tracking-[0.24em] text-[#7a5f1c]">
          {t.title}
        </p>
        <p className="mt-1 text-xs text-[#5c4a1e]">{t.ask(heroName)}</p>
        <p className="mt-2 text-base font-semibold leading-relaxed text-[#2b2415]">{questionText}</p>
        <p className="mt-3 text-xs text-[#5c4a1e]">{t.pickHint}</p>

        {!writing ? (
          <div className="mt-3 grid gap-2" role="group" aria-label={t.title}>
            {options.map((opt, i) => (
              <button
                key={i}
                type="button"
                disabled={busy}
                onClick={() => submit(i, null)}
                className="flex min-h-[44px] items-start gap-3 rounded-md border border-[#7a5f1c]/40 bg-[#fffaf0]/60 px-3 py-2.5 text-left text-sm leading-relaxed text-[#2b2415] transition-colors hover:border-[#7a5f1c] hover:bg-[#fffaf0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7a5f1c] disabled:cursor-not-allowed disabled:opacity-60"
              >
                <span
                  aria-hidden
                  className="grid h-6 w-6 shrink-0 place-items-center rounded-sm border border-[#7a5f1c]/50 bg-[#c8a247]/20 font-display text-[11px] font-bold text-[#3a2f14]"
                >
                  {String.fromCharCode(65 + i)}
                </span>
                <span>{opt}</span>
              </button>
            ))}
          </div>
        ) : (
          <form
            className="mt-3 space-y-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (text.trim() && !busy) submit(null, text.trim());
            }}
          >
            <label className="block text-xs font-semibold text-[#5c4a1e]" htmlFor={`probe-text-${question.probeId}`}>
              {t.writeLabel}
            </label>
            <input
              id={`probe-text-${question.probeId}`}
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={TEXT_MAX}
              autoComplete="off"
              enterKeyHint="send"
              disabled={busy}
              className="min-h-[44px] w-full rounded-md border border-[#7a5f1c]/50 bg-[#fffaf0]/80 px-3 py-2 text-sm text-[#2b2415] outline-none focus:border-[#7a5f1c]"
            />
            <Button
              type="submit"
              variant="zar"
              size="sm"
              className="min-h-[44px]"
              disabled={busy || !text.trim()}
            >
              {t.send}
            </Button>
          </form>
        )}

        <button
          type="button"
          disabled={busy}
          onClick={() => setWriting((w) => !w)}
          aria-pressed={writing}
          className="mt-3 min-h-[44px] rounded-sm border border-[#7a5f1c]/45 px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5c4a1e] transition-colors hover:border-[#7a5f1c] hover:text-[#3a2f14] disabled:opacity-60"
        >
          {writing ? t.options : t.write}
        </button>

        {answerFailed && (
          <p role="alert" className="mt-2 text-xs font-semibold text-[#8a2b20]">
            {t.answerFail}
          </p>
        )}
      </div>
    </div>
  );
}

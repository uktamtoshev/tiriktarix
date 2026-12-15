"use client";

import Link from "next/link";
import { swipeVerdict } from "@/lib/swipe";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLang, useT } from "@/lib/lang";
import { formatYear } from "@/lib/eras";
import { inLang, kitHeroName, kitQuestionView, type LessonKit } from "@/lib/teacher";

const TXT = {
  uz: {
    back: "← Darsga qaytish",
    prev: "Orqaga",
    next: "Oldinga",
    reveal: "Javobni ko'rsatish",
    fullscreen: "To'liq ekran",
    exitFullscreen: "Ekrandan chiqish",
    events: "Davr voqealari",
    heroes: "Davr ajdodlari",
    questionsIntro: (n: number) => `${n} ta savol — javobni sinf bilan birga toping`,
    correct: "To'g'ri javob",
    end: "Dars tugadi",
    endHint: "Rahmat! Endi sinf jangi yoki topshiriqqa o'tishingiz mumkin.",
    counter: (i: number, n: number) => `${i} / ${n}`,
    hint: "Bo'sh joy yoki → — keyingisi, ← — orqaga, F — to'liq ekran",
    questionOf: (i: number, n: number) => `Savol ${i} / ${n}`,
    slides: "Dars slaydlari",
  },
  ru: {
    back: "← Назад к уроку",
    prev: "Назад",
    next: "Дальше",
    reveal: "Показать ответ",
    fullscreen: "На весь экран",
    exitFullscreen: "Выйти из полноэкранного режима",
    events: "События эпохи",
    heroes: "Предки эпохи",
    questionsIntro: (n: number) => `${n} вопросов — найдите ответ вместе с классом`,
    correct: "Верный ответ",
    end: "Урок окончен",
    endHint: "Спасибо! Теперь можно перейти к битве класса или к заданию.",
    counter: (i: number, n: number) => `${i} / ${n}`,
    hint: "Пробел или → — дальше, ← — назад, F — полный экран",
    questionOf: (i: number, n: number) => `Вопрос ${i} / ${n}`,
    slides: "Слайды урока",
  },
  en: {
    back: "← Back to the lesson",
    prev: "Back",
    next: "Next",
    reveal: "Show the answer",
    fullscreen: "Full screen",
    exitFullscreen: "Exit full screen",
    events: "Events of the era",
    heroes: "Ancestors of the era",
    questionsIntro: (n: number) => `${n} questions — find the answer together with the class`,
    correct: "Correct answer",
    end: "Lesson over",
    endHint: "Thank you! Now you can move on to the class battle or an assignment.",
    counter: (i: number, n: number) => `${i} / ${n}`,
    hint: "Space or → — next, ← — back, F — full screen",
    questionOf: (i: number, n: number) => `Question ${i} / ${n}`,
    slides: "Lesson slides",
  },
};

type Slide =
  | { kind: "title" }
  | { kind: "events" }
  | { kind: "heroes" }
  | { kind: "intro" }
  | { kind: "question"; index: number }
  | { kind: "end" };

const LETTERS = "ABCDEFGH";

/** Slaydlar tartibi: sarlavha → voqealar → ajdodlar → savollar → yakun. Bo'sh bo'limlar tushirib qoldiriladi. */
export function buildSlides(kit: LessonKit): Slide[] {
  const out: Slide[] = [{ kind: "title" }];
  if (kit.events.length > 0) out.push({ kind: "events" });
  if (kit.heroes.length > 0) out.push({ kind: "heroes" });
  if (kit.questions.length > 0) {
    out.push({ kind: "intro" });
    kit.questions.forEach((_, index) => out.push({ kind: "question", index }));
  }
  out.push({ kind: "end" });
  return out;
}

/**
 * «Slaydlar» (B92): «Bugungi dars» to'plamidan proyektor uchun slayd-shou. Bo'sh joy / → — keyingisi
 * (savolda avval javob ochiladi), ← — orqaga, F — to'liq ekran. Yangi ma'lumot kerak emas.
 */
export default function KitSlides({ kit, backHref }: { kit: LessonKit; backHref: string }) {
  const t = useT(TXT);
  const { lang } = useLang();
  const slides = useMemo(() => buildSlides(kit), [kit]);
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [full, setFull] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const swipeStart = useRef<{ x: number; y: number } | null>(null);

  const slide = slides[index];
  const isQuestion = slide.kind === "question";

  const next = useCallback(() => {
    if (slides[index].kind === "question" && !revealed) {
      setRevealed(true);
      return;
    }
    if (index < slides.length - 1) {
      setIndex(index + 1);
      setRevealed(false);
    }
  }, [index, revealed, slides]);

  const prev = useCallback(() => {
    if (revealed) {
      setRevealed(false);
      return;
    }
    if (index > 0) {
      setIndex(index - 1);
      setRevealed(false);
    }
  }, [index, revealed]);

  const toggleFull = useCallback(() => {
    const el = root.current;
    if (!el) return;
    if (document.fullscreenElement) void document.exitFullscreen?.();
    else void el.requestFullscreen?.().catch(() => undefined);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === "ArrowRight" || e.key === "PageDown" || e.key === " ") {
        e.preventDefault();
        next();
      } else if (e.key === "ArrowLeft" || e.key === "PageUp") {
        e.preventDefault();
        prev();
      } else if (e.key === "f" || e.key === "F") {
        toggleFull();
      }
    };
    const onFs = () => setFull(!!document.fullscreenElement);
    window.addEventListener("keydown", onKey);
    document.addEventListener("fullscreenchange", onFs);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("fullscreenchange", onFs);
    };
  }, [next, prev, toggleFull]);

  const era = inLang(kit.eraNameRu, kit.eraNameUz, lang);
  const total = kit.questions.length;
  let body: React.ReactNode = null;

  if (slide.kind === "title") {
    body = (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
        <p className="font-display text-sm uppercase tracking-[0.3em] text-zar/90">{t.slides}</p>
        <h1 className="font-display text-4xl font-bold uppercase tracking-[0.06em] text-marble sm:text-6xl">{era}</h1>
      </div>
    );
  } else if (slide.kind === "events") {
    body = (
      <div className="flex flex-1 flex-col justify-center gap-6">
        <h2 className="font-display text-2xl font-bold uppercase tracking-[0.1em] text-zar-bright sm:text-4xl">{t.events}</h2>
        <ul className="space-y-4">
          {[...kit.events]
            .sort((a, b) => a.yearFrom - b.yearFrom)
            .map((e) => (
              <li key={e.id} className="flex min-w-0 items-baseline gap-4 text-xl text-parchment sm:text-3xl">
                <span className="w-32 shrink-0 font-display font-bold text-zar-bright sm:w-44">{formatYear(e.yearFrom, lang)}</span>
                <span className="min-w-0 break-words">{inLang(e.titleRu, e.titleUz, lang)}</span>
              </li>
            ))}
        </ul>
      </div>
    );
  } else if (slide.kind === "heroes") {
    body = (
      <div className="flex flex-1 flex-col justify-center gap-6">
        <h2 className="font-display text-2xl font-bold uppercase tracking-[0.1em] text-zar-bright sm:text-4xl">{t.heroes}</h2>
        <ul className="grid gap-4 sm:grid-cols-3">
          {kit.heroes.map((h) => (
            <li key={h.slug} className="min-w-0 rounded-sm border border-zar/25 bg-steel/50 p-4">
              <p className="break-words font-display text-xl font-bold text-marble sm:text-2xl">{inLang(h.nameRu, h.nameUz, lang)}</p>
              {(h.titleUz || h.titleRu) && (
                <p className="mt-1 break-words text-base text-dust">{inLang(h.titleRu, h.titleUz ?? "", lang)}</p>
              )}
            </li>
          ))}
        </ul>
      </div>
    );
  } else if (slide.kind === "intro") {
    body = (
      <div className="flex flex-1 items-center justify-center text-center">
        <p className="font-display text-3xl font-bold text-marble sm:text-5xl">{t.questionsIntro(total)}</p>
      </div>
    );
  } else if (slide.kind === "question") {
    const q = kit.questions[slide.index];
    const v = kitQuestionView(q, lang);
    const hero = kitHeroName(q, lang);
    body = (
      <div className="flex flex-1 flex-col justify-center gap-5">
        <p className="font-display text-xs uppercase tracking-[0.25em] text-zar/90">
          {t.questionOf(slide.index + 1, total)}
          {hero ? ` · ${hero}` : ""}
        </p>
        <h2 className="break-words text-2xl font-bold text-marble sm:text-4xl">{v.text}</h2>
        <ol className="grid gap-3 sm:grid-cols-2">
          {v.options.map((o, j) => {
            const good = revealed && j === q.correctIndex;
            return (
              <li
                key={j}
                data-correct={good ? "true" : undefined}
                className={`flex min-w-0 items-start gap-3 rounded-sm border p-3 text-lg sm:text-2xl ${good ? "border-emerald-400 bg-emerald-500/20 text-marble" : revealed ? "border-zar/10 text-dust" : "border-zar/25 text-parchment"}`}
              >
                <span className="font-display font-bold text-zar-bright">{LETTERS[j] ?? j + 1}</span>
                <span className="min-w-0 break-words">{o}</span>
              </li>
            );
          })}
        </ol>
        {revealed && v.explanation && (
          <p className="break-words rounded-sm border border-zar/20 bg-steel/50 p-3 text-base text-parchment sm:text-xl" data-testid="slide-explanation">
            <b className="text-zar-bright">{t.correct}: </b>
            {LETTERS[q.correctIndex] ?? q.correctIndex + 1}. {v.explanation}
          </p>
        )}
      </div>
    );
  } else {
    body = (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
        <p className="font-display text-4xl font-bold text-marble sm:text-5xl">{t.end}</p>
        <p className="text-lg text-dust">{t.endHint}</p>
      </div>
    );
  }

  const btn =
    "inline-flex min-h-[44px] items-center rounded-sm border border-zar/30 px-4 text-sm font-semibold text-zar-bright hover:bg-zar/10 disabled:opacity-40";
  return (
    <div
      ref={root}
      role="region"
      aria-label={t.slides}
      className="relative flex min-h-[calc(100dvh-8rem)] min-w-0 flex-col gap-4 rounded-sm border border-zar/20 bg-obsidian p-4 sm:p-8"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link href={backHref} className="inline-flex min-h-[44px] items-center text-xs font-semibold text-zar-bright underline-offset-4 hover:underline">
          {t.back}
        </Link>
        <span className="text-xs text-dust" aria-live="polite">
          {t.counter(index + 1, slides.length)}
        </span>
        <button type="button" className={btn} onClick={toggleFull}>
          {full ? t.exitFullscreen : t.fullscreen}
        </button>
      </div>

      {/* Telefonda (M11.6) barmoq bilan varaqlanadi: chapga — keyingi, o'ngga — oldingi */}
      <div
        className="flex min-w-0 flex-1 touch-pan-y flex-col"
        data-testid="slide-body"
        onPointerDown={(e) => {
          swipeStart.current = { x: e.clientX, y: e.clientY };
        }}
        onPointerUp={(e) => {
          const s = swipeStart.current;
          swipeStart.current = null;
          if (!s) return;
          const v = swipeVerdict(e.clientX - s.x, e.clientY - s.y);
          if (v === "unknown") next();
          else if (v === "known" && !(index === 0 && !revealed)) prev();
        }}
      >
        {body}
      </div>

      {/* Telefonda tugmalar pastda yopishadi — uzun slaydda ham qo'l ostida */}
      <div className="flex flex-wrap items-center justify-between gap-2 max-md:sticky max-md:bottom-0 max-md:-mx-4 max-md:-mb-4 max-md:bg-obsidian/95 max-md:px-4 max-md:pb-[max(0.75rem,env(safe-area-inset-bottom))] max-md:pt-2">
        <button type="button" className={btn} onClick={prev} disabled={index === 0 && !revealed}>
          {t.prev}
        </button>
        <span className="hidden text-[11px] text-dust sm:inline">{t.hint}</span>
        <button type="button" className={btn} onClick={next} disabled={index === slides.length - 1}>
          {isQuestion && !revealed ? t.reveal : t.next}
        </button>
      </div>
    </div>
  );
}

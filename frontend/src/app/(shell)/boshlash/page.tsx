"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { SubmitResult, getClientId, getToken } from "@/lib/api";
import { GRADE_OPTIONS, getGrade, setGrade } from "@/lib/grade";
import { randomMascot } from "@/lib/mascots";
import { StarterDone, loadDone, loadMascot, saveDone, saveMascot, toDone } from "@/lib/starter";
import { useT } from "@/lib/lang";
import { useLite } from "@/lib/lite";
import MascotPicker from "@/components/mascots/MascotPicker";
import StarterQuiz from "@/components/onboarding/StarterQuiz";
import FirstChest from "@/components/onboarding/FirstChest";
import QuickRegister from "@/components/onboarding/QuickRegister";
import Button from "@/components/ui/Button";
import Panel from "@/components/ui/Panel";

/**
 * «Boshlash» (B34): ro'yxatdan o'tishdan OLDIN birinchi g'alaba — 3 daqiqada.
 *
 * 1) maskot, 2) sinf, 3) rasmli 3 savol, 4) birinchi sandiq va «Natijani saqlab
 * qo'yamizmi?». Saqlash ekraniga qadar birorta matn maydoni yo'q. Allaqachon kirgan
 * bola /profil ga o'tkaziladi; sandiqni ochgan mehmon sahifani qayta ochsa, to'g'ridan-to'g'ri
 * saqlash ekrani chiqadi.
 */

const TXT = {
  ru: {
    stepAria: (n: number, total: number) => `Шаг ${n} из ${total}`,
    mascotTitle: "Выбери маскота",
    next: "Дальше →",
    gradeTitle: "В каком ты классе?",
    gradeUnit: (n: number) => `${n} класс`,
    other: "Другой",
    gradesAria: "Класс",
    gradeHint: "Так мы начнём с нужной эпохи.",
    back: "← Назад",
    loading: "Одну секунду…",
    haveAccount: "У меня уже есть аккаунт",
    teacher: "Я учитель",
    otherWays: "Другие способы",
  },
  en: {
    stepAria: (n: number, total: number) => `Step ${n} of ${total}`,
    mascotTitle: "Choose a mascot",
    next: "Next →",
    gradeTitle: "Which grade are you in?",
    gradeUnit: (n: number) => `Grade ${n}`,
    other: "Other",
    gradesAria: "Grade",
    gradeHint: "That way we start with the right era.",
    back: "← Back",
    loading: "Just a second…",
    haveAccount: "I already have an account",
    teacher: "I am a teacher",
    otherWays: "Other ways",
  },
  uz: {
    stepAria: (n: number, total: number) => `${total} qadamdan ${n}-qadam`,
    mascotTitle: "Maskotingni tanla",
    next: "Davom →",
    gradeTitle: "Nechinchi sinfdasan?",
    gradeUnit: (n: number) => `${n}-sinf`,
    other: "Boshqa",
    gradesAria: "Sinf",
    gradeHint: "Shunda kerakli davrdan boshlaymiz.",
    back: "← Orqaga",
    loading: "Bir soniya…",
    haveAccount: "Hisobim bor — kirish",
    teacher: "Men o'qituvchiman",
    otherWays: "Boshqa yo'llar",
  },
};

type Step = 1 | 2 | 3 | 4;
const TOTAL_STEPS = 4;

function Dots({ step, label }: { step: Step; label: string }) {
  return (
    <div role="img" aria-label={label} className="flex items-center justify-center gap-2.5">
      {Array.from({ length: TOTAL_STEPS }, (_, i) => (
        <span
          key={i}
          aria-hidden
          className={`h-2.5 rounded-full transition-all ${i + 1 === step ? "w-8 bg-zar" : i + 1 < step ? "w-2.5 bg-zar/70" : "w-2.5 bg-steel-2"}`}
        />
      ))}
    </div>
  );
}

/** Kirish va o'qituvchi yo'li: bolalar oqimidan chiqib ketish uchun jim havolalar. */
function OtherWays({ t }: { t: { haveAccount: string; teacher: string; otherWays: string } }) {
  const cls =
    "inline-flex min-h-11 items-center px-3 font-display text-[11px] font-semibold uppercase tracking-[0.18em] text-dust transition-colors hover:text-zar focus-visible:text-zar";
  return (
    <nav aria-label={t.otherWays} className="flex flex-wrap items-center justify-center gap-x-2 border-t border-zar/10 pt-4">
      <Link href="/kirish" className={cls}>
        {t.haveAccount}
      </Link>
      <Link href="/royxat?teacher=1" className={cls}>
        {t.teacher}
      </Link>
    </nav>
  );
}

export default function BoshlashPage() {
  const t = useT(TXT);
  const lite = useLite();
  const router = useRouter();
  const topRef = useRef<HTMLDivElement>(null);
  const firstStep = useRef(true);
  /** null — brauzer holati hali o'qilmagan (gidratsiyadan oldin). */
  const [ready, setReady] = useState(false);
  const [step, setStep] = useState<Step>(1);
  const [mascot, setMascot] = useState<string | null>(null);
  const [grade, setGradeState] = useState<number | null>(null);
  const [done, setDone] = useState<StarterDone | null>(null);

  // Brauzer holati faqat effektda o'qiladi: serverda localStorage yo'q, gidratsiya mos kelsin.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      // Kirgan bola ro'yxatdan o'tmaydi: o'z profiliga
      if (getToken()) {
        router.replace("/profil");
        return;
      }
      setMascot(loadMascot() ?? randomMascot());
      setGradeState(getGrade());
      const saved = loadDone(getClientId());
      if (saved) {
        // Sandiq avval ochilgan: sinov qayta berilmaydi — to'g'ri saqlash ekraniga
        setDone(saved);
        setStep(4);
      }
      setReady(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [router]);

  // Qadam almashganda yangi qadamning boshi ko'rinsin (telefonda tugma pastda turadi)
  useEffect(() => {
    if (firstStep.current) {
      firstStep.current = false;
      return;
    }
    topRef.current?.scrollIntoView?.({ block: "start", behavior: lite ? "auto" : "smooth" });
  }, [step, lite]);

  function chooseMascot(code: string) {
    setMascot(code);
    saveMascot(code);
  }

  function chooseGrade(value: number | null) {
    setGrade(value);
    setGradeState(value);
    setStep(3);
  }

  function finished(result: SubmitResult) {
    saveDone(getClientId(), result);
    setDone(toDone(result));
    setStep(4);
  }

  if (!ready) {
    return (
      <p role="status" className="py-24 text-center text-sm text-dust">
        {t.loading}
      </p>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <div ref={topRef} className="scroll-mt-20">
        <Dots step={step} label={t.stepAria(step, TOTAL_STEPS)} />
      </div>

      {step === 1 && (
        <div className="tt-reveal space-y-6">
          <h1 className="text-center font-display text-2xl font-bold uppercase text-marble sm:text-3xl">
            {t.mascotTitle}
          </h1>
          <Panel corners girih className="p-5 sm:p-7">
            <MascotPicker value={mascot} onChange={chooseMascot} />
          </Panel>
          <Button variant="zar" size="xl" disabled={!mascot} onClick={() => setStep(2)} className="w-full">
            {t.next}
          </Button>
          <OtherWays t={t} />
        </div>
      )}

      {step === 2 && (
        <div className="tt-reveal space-y-6">
          <h1 className="text-center font-display text-2xl font-bold uppercase text-marble sm:text-3xl">
            {t.gradeTitle}
          </h1>
          <div role="group" aria-label={t.gradesAria} className="grid grid-cols-5 gap-2 sm:gap-3">
            {GRADE_OPTIONS.map((g) => (
              <button
                key={g}
                type="button"
                aria-label={t.gradeUnit(g)}
                aria-pressed={grade === g}
                onClick={() => chooseGrade(g)}
                className={`tt-steel-surface grid min-h-[56px] min-w-0 place-items-center rounded-md border font-display text-2xl font-bold transition-colors ${
                  grade === g ? "border-zar/80 text-zar-bright" : "border-zar/25 text-marble hover:border-zar/60"
                }`}
              >
                {g}
              </button>
            ))}
            <button
              type="button"
              onClick={() => chooseGrade(null)}
              className="tt-steel-surface grid min-h-[56px] min-w-0 place-items-center rounded-md border border-zar/25 px-1 font-display text-[11px] font-semibold uppercase tracking-[0.08em] text-dust transition-colors hover:border-zar/60 hover:text-marble"
            >
              {t.other}
            </button>
          </div>
          <p className="text-center text-sm text-dust">{t.gradeHint}</p>
          <button
            type="button"
            onClick={() => setStep(1)}
            className="mx-auto block min-h-11 px-4 font-display text-[11px] font-semibold uppercase tracking-[0.2em] text-dust transition-colors hover:text-zar"
          >
            {t.back}
          </button>
          <OtherWays t={t} />
        </div>
      )}

      {step === 3 && <StarterQuiz grade={grade} onFinished={finished} />}

      {step === 4 && done && (
        <div className="space-y-6">
          <FirstChest result={done} />
          <QuickRegister mascot={mascot} grade={grade} />
        </div>
      )}
    </div>
  );
}

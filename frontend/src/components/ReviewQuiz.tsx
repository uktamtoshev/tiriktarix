"use client";

import { useEffect, useState } from "react";
import QuizRunner from "@/components/QuizRunner";
import Button, { ButtonLink } from "@/components/ui/Button";
import Panel from "@/components/ui/Panel";
import {
  fetchReviewQuiz,
  fetchReviewSummary,
  QuizQuestion,
  ReviewSummary,
  submitReview,
} from "@/lib/api";
import { useT } from "@/lib/lang";
import { ruPlural } from "@/lib/teacher";

/**
 * Xatolar daftari — mini-test faqat o'z xatolari bo'yicha (B11).
 *
 * `ids` berilmasa: muddati yetgan xatolar. Berilsa: aynan shu savollar
 * (sinov natijasidagi «Xatolarni hozir takrorlash» — muddat tekshirilmaydi).
 * Test taymersiz, `quiz_results` yozilmaydi; XP faqat yopilgan xato uchun.
 * Natija ekranida «Yana» tugmasi hali yopilmagan xatolarni qayta beradi.
 */
const TXT = {
  uz: {
    loading: "Daftar ochilmoqda…",
    failed: "Daftarni ochib bo'lmadi. Internetni tekshirib, yana urinib ko'r.",
    retry: "Qayta urinish",
    emptyTitle: "Xatolar yo'q — barakalla",
    emptyText: "Hozircha takrorlaydigan xato qolmadi. Yangi sinov yech — xatolar shu yerga tushadi.",
    notYet: (open: number) => `Hozircha takrorlash vaqti kelmadi — ${open} ta xato keyinroq`,
    notYetText: "Xatolar belgilangan kunda qaytadi: 1, 3, 7 va 14 kundan keyin.",
    toTests: "Sinovlarga",
  },
  ru: {
    loading: "Тетрадь открывается…",
    failed: "Не удалось открыть тетрадь. Проверь интернет и попробуй снова.",
    retry: "Повторить",
    emptyTitle: "Ошибок нет — молодец",
    emptyText: "Повторять пока нечего. Пройди новое испытание — ошибки попадут сюда.",
    notYet: (open: number) =>
      `Пока рано повторять — ${open} ${ruPlural(open, "ошибка", "ошибки", "ошибок")} позже`,
    notYetText: "Ошибки вернутся в нужный день: через 1, 3, 7 и 14 дней.",
    toTests: "К испытаниям",
  },
  en: {
    loading: "The notebook is opening…",
    failed: "Could not open the notebook. Check your internet and try again.",
    retry: "Retry",
    emptyTitle: "No mistakes — well done",
    emptyText: "Nothing to review yet. Take a new challenge — mistakes will land here.",
    notYet: (open: number) =>
      `Too early to review — ${open} ${open === 1 ? "mistake" : "mistakes"} later`,
    notYetText: "Mistakes come back on the right day: after 1, 3, 7 and 14 days.",
    toTests: "To the challenges",
  },
};

type Props = {
  /** Berilsa — aynan shu savollar (muddat tekshirilmaydi). */
  ids?: number[];
  /** «Sinovlarga» / «Sinovlarga qaytish». Berilmasa — /testlar havolasi. */
  onExit?: () => void;
};

type Loaded = {
  /** Qaysi so'rov uchun yuklandi (ids + urinish) — eskirgan javob hisobga olinmaydi. */
  key: string;
  questions: QuizQuestion[];
  summary: ReviewSummary | null;
  error: boolean;
};

export default function ReviewQuiz({ ids, onExit }: Props) {
  const t = useT(TXT);
  /* «Yana» tugmasi shu ro'yxatni almashtiradi: hali yopilmagan xatolar */
  const [activeIds, setActiveIds] = useState<number[] | undefined>(ids);
  /* Har yangi yuklashda oshadi: QuizRunner holati (javoblar, natija) tozalansin */
  const [attempt, setAttempt] = useState(0);
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const key = `${attempt}:${activeIds?.join(",") ?? ""}`;

  useEffect(() => {
    let live = true;
    const done = (questions: QuizQuestion[], summary: ReviewSummary | null, error: boolean) => {
      if (live) setLoaded({ key, questions, summary, error });
    };
    fetchReviewQuiz(activeIds)
      .then(async (questions) => {
        // Bo'sh bo'lsa — sababini bilish uchun holatni ham olamiz (vaqti kelmadimi yoki xato yo'qmi)
        let summary: ReviewSummary | null = null;
        if (questions.length === 0 && !activeIds) {
          summary = await fetchReviewSummary().catch(() => null);
        }
        done(questions, summary, false);
      })
      .catch(() => done([], null, true));
    return () => {
      live = false;
    };
  }, [key, activeIds]);

  const current = loaded && loaded.key === key ? loaded : null;

  if (!current) {
    return (
      <p className="py-10 text-center font-display text-sm uppercase tracking-[0.3em] text-dust">
        {t.loading}
      </p>
    );
  }

  if (current.error) {
    return (
      <Panel tone="hollow" className="space-y-5 p-6 text-center">
        <p role="alert" className="text-sm text-[#e8a99f]">
          {t.failed}
        </p>
        <Button variant="zar" size="sm" className="min-h-[44px]" onClick={() => setAttempt((n) => n + 1)}>
          {t.retry}
        </Button>
      </Panel>
    );
  }

  if (current.questions.length === 0) {
    const open = current.summary?.open ?? 0;
    const waiting = open > 0;
    return (
      <Panel tone="hollow" className="space-y-4 p-8 text-center">
        <p aria-hidden className="text-4xl">
          {waiting ? "⏳" : "🏅"}
        </p>
        <p className="font-display text-base font-bold uppercase tracking-[0.08em] text-marble">
          {waiting ? t.notYet(open) : t.emptyTitle}
        </p>
        <p className="mx-auto max-w-md text-sm text-dust">{waiting ? t.notYetText : t.emptyText}</p>
        {onExit ? (
          <Button variant="steel" size="md" className="min-h-[44px]" onClick={onExit}>
            {t.toTests}
          </Button>
        ) : (
          <ButtonLink href="/testlar" variant="steel" size="md" className="min-h-[44px]">
            {t.toTests}
          </ButtonLink>
        )}
      </Panel>
    );
  }

  return (
    <QuizRunner
      key={key}
      mode="review"
      scope="review"
      questions={current.questions}
      submitter={submitReview}
      onReviewNow={(wrongIds) => {
        setActiveIds(wrongIds);
        setAttempt((n) => n + 1);
      }}
      onExit={onExit}
    />
  );
}

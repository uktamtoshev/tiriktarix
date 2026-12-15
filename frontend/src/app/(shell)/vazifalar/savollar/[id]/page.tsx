"use client";

import { use, useCallback, useEffect, useState } from "react";
import QuizRunner from "@/components/QuizRunner";
import AssignmentReveal from "@/components/AssignmentReveal";
import Button, { ButtonLink } from "@/components/ui/Button";
import Panel from "@/components/ui/Panel";
import SectionTitle from "@/components/ui/SectionTitle";
import { AssignmentSheet, fetchAssignmentSheet, getToken, submitAssignmentAnswers } from "@/lib/api";
import { type Texts, useLang, useT } from "@/lib/lang";
import { formatDue } from "@/lib/todo";

/**
 * O'qituvchi topshirig'ining o'z sahifasi: «Xatolar ustida ish» (B57) — tanlangan aniq savollar,
 * va halol nazorat (B91) — bolaning o'z varianti va/yoki «javoblar muddatdan keyin». Javoblar
 * topshiriq hisobiga yoziladi (XP yo'q); bonus «Vazifalar» ro'yxatida beriladi. Nazoratda
 * yuborilgach faqat «qabul qilindi», muddatdan keyin — tahlil (AssignmentReveal).
 */
const TXT: Texts<{
  overline: string;
  title: string;
  subtitle: string;
  honestSubtitle: string;
  loading: string;
  failed: string;
  gone: string;
  guest: string;
  signIn: string;
  retry: string;
  back: string;
  after: string;
  sealedIntro: (date: string) => string;
  accepted: (date: string) => string;
  locked: string;
  variantNote: string;
}> = {
  uz: {
    overline: "O'qituvchi topshirig'i",
    title: "Xatolar ustida ish",
    subtitle: "Savollarni diqqat bilan o'qi. Barcha savolga to'g'ri javob bersang, topshiriq bajariladi.",
    loading: "Savollar yuklanmoqda…",
    failed: "Savollarni yuklab bo'lmadi. Internetni tekshirib, yana urinib ko'r.",
    gone: "Bu topshiriq topilmadi yoki yopilgan.",
    guest: "Topshiriq faqat sinfga kirgan o'quvchiga ko'rinadi. Avval hisobingga kir.",
    signIn: "Kirish",
    retry: "Qayta urinish",
    back: "Vazifalarga qaytish",
    after: "Natija «Vazifalar» da yangilanadi — bonus XP shu yerda beriladi.",
    honestSubtitle: "O'qituvching bergan nazorat. Savollarni diqqat bilan o'qi.",
    sealedIntro: (date) =>
      `Bu nazorat: javoblar va natija ${date} da ochiladi. Shoshilma — yuborishdan oldin javobni o'zgartirish mumkin.`,
    accepted: (date) => `✔ Javoblaring qabul qilindi — natija va to'g'ri javoblar ${date} da ochiladi`,
    locked: "Muddat tugadi — nazorat yopildi.",
    variantNote: "Bu — sening shaxsiy varianting",
  },
  ru: {
    overline: "Задание учителя",
    title: "Работа над ошибками",
    subtitle: "Читай вопросы внимательно. Ответишь верно на все вопросы, и задание выполнено.",
    loading: "Вопросы загружаются…",
    failed: "Не удалось загрузить вопросы. Проверь интернет и попробуй снова.",
    gone: "Это задание не найдено или закрыто.",
    guest: "Задание видно только ученику класса. Сначала войди в аккаунт.",
    signIn: "Войти",
    retry: "Повторить",
    back: "К заданиям",
    after: "Результат появится в «Делах», бонус XP начисляется там же.",
    honestSubtitle: "Контрольная от учителя. Читай вопросы внимательно.",
    sealedIntro: (date) =>
      `Это контрольная: ответы и результат откроются ${date}. Не спеши — до отправки ответ можно поменять.`,
    accepted: (date) => `✔ Ответы приняты — результат и верные ответы откроются ${date}`,
    locked: "Срок вышел — контрольная закрыта.",
    variantNote: "Это твой личный вариант",
  },
  en: {
    overline: "Teacher's assignment",
    title: "Working on mistakes",
    subtitle: "Read the questions carefully. Answer all of them correctly and the assignment is done.",
    loading: "Loading the questions…",
    failed: "Could not load the questions. Check your internet and try again.",
    gone: "This assignment was not found or is closed.",
    guest: "The assignment is visible only to a class pupil. Sign in first.",
    signIn: "Sign in",
    retry: "Retry",
    back: "To the assignments",
    after: "The result will appear in \"Tasks\", the XP bonus is awarded there too.",
    honestSubtitle: "A test from the teacher. Read the questions carefully.",
    sealedIntro: (date) =>
      `This is a test: answers and the result will open on ${date}. Don't rush — you can change an answer until you send.`,
    accepted: (date) => `✔ Answers received — the result and correct answers will open on ${date}`,
    locked: "The deadline has passed — the test is closed.",
    variantNote: "This is your personal variant",
  },
};

type State =
  | { kind: "loading" }
  | { kind: "ready"; sheet: AssignmentSheet }
  | { kind: "gone" }
  | { kind: "guest" }
  | { kind: "error" };

export default function AssignmentQuestionsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: rawId } = use(params);
  const id = Number(rawId);
  const t = useT(TXT);
  const { lang } = useLang();
  const [state, setState] = useState<State>({ kind: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!Number.isInteger(id) || id <= 0) return;
    let live = true;
    fetchAssignmentSheet(id)
      .then((sheet) => {
        if (!live) return;
        const usable = sheet.state !== "OPEN" || (sheet.questions?.length ?? 0) > 0;
        setState(usable ? { kind: "ready", sheet } : { kind: "gone" });
      })
      .catch((e: Error & { status?: number }) => {
        if (!live) return;
        if (e.status === 401 || !getToken()) setState({ kind: "guest" });
        else setState(e.status === 404 || e.status === 403 ? { kind: "gone" } : { kind: "error" });
      });
    return () => {
      live = false;
    };
  }, [id, attempt]);

  const submitter = useCallback(
    (answers: { questionId: number; chosenIndex: number; hintUsed?: boolean }[]) =>
      submitAssignmentAnswers(id, answers),
    [id]
  );

  // 409 (muddat tugadi yoki javoblar boshqa oynadan yuborilgan) — holatni qayta so'raymiz:
  // sahifa LOCKED/SUBMITTED ni ko'rsatadi, «qayta yuborish» aylanmasi yo'q
  const conflict = useCallback(() => setAttempt((n) => n + 1), []);

  const finished = useCallback(() => {
    // Shapka, «Bugun» va «Vazifalar» ro'yxatini yangilaydi (bonus shu orqali hisoblanadi)
    window.dispatchEvent(new Event("tirik-xp"));
  }, []);

  const invalid = !Number.isInteger(id) || id <= 0;
  const sheet = state.kind === "ready" ? state.sheet : null;
  // «Xatolar ustida ish» — o'z sarlavhasi; nazoratda — o'qituvchi bergan sarlavha
  const fixedList = !sheet || sheet.kind === "QUESTIONS";
  const title = fixedList ? t.title : lang === "ru" && sheet.titleRu ? sheet.titleRu : sheet.titleUz;
  const due = sheet ? formatDue(sheet.dueAt) : "";

  const backLink = (
    <ButtonLink href="/vazifalar" variant="steel" size="md" className="min-h-[44px]">
      {t.back}
    </ButtonLink>
  );

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
      <SectionTitle overline={t.overline} title={title} subtitle={fixedList ? t.subtitle : t.honestSubtitle} />
      <div className="mt-8">
        {state.kind === "guest" ? (
          <Panel tone="hollow" className="space-y-4 p-6 text-center">
            <p className="text-sm text-dust">{t.guest}</p>
            <ButtonLink href="/kirish" variant="zar" size="md" className="min-h-[44px]">
              {t.signIn}
            </ButtonLink>
          </Panel>
        ) : invalid || state.kind === "gone" ? (
          <Panel tone="hollow" className="space-y-4 p-6 text-center">
            <p role="alert" className="text-sm text-dust">
              {t.gone}
            </p>
            <ButtonLink href="/vazifalar" variant="steel" size="md" className="min-h-[44px]">
              {t.back}
            </ButtonLink>
          </Panel>
        ) : state.kind === "loading" ? (
          <p className="py-10 text-center font-display text-sm uppercase tracking-[0.3em] text-dust">
            {t.loading}
          </p>
        ) : state.kind === "error" ? (
          <Panel tone="hollow" className="space-y-5 p-6 text-center">
            <p role="alert" className="text-sm text-[#e8a99f]">
              {t.failed}
            </p>
            <Button
              variant="zar"
              size="sm"
              className="min-h-[44px]"
              onClick={() => {
                setState({ kind: "loading" });
                setAttempt((n) => n + 1);
              }}
            >
              {t.retry}
            </Button>
          </Panel>
        ) : sheet && sheet.state === "SUBMITTED" ? (
          <Panel tone="hollow" className="space-y-4 p-6 text-center">
            <p role="status" className="text-sm text-parchment">
              {t.accepted(due)}
            </p>
            {backLink}
          </Panel>
        ) : sheet && sheet.state === "LOCKED" ? (
          <Panel tone="hollow" className="space-y-4 p-6 text-center">
            <p role="status" className="text-sm text-parchment">
              🔒 {t.locked}
            </p>
            {backLink}
          </Panel>
        ) : sheet && sheet.state === "REVEALED" ? (
          <div className="space-y-6">
            <AssignmentReveal id={id} dueAt={sheet.dueAt} />
            <div className="text-center">{backLink}</div>
          </div>
        ) : sheet ? (
          <div className="space-y-4">
            {sheet.revealAfterDue && (
              <div data-testid="sealed-intro">
                <Panel tone="hollow" className="p-4 sm:p-5">
                  <p className="flex items-start gap-2.5 text-sm leading-relaxed text-parchment">
                    <span aria-hidden>🔒</span>
                    <span>{t.sealedIntro(due)}</span>
                  </p>
                </Panel>
              </div>
            )}
            {!sheet.revealAfterDue && sheet.perPupilVariant && (
              <p className="text-center font-display text-[11px] font-semibold uppercase tracking-[0.2em] text-zar/90">
                🎲 {t.variantNote}
              </p>
            )}
            <Panel corners girih className="space-y-4 p-6 sm:p-8">
              <QuizRunner
                scope={`assignment:${id}`}
                questions={sheet.questions}
                submitter={submitter}
                onFinished={finished}
                mode={sheet.revealAfterDue ? "sealed" : "quiz"}
                onSubmitConflict={conflict}
                renderSealed={() => (
                  <div className="space-y-4 text-center">
                    <p role="status" className="text-sm font-semibold text-parchment">
                      {t.accepted(due)}
                    </p>
                    {backLink}
                  </div>
                )}
                renderNext={() => (
                  <div className="space-y-3 text-center">
                    <p className="text-sm text-dust">{t.after}</p>
                    {backLink}
                  </div>
                )}
              />
            </Panel>
          </div>
        ) : null}
      </div>
    </div>
  );
}

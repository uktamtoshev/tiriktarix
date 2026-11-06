"use client";

import { use, useCallback, useEffect, useState } from "react";
import QuizRunner from "@/components/QuizRunner";
import Button, { ButtonLink } from "@/components/ui/Button";
import Panel from "@/components/ui/Panel";
import SectionTitle from "@/components/ui/SectionTitle";
import {
  fetchAssignmentQuestions,
  getToken,
  QuizQuestion,
  submitAssignmentAnswers,
} from "@/lib/api";
import { useT } from "@/lib/lang";

/**
 * «Xatolar ustida ish» topshirig'i: o'qituvchi tanlagan aniq savollar. Javoblar topshiriq
 * hisobiga yoziladi (XP yo'q); bonus topshiriq bajarilganda «Vazifalar» ro'yxatida beriladi.
 */
const TXT = {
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
  },
};

type State =
  | { kind: "loading" }
  | { kind: "ready"; questions: QuizQuestion[] }
  | { kind: "gone" }
  | { kind: "guest" }
  | { kind: "error" };

export default function AssignmentQuestionsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: rawId } = use(params);
  const id = Number(rawId);
  const t = useT(TXT);
  const [state, setState] = useState<State>({ kind: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!Number.isInteger(id) || id <= 0) return;
    let live = true;
    fetchAssignmentQuestions(id)
      .then((questions) => {
        if (live) setState(questions.length > 0 ? { kind: "ready", questions } : { kind: "gone" });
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

  const finished = useCallback(() => {
    // Shapka, «Bugun» va «Vazifalar» ro'yxatini yangilaydi (bonus shu orqali hisoblanadi)
    window.dispatchEvent(new Event("tirik-xp"));
  }, []);

  const invalid = !Number.isInteger(id) || id <= 0;

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
      <SectionTitle overline={t.overline} title={t.title} subtitle={t.subtitle} />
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
        ) : (
          <Panel corners girih className="space-y-4 p-6 sm:p-8">
            <QuizRunner
              scope={`assignment:${id}`}
              questions={state.questions}
              submitter={submitter}
              onFinished={finished}
              renderNext={() => (
                <div className="space-y-3 text-center">
                  <p className="text-sm text-dust">{t.after}</p>
                  <ButtonLink href="/vazifalar" variant="steel" size="md" className="min-h-[44px]">
                    {t.back}
                  </ButtonLink>
                </div>
              )}
            />
          </Panel>
        )}
      </div>
    </div>
  );
}

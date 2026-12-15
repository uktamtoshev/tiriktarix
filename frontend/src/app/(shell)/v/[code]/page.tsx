"use client";

/**
 * Kirishsiz qisqa havola (B77): tiriktarix.uz/v/K7P3.
 *
 * O'qituvchi topshiriq havolasini beradi; bola faqat ISMINI yozadi (parol va boshqa
 * ma'lumot yo'q) va testni yechadi. Natija o'qituvchiga boradi. Hisob ochilmaydi:
 * ism va brauzerning anonim clientId si saqlanadi. Shu sinf o'quvchisi kirgan bo'lsa,
 * server buni biladi (`member`) — ism so'ralmaydi, natija oddiy sinov kabi yoziladi.
 *
 * Holatlar: yuklanmoqda → topilmadi / yopilgan / yechilmaydi / aloqa yo'q → ism → test → tayyor.
 */

import { FormEvent, ReactNode, use, useCallback, useEffect, useRef, useState } from "react";
import { ApiError, authApi, getClientId, QuizDifficulty, QuizQuestion, SubmitResult } from "@/lib/api";
import { assignmentTitle, guestNameOk } from "@/lib/teacher";
import { Texts, useLang, useT } from "@/lib/lang";
import { useLite } from "@/lib/lite";
import Badge from "@/components/ui/Badge";
import Button, { ButtonLink } from "@/components/ui/Button";
import Container from "@/components/ui/Container";
import OfflineNotice from "@/components/ui/OfflineNotice";
import Panel from "@/components/ui/Panel";
import SectionTitle from "@/components/ui/SectionTitle";
import QuizRunner from "@/components/QuizRunner";

/** Brauzerda eslab qolinadigan ism: keyingi topshiriqda qayta yozmaslik uchun. */
const NAME_KEY = "tirik-guest-name";

/** GET /api/v/{code} javobi (server: `GuestAssignmentService.GuestAssignmentView`). */
type GuestView = {
  code: string;
  assignmentId: number;
  titleUz: string;
  titleRu: string | null;
  scope: string;
  difficulty: QuizDifficulty;
  classroomName: string;
  dueAt: string;
  /** Shu sinf o'quvchisi kirgan — ism so'ralmaydi. */
  member: boolean;
  questions: QuizQuestion[];
};

type GuestResult = SubmitResult & { guest?: boolean };

type Phase =
  | { kind: "loading" }
  | { kind: "error"; reason: "notFound" | "closed" | "unsupported" | "network"; error?: unknown }
  | { kind: "ready"; view: GuestView };

const TXT: Texts<{
  loading: string;
  notFound: string;
  closed: string;
  unsupported: string;
  home: string;
  nameTitle: string;
  nameHint: string;
  nameLabel: string;
  namePlaceholder: string;
  nameBad: string;
  start: string;
  overdue: string;
  overline: string;
  sent: (name: string) => string;
  sentNoName: string;
  saveXp: string;
  saveXpHint: string;
  toTasks: string;
}> = {
  uz: {
    loading: "Yuklanmoqda…",
    notFound: "Bunday havola topilmadi. Kodni o'qituvchingdan qayta so'ra.",
    closed: "Bu topshiriq yopilgan. O'qituvching bilan gaplash.",
    unsupported: "Bu topshiriq havola orqali yechilmaydi. O'qituvching bilan gaplash.",
    home: "Bosh sahifaga",
    nameTitle: "Isming?",
    nameHint: "Faqat ism — parol va boshqa ma'lumot kerak emas. Natijani o'qituvching ko'radi.",
    nameLabel: "Ismingni yoz",
    namePlaceholder: "Masalan, Sanjar",
    nameBad: "Ism 2–40 ta harf bo'lsin (@ va faqat raqam mumkin emas)",
    start: "Boshlash",
    overdue: "Muddati o'tgan — baribir yechsa bo'ladi",
    overline: "Topshiriq",
    sent: (name) => `Natijang o'qituvchingga yuborildi, ${name}!`,
    sentNoName: "Natijang o'qituvchingga yuborildi!",
    saveXp: "Hisob ochib XP ni saqlab qo'yish",
    saveXpHint: "Hisob ochsang, to'plagan XP ing va bu natija seni kutadi.",
    toTasks: "Vazifalarimga",
  },
  ru: {
    loading: "Загрузка…",
    notFound: "Такая ссылка не найдена. Переспроси код у учителя.",
    closed: "Это задание закрыто. Поговори с учителем.",
    unsupported: "Это задание по ссылке не решается. Поговори с учителем.",
    home: "На главную",
    nameTitle: "Как тебя зовут?",
    nameHint: "Только имя — без пароля и других данных. Результат увидит учитель.",
    nameLabel: "Напиши своё имя",
    namePlaceholder: "Например, Санжар",
    nameBad: "Имя — от 2 до 40 букв (без @ и не только цифры)",
    start: "Начать",
    overdue: "Срок прошёл — всё равно можно решить",
    overline: "Задание",
    sent: (name) => `Результат отправлен учителю, ${name}!`,
    sentNoName: "Результат отправлен учителю!",
    saveXp: "Создать аккаунт и сохранить XP",
    saveXpHint: "Если создашь аккаунт, твой XP и этот результат будут тебя ждать.",
    toTasks: "К моим заданиям",
  },
  en: {
    loading: "Loading…",
    notFound: "No such link found. Ask the teacher for the code again.",
    closed: "This assignment is closed. Talk to the teacher.",
    unsupported: "This assignment cannot be solved by link. Talk to the teacher.",
    home: "Home",
    nameTitle: "What is your name?",
    nameHint: "Just your name — no password or other data. The teacher will see the result.",
    nameLabel: "Write your name",
    namePlaceholder: "For example, Sanjar",
    nameBad: "The name is 2 to 40 letters (no @, and not only digits)",
    start: "Start",
    overdue: "The deadline has passed — you can still solve it",
    overline: "Assignment",
    sent: (name) => `The result was sent to the teacher, ${name}!`,
    sentNoName: "The result was sent to the teacher!",
    saveXp: "Create an account and save XP",
    saveXpHint: "If you create an account, your XP and this result will be waiting for you.",
    toTasks: "To my assignments",
  },
};

/** Taymer qiyinlikka qarab, /testlar dagidek: OSON — yo'q, O'RTA — 2 daqiqa, QIYIN — 1 daqiqa. */
function timerFor(difficulty: QuizDifficulty): number | undefined {
  if (difficulty === "MEDIUM") return 120;
  if (difficulty === "HARD") return 60;
  return undefined;
}

function readName(): string {
  try {
    return localStorage.getItem(NAME_KEY) ?? "";
  } catch {
    return "";
  }
}

function rememberName(name: string): void {
  try {
    localStorage.setItem(NAME_KEY, name);
  } catch {
    /* brauzer yopiq — ism keyingi safar qayta yoziladi */
  }
}

/**
 * «Natijang yuborildi» paneli. Test tugaganda bola testning pastida turadi, panel esa
 * tepada paydo bo'ladi — ko'rinadigan joyga olib kelamiz (aks holda tasdiq va «hisob och»
 * tugmasi ko'rinmay qolardi).
 */
function SentNotice({ children }: { children: ReactNode }) {
  const lite = useLite();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.scrollIntoView?.({ block: "start", behavior: lite ? "auto" : "smooth" });
  }, [lite]);
  return (
    <div ref={ref} className="scroll-mt-20">
      {children}
    </div>
  );
}

export default function GuestLinkPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = use(params);
  const t = useT(TXT);
  const { lang } = useLang();
  const [phase, setPhase] = useState<Phase>({ kind: "loading" });
  const [attempt, setAttempt] = useState(0);
  // Yuklash tugaguncha ism maydoni ko'rinmaydi, shuning uchun serverdagi bo'sh render bilan nomuvofiqlik yo'q
  const [name, setName] = useState(readName);
  const [now] = useState(() => Date.now());
  const [started, setStarted] = useState(false);
  const [touched, setTouched] = useState(false);
  const [result, setResult] = useState<GuestResult | null>(null);

  useEffect(() => {
    let cancelled = false;
    authApi<GuestView>(`/api/v/${encodeURIComponent(code)}`)
      .then((view) => {
        if (cancelled) return;
        setPhase({ kind: "ready", view });
        // Shu sinf o'quvchisi: ism so'ralmaydi, to'g'ridan-to'g'ri testga
        if (view.member) setStarted(true);
      })
      .catch((e: unknown) => {
        if (cancelled) return;
        const status = e instanceof ApiError ? e.status : undefined;
        const reason =
          status === 404 ? "notFound" : status === 410 ? "closed" : status === 400 ? "unsupported" : "network";
        setPhase({ kind: "error", reason, error: e });
      });
    return () => {
      cancelled = true;
    };
  }, [code, attempt]);

  const view = phase.kind === "ready" ? phase.view : null;
  const member = view?.member ?? false;
  const cleanName = name.trim().replace(/\s+/g, " ");
  const nameOk = guestNameOk(name);

  const submit = useCallback(
    (answers: { questionId: number; chosenIndex: number }[]) =>
      authApi<GuestResult>(`/api/v/${encodeURIComponent(code)}/submit`, {
        method: "POST",
        body: JSON.stringify({
          // Kirgan o'quvchining ismini server o'zi biladi
          ...(member ? {} : { displayName: cleanName }),
          anonymousClientId: getClientId(),
          answers,
        }),
      }),
    [code, member, cleanName],
  );

  const retry = () => {
    setPhase({ kind: "loading" });
    setAttempt((n) => n + 1);
  };

  const begin = (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (!nameOk) return;
    rememberName(cleanName);
    setStarted(true);
  };

  if (phase.kind === "loading") {
    return (
      <Container width="narrow" className="py-16">
        <p className="py-10 text-center font-display text-sm uppercase tracking-[0.3em] text-dust">{t.loading}</p>
      </Container>
    );
  }

  if (phase.kind === "error") {
    if (phase.reason === "network") {
      return (
        <Container width="narrow" className="py-16">
          <OfflineNotice error={phase.error} onRetry={retry} />
        </Container>
      );
    }
    return (
      <Container width="narrow" className="py-16">
        <Panel corners className="p-6 text-center sm:p-8">
          <p className="text-base text-marble" role="alert">
            {t[phase.reason]}
          </p>
          <div className="mt-5 flex justify-center">
            <ButtonLink href="/" variant="steel" className="min-h-[44px]">
              {t.home}
            </ButtonLink>
          </div>
        </Panel>
      </Container>
    );
  }

  const v = phase.view;
  const overdue = new Date(v.dueAt).getTime() < now;
  const header = (
    <SectionTitle
      overline={t.overline}
      title={assignmentTitle(v, lang)}
      subtitle={v.classroomName || undefined}
    />
  );

  // Ism qadami: faqat kirmagan (yoki boshqa sinfdagi) bola uchun
  if (!started) {
    return (
      <Container width="narrow" className="space-y-6 py-10">
        {header}
        {overdue && (
          <div className="flex justify-center">
            <Badge tone="qon">{t.overdue}</Badge>
          </div>
        )}
        <Panel corners className="p-6 sm:p-8">
          <form onSubmit={begin} className="space-y-4" noValidate>
            <h2 className="font-display text-xl font-bold text-marble">{t.nameTitle}</h2>
            <p className="text-sm text-parchment">{t.nameHint}</p>
            <label className="block">
              <span className="sr-only">{t.nameLabel}</span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={40}
                autoComplete="given-name"
                autoCapitalize="words"
                placeholder={t.namePlaceholder}
                aria-label={t.nameLabel}
                aria-invalid={touched && !nameOk}
                className="min-h-[56px] w-full min-w-0 rounded-md border border-zar/30 bg-steel/70 px-4 text-lg text-parchment outline-none focus:border-zar/80"
              />
            </label>
            {touched && !nameOk && (
              <p className="text-sm text-[#e8a99f]" role="alert">
                {t.nameBad}
              </p>
            )}
            <Button type="submit" variant="zar" size="lg" className="min-h-[56px] w-full" disabled={!nameOk}>
              {t.start}
            </Button>
          </form>
        </Panel>
      </Container>
    );
  }

  // Test (va natija): natija ekranini QuizRunner o'zi chizadi, tepasiga «yuborildi» paneli chiqadi
  return (
    <Container width="narrow" className="space-y-6 py-10">
      {header}
      {result && (
        <SentNotice>
        <Panel corners className="p-5 text-center sm:p-6">
          <p className="font-display text-lg font-bold text-zar-bright" role="status">
            {member ? t.sentNoName : t.sent(cleanName)}
          </p>
          {member ? (
            <div className="mt-4 flex justify-center">
              <ButtonLink href="/vazifalar" variant="steel" className="min-h-[44px]">
                {t.toTasks}
              </ButtonLink>
            </div>
          ) : (
            <>
              <p className="mt-2 text-sm text-parchment">{t.saveXpHint}</p>
              <div className="mt-4 flex justify-center">
                <ButtonLink href="/royxat" variant="zar" className="min-h-[44px]">
                  {t.saveXp}
                </ButtonLink>
              </div>
            </>
          )}
        </Panel>
        </SentNotice>
      )}
      <Panel corners className="p-4 sm:p-6">
        <QuizRunner
          key={v.assignmentId}
          questions={v.questions}
          scope={`guest:${v.code}`}
          difficulty={v.difficulty}
          timerSeconds={timerFor(v.difficulty)}
          submitter={submit}
          onFinished={(r) => setResult(r as GuestResult)}
        />
      </Panel>
    </Container>
  );
}

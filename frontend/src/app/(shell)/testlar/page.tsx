"use client";

import { useEffect, useRef, useState } from "react";
import { api, Era, fetchProgressSummary, getClientId, ProgressSummary, QuizDifficulty, QuizQuestion } from "@/lib/api";
import { eraEmoji, formatYear } from "@/lib/eras";
import { useBackdropEra } from "@/lib/backdrop";
import QuizRunner from "@/components/QuizRunner";
import Button from "@/components/ui/Button";
import { clearQuiz, listSavedQuizzes, loadQuiz, quizKey, SavedQuiz } from "@/lib/quizStorage";
import { ruPlural } from "@/lib/teacher";
import QuizNextSteps from "@/components/QuizNextSteps";
import SectionTitle from "@/components/ui/SectionTitle";
import Panel from "@/components/ui/Panel";
import Badge from "@/components/ui/Badge";
import { EraProgressBadge } from "@/components/ui/ProgressMarks";
import { CornerFrame } from "@/components/ui/Ornament";
import { pick, useLang, useT } from "@/lib/lang";
import { countryQuery, useCountry } from "@/lib/country";
import { eraDescription, eraName } from "@/lib/content.ru";

const TXT = {
  ru: {
    difficulty: {
      EASY: {
        label: "Лёгкий",
        desc: "Без таймера — думай спокойно.",
        xp: "80 %+ верных: +15 XP · 50 %+: +5 XP",
      },
      MEDIUM: {
        label: "Средний",
        desc: "На всё даётся две минуты.",
        xp: "80 %+ верных: +25 XP · 50 %+: +15 XP",
      },
      HARD: {
        label: "Сложный",
        desc: "Всего одна минута — будь быстрым!",
        xp: "80 %+ верных: +35 XP · 50 %+: +20 XP",
      },
    },
    otherEra: "Другая эпоха",
    test: "Испытание",
    loadingQuestions: "Вопросы загружаются…",
    pickWeapon: "Выбери своё оружие",
    pickWeaponSubtitle:
      "Чем тяжелее уровень, тем больше XP. Вопросы берутся из банка эпохи случайно, ошибки разбираются в конце.",
    seconds: (n: number) => `${n} секунд`,
    noTimer: "Без таймера",
    overline: "Врата V",
    title: "Испытания",
    subtitle:
      "Выбери эпоху и оружие, проверь свои знания и набери XP. К каждой ошибке даётся пояснение.",
    offline: "Нет связи с сервером. Проверьте, запущен ли бэкенд.",
    startTest: "Начать испытание",
    questionsN: (n: number) => `${n} ${ruPlural(n, "вопрос", "вопроса", "вопросов")}`,
    loadFailed: "Не удалось загрузить вопросы. Проверь интернет и попробуй снова.",
    retry: "Повторить",
    back: "Назад",
    resumeTitle: (era: string, level: string) => `Незаконченное испытание: ${era} · ${level}`,
    resumeGo: "Продолжить",
    resumeCancel: "Удалить черновик",
  },
  uz: {
    difficulty: {
      EASY: {
        label: "Oson",
        desc: "Taymersiz — bemalol o'ylab yech.",
        xp: "80%+ to'g'ri: +15 XP · 50%+: +5 XP",
      },
      MEDIUM: {
        label: "O'rta",
        desc: "Ikki daqiqa vaqt beriladi.",
        xp: "80%+ to'g'ri: +25 XP · 50%+: +15 XP",
      },
      HARD: {
        label: "Qiyin",
        desc: "Atigi bir daqiqa — chaqqon bo'l!",
        xp: "80%+ to'g'ri: +35 XP · 50%+: +20 XP",
      },
    },
    otherEra: "Boshqa davr",
    test: "Sinov",
    loadingQuestions: "Savollar yuklanmoqda…",
    pickWeapon: "Qurolingni tanla",
    pickWeaponSubtitle:
      "Daraja qanchalik og'ir bo'lsa, XP shuncha ko'p. Savollar davr bankidan tasodifiy tanlanadi, xatolar oxirida tahlil qilinadi.",
    seconds: (n: number) => `${n} soniya`,
    noTimer: "Taymersiz",
    overline: "Darvoza V",
    title: "Sinovlar",
    subtitle:
      "Davrni va qurolingni tanla, bilimingni sinovdan o'tkaz va XP to'pla. Har bir xatoga izoh beriladi.",
    offline: "Server bilan aloqa yo'q. Backend ishga tushganini tekshiring.",
    startTest: "Sinovni boshlash",
    questionsN: (n: number) => `${n} savol`,
    loadFailed: "Savollarni yuklab bo'lmadi. Internetni tekshirib, yana urinib ko'r.",
    retry: "Qayta urinish",
    back: "Orqaga",
    resumeTitle: (era: string, level: string) => `Tugallanmagan sinov: ${era} · ${level}`,
    resumeGo: "Davom ettirish",
    resumeCancel: "Qoralamani o'chirish",
  },
  uk: {
    difficulty: {
      EASY: {
        label: "Легкий",
        desc: "Без таймера — думай спокійно.",
        xp: "80 %+ правильних: +15 XP · 50 %+: +5 XP",
      },
      MEDIUM: {
        label: "Середній",
        desc: "На все дається дві хвилини.",
        xp: "80 %+ правильних: +25 XP · 50 %+: +15 XP",
      },
      HARD: {
        label: "Складний",
        desc: "Лише одна хвилина — будь швидким!",
        xp: "80 %+ правильних: +35 XP · 50 %+: +20 XP",
      },
    },
    otherEra: "Інша епоха",
    test: "Випробування",
    loadingQuestions: "Питання завантажуються…",
    pickWeapon: "Обери свою зброю",
    pickWeaponSubtitle:
      "Що важчий рівень, то більше XP. Питання беруться з банку епохи випадково, помилки розбираються наприкінці.",
    seconds: (n: number) => `${n} секунд`,
    noTimer: "Без таймера",
    overline: "Брама V",
    title: "Випробування",
    subtitle:
      "Обери епоху і зброю, перевір свої знання та набери XP. До кожної помилки дається пояснення.",
    offline: "Немає зв'язку із сервером. Перевірте, чи запущено бекенд.",
    startTest: "Почати випробування",
    questionsN: (n: number) => `${n} питань`,
    loadFailed: "Не вдалося завантажити питання. Перевір інтернет і спробуй знову.",
    retry: "Повторити",
    back: "Назад",
    resumeTitle: (era: string, level: string) => `Незавершене випробування: ${era} · ${level}`,
    resumeGo: "Продовжити",
    resumeCancel: "Видалити чернетку",
  },
};


/** Savollar shuncha vaqtda kelmasa — «Qayta urinish» paneli chiqadi. */
const QUESTIONS_TIMEOUT_MS = 15_000;

type DifficultyOption = {
  code: QuizDifficulty;
  blade: "dagger" | "sword" | "sabre";
  timer?: number;
  accentText: string;
  accentBorder: string;
  glow: string;
};

/** Qiyinlik — uch xil qurol: xanjar, qilich, qilich-sabya. Yozuvlar TXT da. */
const DIFFICULTIES: DifficultyOption[] = [
  {
    code: "EASY",
    blade: "dagger",
    timer: undefined,
    accentText: "text-feruza-bright",
    accentBorder: "hover:border-feruza/70",
    glow: "rgba(79,199,194,0.30)",
  },
  {
    code: "MEDIUM",
    blade: "sword",
    timer: 120,
    accentText: "text-zar",
    accentBorder: "hover:border-zar/70",
    glow: "rgba(200,162,71,0.35)",
  },
  {
    code: "HARD",
    blade: "sabre",
    timer: 60,
    accentText: "text-[#e0a094]",
    accentBorder: "hover:border-qon/80",
    glow: "rgba(155,46,34,0.40)",
  },
];

/** Qurol siluetlari — qiyinlik darajasi belgisi. */
function Blade({ kind, className = "" }: { kind: DifficultyOption["blade"]; className?: string }) {
  const common = {
    fill: "none" as const,
    stroke: "currentColor",
    strokeWidth: 1.4,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };
  return (
    <svg aria-hidden viewBox="0 0 64 64" className={className}>
      {kind === "dagger" && (
        <g {...common}>
          <path d="M32 8 L37 26 L32 44 L27 26 Z" />
          <path d="M20 46 H44" />
          <path d="M32 46 V56" />
          <circle cx="32" cy="58" r="2.6" />
        </g>
      )}
      {kind === "sword" && (
        <g {...common}>
          <path d="M32 4 L36 22 L36 42 L28 42 L28 22 Z" />
          <path d="M16 46 H48" />
          <path d="M20 46 l-3 4 M44 46 l3 4" strokeOpacity="0.6" />
          <path d="M32 46 V57" />
          <path d="M27 60 h10" />
        </g>
      )}
      {kind === "sabre" && (
        <g {...common}>
          <path d="M12 52 C22 40 34 22 46 8 C50 14 50 24 44 32 C36 42 24 50 14 56 Z" />
          <path d="M12 52 L8 58" />
          <path d="M8 46 C4 50 4 56 8 58" strokeOpacity="0.7" />
        </g>
      )}
    </svg>
  );
}

export default function TestsPage() {
  const t = useT(TXT);
  const { lang } = useLang();
  const { country } = useCountry();
  const [eras, setEras] = useState<Era[]>([]);
  const [selected, setSelected] = useState<Era | null>(null);
  const [difficulty, setDifficulty] = useState<DifficultyOption | null>(null);
  const [questions, setQuestions] = useState<QuizQuestion[] | null>(null);
  /* Har yangi ishga tushirishda oshadi: QuizRunner kaliti o'zgarib, holati (javoblar, natija) tozalansin */
  const [attempt, setAttempt] = useState(0);
  // Fon: tanlangan davr manzarasi (lib/backdrop.tsx)
  useBackdropEra(selected?.code ?? null);
  const [error, setError] = useState(false);
  /* Davr kartalaridagi «Eng yaxshi» belgisi. null — javob hali kelmagan yoki
     xato: u holda belgi chizilmaydi («Hali yechilmagan» yolg'on bo'lib qolmasin). */
  const [progress, setProgress] = useState<ProgressSummary | null>(null);
  /* 3-bosqichda savollar kelmadi (xato yoki 15 soniya kutish) — davr ro'yxati
     xatosi (`error`) bilan aralashmasin. */
  const [questionsError, setQuestionsError] = useState(false);
  /* F5 dan keyin qaytariladigan tugallanmagan sinovlar (lib/quizStorage.ts) */
  const [savedQuizzes, setSavedQuizzes] = useState<SavedQuiz[]>([]);
  /* Eskirgan javob yangi so'rovning ustiga yozilib qolmasin */
  const requestRef = useRef(0);

  /* Saqlangan sinovlarni xotiradan qayta o'qish: davr ro'yxatiga har qaytganda
     (sinov yakunlangan, tashlab ketilgan yoki yangisi boshlangan bo'lishi mumkin)
     banner eskirib qolmasin. Faqat shu bolaning (clientId) yozuvlari. */
  function refreshSaved() {
    setSavedQuizzes(listSavedQuizzes(getClientId()));
  }

  useEffect(() => {
    // Promise ichida — effekt tanasida sinxron setState chaqirilmasin
    Promise.resolve().then(() => setSavedQuizzes(listSavedQuizzes(getClientId())));
  }, []);

  /* Savollar 15 soniyada kelmasa — «Qayta urinish» paneli chiqadi, ekran qotib qolmaydi */
  const loadingQuestions = difficulty !== null && questions === null;
  useEffect(() => {
    if (!loadingQuestions) return;
    const timer = setTimeout(() => setQuestionsError(true), QUESTIONS_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [loadingQuestions, attempt]);

  useEffect(() => {
    let live = true;
    fetchProgressSummary()
      .then((p) => {
        if (live) setProgress(p);
      })
      .catch(() => {
        if (live) setProgress(null);
      });
    return () => {
      live = false;
    };
  }, []);

  useEffect(() => {
    /* Bayroq almashtirilganda IKKALA so'rov ham yo'lda bo'ladi va keyin
       kelgani yutadi — eski katalog yangisining ustiga yozilib qolardi.
       Shuning uchun javob faqat effekt hali tirik bo'lsa qo'llanadi. */
    let live = true;
    const keep =
      <T,>(apply: (v: T) => void) =>
      (v: T) => {
        if (live) apply(v);
      };
    api<Era[]>(`/api/eras${countryQuery(country)}`)
      .then(keep(setEras))
      .catch(keep(() => setError(true)));
    return () => {
      live = false;
    };
  }, [country]);

  function reset() {
    requestRef.current++;
    setSelected(null);
    setDifficulty(null);
    setQuestions(null);
    setQuestionsError(false);
    refreshSaved();
  }

  /** «Boshqa daraja»: shu davrda qolamiz, qurol tanlash bosqichiga qaytamiz. */
  function changeLevel() {
    requestRef.current++;
    setQuestions(null);
    setDifficulty(null);
    setQuestionsError(false);
    refreshSaved();
  }

  async function startTest(era: Era, level: DifficultyOption) {
    const request = ++requestRef.current;
    setDifficulty(level);
    setQuestions(null);
    setQuestionsError(false);
    setAttempt((n) => n + 1);
    try {
      const qs = await api<QuizQuestion[]>(`/api/quiz/era/${era.code}`);
      if (request === requestRef.current) setQuestions(qs);
    } catch {
      if (request === requestRef.current) setQuestionsError(true);
    }
  }

  /** Tugallanmagan davr sinovi: davr ro'yxatida bor bo'lsa, banner shu yerdan chiziladi. */
  const resumable = savedQuizzes.find(
    (s) => s.scope.startsWith("era:") && eras.some((e) => e.code === s.scope.slice(4)),
  );
  const resumableEra = resumable ? eras.find((e) => e.code === resumable.scope.slice(4)) : undefined;
  const resumableLevel = resumable ? DIFFICULTIES.find((d) => d.code === resumable.difficulty) : undefined;

  /** «Davom ettirish»: savollar saqlangan nusxadan olinadi — serverga so'rov yo'q. */
  function resumeSaved() {
    if (!resumable || !resumableEra || !resumableLevel) return;
    // Yozuv hali tirikmi (boshqa tabda yakunlangan yoki muddati o'tgan bo'lishi mumkin)
    const fresh = loadQuiz(quizKey(resumable.scope, resumable.difficulty, resumable.clientId), getClientId());
    if (!fresh) {
      refreshSaved();
      return;
    }
    requestRef.current++;
    setSelected(resumableEra);
    setDifficulty(resumableLevel);
    setQuestions(fresh.questions);
    setQuestionsError(false);
    setAttempt((n) => n + 1);
  }

  function discardSaved() {
    if (!resumable) return;
    clearQuiz(quizKey(resumable.scope, resumable.difficulty, resumable.clientId));
    setSavedQuizzes((all) => all.filter((s) => s !== resumable));
  }

  const backLink = (
    <button
      onClick={reset}
      className="inline-flex items-center gap-2 font-display text-[11px] font-semibold uppercase tracking-[0.24em] text-dust transition-colors hover:text-zar"
    >
      <span aria-hidden>←</span> {t.otherEra}
    </button>
  );

  // 3-bosqich: sinov
  if (selected && difficulty) {
    return (
      <div className="space-y-6">
        {backLink}
        <div>
          <p className="flex items-center gap-2 font-display text-[10px] font-semibold uppercase tracking-[0.3em] text-zar/90">
            {eraEmoji(selected.code)} {eraName(selected, lang)}
          </p>
          <h1 className="mt-3 font-display text-2xl font-bold uppercase tracking-[0.06em] text-marble sm:text-3xl">
            {t.test} · {t.difficulty[difficulty.code].label}
            {questions ? ` · ${t.questionsN(questions.length)}` : ""}
          </h1>
        </div>
        <Panel corners girih className="p-6 sm:p-8">
          {questions === null && questionsError ? (
            <Panel tone="hollow" className="space-y-5 p-6 text-center">
              <p role="alert" className="text-sm text-[#e8a99f]">
                {t.loadFailed}
              </p>
              <div className="flex flex-wrap justify-center gap-3">
                <Button
                  variant="zar"
                  size="sm"
                  className="min-h-[44px]"
                  onClick={() => startTest(selected, difficulty)}
                >
                  {t.retry}
                </Button>
                <Button variant="steel" size="sm" className="min-h-[44px]" onClick={changeLevel}>
                  {t.back}
                </Button>
              </div>
            </Panel>
          ) : questions === null ? (
            <p className="py-10 text-center font-display text-sm uppercase tracking-[0.3em] text-dust">
              {t.loadingQuestions}
            </p>
          ) : (
            <QuizRunner
              key={`${selected.code}-${difficulty.code}-${attempt}`}
              questions={questions}
              scope={`era:${selected.code}`}
              difficulty={difficulty.code}
              timerSeconds={difficulty.timer}
              renderNext={(r) => (
                <QuizNextSteps
                  score={r.score}
                  total={r.total}
                  eraCode={selected.code}
                  eraNameUz={selected.nameUz}
                  eraNameRu={selected.nameRu}
                  onRetry={() => startTest(selected, difficulty)}
                  onChangeLevel={changeLevel}
                  otherHref="/testlar"
                  onOtherEra={reset}
                />
              )}
              /* Bosh sahifadagi «Davom etish»: «<Davr> · <Oson/O'rta/Qiyin>»,
                 ikki tilda ham — karta tilni o'zi tanlaydi */
              resume={{
                href: "/testlar",
                labelUz: `${eraName(selected, "uz")} · ${pick(TXT, "uz").difficulty[difficulty.code].label}`,
                labelRu: `${eraName(selected, "ru")} · ${pick(TXT, "ru").difficulty[difficulty.code].label}`,
              }}
            />
          )}
        </Panel>
      </div>
    );
  }

  // 2-bosqich: qurolni tanlash
  if (selected) {
    return (
      <div className="space-y-10">
        {backLink}
        <SectionTitle
          overline={`${eraEmoji(selected.code)} ${eraName(selected, lang)}`}
          title={t.pickWeapon}
          subtitle={t.pickWeaponSubtitle}
        />
        <div className="grid gap-5 sm:grid-cols-3">
          {DIFFICULTIES.map((d, i) => (
            <button
              key={d.code}
              onClick={() => startTest(selected, d)}
              className="tt-reveal group block text-left"
              style={{ animationDelay: `${i * 90}ms` }}
            >
              <article
                className={`tt-steel-surface tt-sweep relative flex h-full flex-col items-center overflow-hidden rounded-lg border border-zar/25 p-7 text-center transition-all duration-500 ease-tt group-hover:-translate-y-1.5 ${d.accentBorder}`}
                style={{ boxShadow: "var(--tt-shadow-niche), var(--tt-inset-gleam)" }}
              >
                <CornerFrame />
                <span
                  aria-hidden
                  className="pointer-events-none absolute -bottom-20 left-1/2 h-40 w-40 -translate-x-1/2 rounded-full opacity-0 blur-3xl transition-opacity duration-700 group-hover:opacity-100"
                  style={{ background: d.glow }}
                />
                <span
                  className={`relative transition-transform duration-500 ease-tt group-hover:scale-110 ${d.accentText}`}
                >
                  <Blade kind={d.blade} className="h-16 w-16" />
                </span>
                <h2 className="relative mt-4 font-display text-lg font-bold uppercase tracking-[0.1em] text-marble">
                  {t.difficulty[d.code].label}
                </h2>
                <p className="relative mt-2 text-sm leading-relaxed text-dust">
                  {t.difficulty[d.code].desc}
                </p>
                <Badge tone="dust" className="relative mt-5">
                  {d.timer ? t.seconds(d.timer) : t.noTimer}
                </Badge>
                <p className="relative mt-4 text-[11px] leading-relaxed text-dust/85">
                  {t.difficulty[d.code].xp}
                </p>
              </article>
            </button>
          ))}
        </div>
      </div>
    );
  }

  // 1-bosqich: davr tanlash
  return (
    <div className="space-y-12">
      <SectionTitle overline={t.overline} title={t.title} subtitle={t.subtitle} />

      {error && (
        <Panel tone="hollow" className="p-5 text-center">
          <p className="text-sm text-[#e8a99f]">{t.offline}</p>
        </Panel>
      )}

      {resumable && resumableEra && resumableLevel && (
        <Panel corners className="flex flex-wrap items-center justify-between gap-4 p-5">
          <p className="min-w-[12rem] flex-1 text-sm font-semibold text-marble">
            {t.resumeTitle(eraName(resumableEra, lang), t.difficulty[resumableLevel.code].label)}
          </p>
          <div className="flex flex-wrap gap-3">
            <Button variant="zar" size="sm" className="min-h-[44px]" onClick={resumeSaved}>
              {t.resumeGo}
            </Button>
            <Button variant="ghost" size="sm" className="min-h-[44px]" onClick={discardSaved}>
              {t.resumeCancel}
            </Button>
          </div>
        </Panel>
      )}

      <div className="grid gap-5 sm:grid-cols-2">
        {eras.map((era, i) => (
          <button
            key={era.code}
            onClick={() => setSelected(era)}
            className="tt-reveal group block text-left"
            style={{ animationDelay: `${i * 70}ms` }}
          >
            <Panel className="h-full p-6 transition-all duration-500 ease-tt group-hover:-translate-y-1 group-hover:border-zar/50">
              <CornerFrame />
              <div className="flex items-start gap-4">
                <span aria-hidden className="text-3xl transition-transform duration-500 group-hover:scale-110">
                  {eraEmoji(era.code)}
                </span>
                <div className="flex-1">
                  <p className="font-display text-[10px] font-semibold uppercase tracking-[0.22em] text-zar/90">
                    {formatYear(era.yearFrom, lang)} — {formatYear(era.yearTo, lang)}
                  </p>
                  <h2 className="mt-1.5 font-display text-base font-bold uppercase leading-snug tracking-[0.05em] text-marble">
                    {eraName(era, lang)}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-dust">{eraDescription(era, lang)}</p>
                  {progress && <EraProgressBadge entry={progress.eras[era.code]} />}
                  <span className="mt-4 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.24em] text-zar opacity-60 transition-all duration-500 ease-tt group-hover:gap-3.5 group-hover:opacity-100">
                    {t.startTest}
                    <span aria-hidden className="text-base leading-none">
                      →
                    </span>
                  </span>
                </div>
              </div>
            </Panel>
          </button>
        ))}
      </div>
    </div>
  );
}

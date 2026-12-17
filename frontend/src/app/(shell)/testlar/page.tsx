"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import {
  api,
  ApiError,
  BestScore,
  Era,
  fetchBestScores,
  fetchProgressSummary,
  fetchReviewSummary,
  getClientId,
  ProgressSummary,
  QuizDifficulty,
  QuizQuestion,
  ReviewSummary,
} from "@/lib/api";
import { eraEmoji, formatYear } from "@/lib/eras";
import { useBackdropEra } from "@/lib/backdrop";
import QuizRunner from "@/components/QuizRunner";
import Flashcards from "@/components/Flashcards";
import {
  DeckCard,
  loadQuizDeck,
  quizDeckScopesServerSnapshot,
  quizDeckScopesSnapshot,
  subscribeQuizDecks,
} from "@/lib/flashcards";
import ReviewQuiz from "@/components/ReviewQuiz";
import Button, { ButtonLink } from "@/components/ui/Button";
import { clearQuiz, listSavedQuizzes, loadQuiz, quizKey, SavedQuiz } from "@/lib/quizStorage";
import { ruPlural } from "@/lib/teacher";
import { goldHint } from "@/lib/quizHints";
import QuizNextSteps from "@/components/QuizNextSteps";
import SectionTitle from "@/components/ui/SectionTitle";
import Panel from "@/components/ui/Panel";
import Badge from "@/components/ui/Badge";
import { EraProgressBadge } from "@/components/ui/ProgressMarks";
import { CornerFrame } from "@/components/ui/Ornament";
import { pick, useLang, useT } from "@/lib/lang";
import OfflineNotice from "@/components/ui/OfflineNotice";
import { SkeletonCards } from "@/components/ui/Skeleton";
import { useCountry } from "@/lib/country";
import { NO_ERAS, useEras } from "@/lib/catalog";
import { isGradeEra, orderErasForGrade, useCurriculum, useGrade } from "@/lib/grade";
import { eraDescription, eraName } from "@/lib/content.ru";
import { GAMES, GAME_TXT } from "@/lib/games";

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
    goldNeed: (n: number) =>
      `До золота ещё ${n} ${ruPlural(n, "верный ответ", "верных ответа", "верных ответов")}`,
    goldDone: "Золото получено ✓",
    bestPrefix: (n: number, total: number) => `Лучший: ${n}/${total}`,
    xpRules:
      "XP полностью за первую попытку, половина — за побитый рекорд; каждые 5 верных подряд +1 XP",
    seconds: (n: number) => `${n} секунд`,
    noTimer: "Без таймера",
    overline: "Врата V",
    title: "Испытания",
    subtitle:
      "Выбери эпоху и оружие, проверь свои знания и набери XP. К каждой ошибке даётся пояснение.",
    startTest: "Начать испытание",
    yourGrade: "Твой класс",
    questionsN: (n: number) => `${n} ${ruPlural(n, "вопрос", "вопроса", "вопросов")}`,
    back: "Назад",
    resumeTitle: (era: string, level: string) => `Незаконченное испытание: ${era} · ${level}`,
    resumeGo: "Продолжить",
    resumeCancel: "Удалить черновик",
    reviewTitle: (n: number) => `Тетрадь ошибок: ${n}`,
    reviewDue: (n: number) => `Готово к повторению: ${n}`,
    reviewGo: "Повторить",
    studyLast: "Учить (последний тест)",
    studyTitle: "Вопросы теста",
    reviewEmpty: "Ошибок нет — молодец",
    reviewNotYet: "Пока рано повторять — ошибки вернутся в свой день",
    reviewBack: "Испытания",
    reviewHeading: "Тетрадь ошибок",
    gamesTitle: "Одна тема — шесть игр",
    gamesAria: "Игры",
  },
  en: {
    difficulty: {
      EASY: {
        label: "Easy",
        desc: "No timer — think calmly.",
        xp: "80%+ correct: +15 XP · 50%+: +5 XP",
      },
      MEDIUM: {
        label: "Medium",
        desc: "Two minutes for everything.",
        xp: "80%+ correct: +25 XP · 50%+: +15 XP",
      },
      HARD: {
        label: "Hard",
        desc: "Just one minute — be quick!",
        xp: "80%+ correct: +35 XP · 50%+: +20 XP",
      },
    },
    otherEra: "Another era",
    test: "Challenge",
    loadingQuestions: "Loading the questions…",
    pickWeapon: "Choose your weapon",
    pickWeaponSubtitle:
      "The harder the level, the more XP. Questions are drawn at random from the era's bank, mistakes are reviewed at the end.",
    goldNeed: (n: number) =>
      `${n} more ${n === 1 ? "correct answer" : "correct answers"} to gold`,
    goldDone: "Gold earned ✓",
    bestPrefix: (n: number, total: number) => `Best: ${n}/${total}`,
    xpRules:
      "Full XP for the first attempt, half for a beaten record; every 5 correct in a row +1 XP",
    seconds: (n: number) => `${n} seconds`,
    noTimer: "No timer",
    overline: "Gate V",
    title: "Challenges",
    subtitle:
      "Pick an era and a weapon, test your knowledge and earn XP. Every mistake comes with an explanation.",
    startTest: "Start the challenge",
    yourGrade: "Your grade",
    questionsN: (n: number) => `${n} ${n === 1 ? "question" : "questions"}`,
    back: "Back",
    resumeTitle: (era: string, level: string) => `Unfinished challenge: ${era} · ${level}`,
    resumeGo: "Continue",
    resumeCancel: "Delete the draft",
    reviewTitle: (n: number) => `Mistakes notebook: ${n}`,
    reviewDue: (n: number) => `Ready for review: ${n}`,
    reviewGo: "Review",
    studyLast: "Study (the last quiz)",
    studyTitle: "Quiz questions",
    reviewEmpty: "No mistakes — well done",
    reviewNotYet: "Too early to review — mistakes will return on their day",
    reviewBack: "Challenges",
    reviewHeading: "Mistakes notebook",
    gamesTitle: "One topic — six games",
    gamesAria: "Games",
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
    goldNeed: (n: number) => `Oltin uchun yana ${n} ta to'g'ri javob kerak`,
    goldDone: "Oltin olingan ✓",
    bestPrefix: (n: number, total: number) => `Eng yaxshi: ${n}/${total}`,
    xpRules:
      "XP birinchi urinishda to'liq, rekord yangilansa — yarmi; har 5 ta ketma-ket to'g'ri javob +1 XP",
    seconds: (n: number) => `${n} soniya`,
    noTimer: "Taymersiz",
    overline: "Darvoza V",
    title: "Sinovlar",
    subtitle:
      "Davrni va qurolingni tanla, bilimingni sinovdan o'tkaz va XP to'pla. Har bir xatoga izoh beriladi.",
    startTest: "Sinovni boshlash",
    yourGrade: "Sening sinfing",
    questionsN: (n: number) => `${n} savol`,
    back: "Orqaga",
    resumeTitle: (era: string, level: string) => `Tugallanmagan sinov: ${era} · ${level}`,
    resumeGo: "Davom ettirish",
    resumeCancel: "Qoralamani o'chirish",
    reviewTitle: (n: number) => `Xatolar daftari: ${n}`,
    reviewDue: (n: number) => `${n} ta takrorlashga tayyor`,
    reviewGo: "Takrorlash",
    studyLast: "O'rganish (oxirgi sinov)",
    studyTitle: "Test savollari",
    reviewEmpty: "Xatolar yo'q — barakalla",
    reviewNotYet: "Hozircha takrorlash vaqti kelmadi — xatolar o'z kuniga qaytadi",
    reviewBack: "Sinovlar",
    reviewHeading: "Xatolar daftari",
    gamesTitle: "Bir mavzu — oltita o'yin",
    gamesAria: "O'yinlar",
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
    goldNeed: (n: number) =>
      `До золота ще ${n} ${ruPlural(n, "правильна відповідь", "правильні відповіді", "правильних відповідей")}`,
    goldDone: "Золото отримано ✓",
    bestPrefix: (n: number, total: number) => `Найкращий: ${n}/${total}`,
    xpRules:
      "XP повністю за першу спробу, половина — за побитий рекорд; кожні 5 правильних поспіль +1 XP",
    seconds: (n: number) => `${n} секунд`,
    noTimer: "Без таймера",
    overline: "Брама V",
    title: "Випробування",
    subtitle:
      "Обери епоху і зброю, перевір свої знання та набери XP. До кожної помилки дається пояснення.",
    startTest: "Почати випробування",
    yourGrade: "Твій клас",
    questionsN: (n: number) => `${n} питань`,
    back: "Назад",
    resumeTitle: (era: string, level: string) => `Незавершене випробування: ${era} · ${level}`,
    resumeGo: "Продовжити",
    resumeCancel: "Видалити чернетку",
    reviewTitle: (n: number) => `Зошит помилок: ${n}`,
    reviewDue: (n: number) => `Готово до повторення: ${n}`,
    reviewGo: "Повторити",
    studyLast: "Вчити (останній тест)",
    studyTitle: "Питання тесту",
    reviewEmpty: "Помилок немає — молодець",
    reviewNotYet: "Поки рано повторювати — помилки повернуться у свій день",
    reviewBack: "Випробування",
    reviewHeading: "Зошит помилок",
    gamesTitle: "Одна тема — шість ігор",
    gamesAria: "Ігри",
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
  const gameTxt = useT(GAME_TXT);
  const { lang } = useLang();
  const { country } = useCountry();
  const [selected, setSelected] = useState<Era | null>(null);
  const [difficulty, setDifficulty] = useState<DifficultyOption | null>(null);
  const [questions, setQuestions] = useState<QuizQuestion[] | null>(null);
  /* Har yangi ishga tushirishda oshadi: QuizRunner kaliti o'zgarib, holati (javoblar, natija) tozalansin */
  const [attempt, setAttempt] = useState(0);
  /* Flesh-kartalar rejimi: test natijasidan yoki oxirgi sinov kolodasidan (B12).
     Serverga so'rov yo'q — koloda sessiyadan olinadi. */
  const [study, setStudy] = useState<DeckCard[] | null>(null);
  /* Qaysi davrlarning oxirgi sinov kolodasi sessiyada bor (`era:kod|era:kod`). */
  const deckScopes = useSyncExternalStore(
    subscribeQuizDecks,
    quizDeckScopesSnapshot,
    quizDeckScopesServerSnapshot,
  );
  const hasDeck = (eraCode: string) => deckScopes.split("|").includes(`era:${eraCode}`);
  function openLastDeck(eraCode: string) {
    const deck = loadQuizDeck(`era:${eraCode}`);
    if (deck.length > 0) setStudy(deck);
  }
  // Fon: tanlangan davr manzarasi (lib/backdrop.tsx)
  useBackdropEra(selected?.code ?? null);
  /* Davrlar ro'yxati umumiy keshdan (lib/catalog.tsx): sahifalar orasida qayta so'ralmaydi.
     Holat: ma'lumot bor — «ready», xato bo'lsa — «error», aks holda «loading». */
  const { data: erasData, error: erasError, refresh: refreshEras } = useEras(country);
  const eras = erasData ?? NO_ERAS;
  // Sinf (B34): o'quvchi sinfining davrlari ro'yxatda birinchi va «Sening sinfing» belgisi bilan
  const grade = useGrade();
  const curriculum = useCurriculum();
  const orderedEras = useMemo(() => orderErasForGrade(eras, curriculum, grade), [eras, curriculum, grade]);
  const status: "loading" | "ready" | "error" = erasData ? "ready" : erasError ? "error" : "loading";
  /* Davr kartalaridagi «Eng yaxshi» belgisi. null — javob hali kelmagan yoki
     xato: u holda belgi chizilmaydi («Hali yechilmagan» yolg'on bo'lib qolmasin). */
  const [progress, setProgress] = useState<ProgressSummary | null>(null);
  /* Davr bo'yicha eng yaxshi natija (barcha qiyinliklar birga) — «Oltin uchun yana N ta»
     maslahati uchun. Xato bo'lsa bo'sh: maslahat shunchaki chizilmaydi. */
  const [bestScores, setBestScores] = useState<BestScore[]>([]);
  /* 3-bosqichda savollar kelmadi (xato yoki 15 soniya kutish) — davr ro'yxati
     xatosi (`error`) bilan aralashmasin. */
  const [questionsError, setQuestionsError] = useState(false);
  /* Savollar xatosining sababi (ApiError) — OfflineNotice matnni shundan tanlaydi */
  const [questionsErr, setQuestionsErr] = useState<unknown>(null);
  /* F5 dan keyin qaytariladigan tugallanmagan sinovlar (lib/quizStorage.ts) */
  const [savedQuizzes, setSavedQuizzes] = useState<SavedQuiz[]>([]);
  /* Eskirgan javob yangi so'rovning ustiga yozilib qolmasin */
  const requestRef = useRef(0);
  /* Xatolar daftari (B11): ochiqmi, qaysi savollar bo'yicha (undefined — muddati yetganlar) va holati */
  const [review, setReview] = useState(false);
  const [reviewIds, setReviewIds] = useState<number[] | undefined>(undefined);
  /* undefined — hali yuklanmoqda (joy band qilinadi, CLS), null — xato (karta chizilmaydi) */
  const [reviewSummary, setReviewSummary] = useState<ReviewSummary | null | undefined>(undefined);
  /* Daftardan chiqqanda va sinovdan davr ro'yxatiga qaytganda daftar holati, eng yaxshi
     natijalar va progress qayta o'qiladi: sinov yangi xato/rekord qo'shgan bo'ladi, sahifa esa
     o'rnatilgan holda qoladi. */
  const [dataRefresh, setDataRefresh] = useState(0);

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

  /* Daftar holati. Xato bo'lsa — karta shunchaki chizilmaydi (yolg'on «0» ko'rsatilmaydi). */
  useEffect(() => {
    let live = true;
    fetchReviewSummary()
      .then((s) => {
        if (live) setReviewSummary(s);
      })
      .catch(() => {
        if (live) setReviewSummary(null);
      });
    return () => {
      live = false;
    };
  }, [dataRefresh]);

  /* Bosh sahifadagi eslatma «/testlar?daftar=1» ga olib keladi: daftar darrov ochiladi.
     Manzildan o'qiladi (useSearchParams Suspense chegarasini talab qiladi). */
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("daftar") === "1") {
      Promise.resolve().then(() => setReview(true));
    }
  }, []);

  /* Savollar 15 soniyada kelmasa — «Qayta urinish» paneli chiqadi, ekran qotib qolmaydi */
  const loadingQuestions = difficulty !== null && questions === null;
  useEffect(() => {
    if (!loadingQuestions) return;
    const timer = setTimeout(() => {
      setQuestionsErr(new ApiError("timeout"));
      setQuestionsError(true);
    }, QUESTIONS_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [loadingQuestions, attempt]);

  useEffect(() => {
    let live = true;
    fetchBestScores()
      .then((b) => {
        if (live) setBestScores(b);
      })
      .catch(() => {
        if (live) setBestScores([]);
      });
    return () => {
      live = false;
    };
  }, [dataRefresh]);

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
  }, [dataRefresh]);

  /* O'qituvchi topshirig'i (B27) «/testlar?era=temuriylar» (yoki tavsiya, B07, «?davr=temuriylar») ga olib keladi: davrlar
     yuklangach shu davr BIR MARTA tanlanadi va bola darrov qurol tanlashga
     tushadi. useSearchParams o'rniga manzildan o'qiladi — u Suspense chegarasini
     talab qilib, sahifaning server chizmasini bo'shatib qo'yardi. */
  const urlEraHandled = useRef(false);
  useEffect(() => {
    if (urlEraHandled.current || eras.length === 0) return;
    urlEraHandled.current = true;
    // «era» — o'qituvchi topshirig'i (B27), «davr» — «Keyingi qadam» tavsiyasi (B07)
    const params = new URLSearchParams(window.location.search);
    const code = params.get("era") ?? params.get("davr");
    const match = code ? eras.find((e) => e.code === code) : undefined;
    if (match) Promise.resolve().then(() => setSelected(match));
  }, [eras]);

  function reset() {
    requestRef.current++;
    setSelected(null);
    setDifficulty(null);
    setQuestions(null);
    setQuestionsError(false);
    refreshSaved();
    setDataRefresh((n) => n + 1);
  }

  /** «Boshqa daraja»: shu davrda qolamiz, qurol tanlash bosqichiga qaytamiz. */
  function changeLevel() {
    requestRef.current++;
    setQuestions(null);
    setDifficulty(null);
    setQuestionsError(false);
    refreshSaved();
    setDataRefresh((n) => n + 1);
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
    } catch (err) {
      if (request === requestRef.current) {
        setQuestionsErr(err);
        setQuestionsError(true);
      }
    }
  }

  /** Davr uchun oltin maslahati matni; urinish bo'lmasa null. */
  function goldLine(eraCode: string, withBest: boolean): string | null {
    const best = bestScores.find((b) => b.baseScope === `era:${eraCode}`);
    if (!best || best.total <= 0) return null;
    const hint = goldHint(best.bestScore, best.total);
    const text = hint.kind === "gold" ? t.goldDone : t.goldNeed(hint.need);
    return withBest ? `${t.bestPrefix(best.bestScore, best.total)} · ${text}` : text;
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

  /** Sinov natijasidagi «Xatolarni hozir takrorlash»: aynan shu savollar bo'yicha daftar. */
  function openReview(ids?: number[]) {
    setReviewIds(ids);
    setReview(true);
  }

  /** Daftardan «Sinovlarga»: boshiga qaytamiz va holatni yangilaymiz. */
  function closeReview() {
    setReview(false);
    setReviewIds(undefined);
    reset();
  }

  const backLink = (
    <button
      onClick={reset}
      className="inline-flex min-h-[44px] items-center gap-2 font-display text-[11px] font-semibold uppercase tracking-[0.24em] text-dust transition-colors hover:text-zar"
    >
      <span aria-hidden>←</span> {t.otherEra}
    </button>
  );

  // Xatolar daftari: davr/qurol tanlash o'rniga, o'sha joyda
  if (review) {
    return (
      <div className="space-y-6">
        <button
          onClick={closeReview}
          className="inline-flex min-h-[44px] items-center gap-2 font-display text-[11px] font-semibold uppercase tracking-[0.24em] text-dust transition-colors hover:text-zar"
        >
          <span aria-hidden>←</span> {t.reviewBack}
        </button>
        <h1 className="font-display text-2xl font-bold uppercase tracking-[0.06em] text-marble sm:text-3xl">
          {t.reviewHeading}
        </h1>
        <Panel corners girih className="p-6 sm:p-8">
          <ReviewQuiz ids={reviewIds} onExit={closeReview} />
        </Panel>
      </div>
    );
  }

  // Flesh-kartalar: oxirgi sinov kolodasi (davr kartasidan / qurol tanlashdan)
  if (study && selected && !difficulty) {
    return (
      <div className="space-y-6">
        <Flashcards
          preset={{ title: t.studyTitle, cards: study, scope: `era:${selected.code}` }}
          onExit={() => setStudy(null)}
        />
      </div>
    );
  }

  // 3-bosqich: sinov
  if (selected && difficulty) {
    return (
      <>
      {/* Flesh-kartalar natija ustida ochiladi; sinov holati (natija) yo'qolmasin deb yashiriladi */}
      {study && (
        <Flashcards
          preset={{ title: t.studyTitle, cards: study, scope: `era:${selected.code}` }}
          onExit={() => setStudy(null)}
        />
      )}
      <div className={`space-y-6 ${study ? "hidden" : ""}`}>
        {backLink}
        <div>
          <p className="flex items-center gap-2 font-display text-[11px] font-semibold uppercase tracking-[0.3em] text-zar/90">
            {eraEmoji(selected.code)} {eraName(selected, lang)}
          </p>
          <h1 className="mt-3 font-display text-2xl font-bold uppercase tracking-[0.06em] text-marble sm:text-3xl">
            {t.test} · {t.difficulty[difficulty.code].label}
            {questions ? ` · ${t.questionsN(questions.length)}` : ""}
          </h1>
        </div>
        <Panel corners girih className="p-6 sm:p-8">
          {questions === null && questionsError ? (
            <div className="space-y-4">
              <OfflineNotice error={questionsErr} onRetry={() => startTest(selected, difficulty)} />
              <div className="flex justify-center">
                <Button variant="steel" size="sm" className="min-h-[44px]" onClick={changeLevel}>
                  {t.back}
                </Button>
              </div>
            </div>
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
              onReviewNow={openReview}
              onStudy={setStudy}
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
      </>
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
          subtitle={[t.pickWeaponSubtitle, goldLine(selected.code, false)].filter(Boolean).join(" ")}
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
        {hasDeck(selected.code) && (
          <div className="flex justify-center">
            <Button
              variant="steel"
              size="sm"
              className="min-h-[44px]"
              onClick={() => openLastDeck(selected.code)}
            >
              {t.studyLast}
            </Button>
          </div>
        )}
        <p className="text-center text-xs leading-relaxed text-dust">{t.xpRules}</p>
      </div>
    );
  }

  // 1-bosqich: davr tanlash
  return (
    <div className="space-y-12">
      <SectionTitle overline={t.overline} title={t.title} subtitle={t.subtitle} transitionName="tt-gate-title" />

      {/* O'yin shablonlari (B73, B86): bir mavzu — oltita o'yin */}
      <Panel corners className="p-5">
        <p className="font-display text-[11px] font-semibold uppercase tracking-[0.28em] text-zar/90">
          {t.gamesTitle}
        </p>
        {/* Telefonda qat'iy 2×3 to'r, katak balandligi bir xil (ikki qator matn sig'adi): erkin
            o'ralishda veb-shrift kelgach tugmalar boshqa qatorlarga ko'chib, panel 54 px qisqarar
            va butun katalog sakrardi (CPU ×4 + sekin 4G: CLS 0,103) */}
        <nav aria-label={t.gamesAria} className="mt-3 grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap">
          {GAMES.map((g) => (
            <ButtonLink
              key={g.kind}
              href={`/oyinlar?kind=${g.kind}`}
              variant="steel"
              size="sm"
              className="min-h-[52px] w-full text-center leading-tight sm:min-h-[44px] sm:w-auto"
              title={gameTxt[g.kind].desc}
            >
              <span aria-hidden>{g.emoji}</span>
              {gameTxt[g.kind].title}
            </ButtonLink>
          ))}
        </nav>
      </Panel>

      {status === "error" && (
        <OfflineNotice error={erasError} onRetry={() => void refreshEras()} />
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

      {/* Daftar holati alohida so'rov bilan keladi: kelguncha karta o'rni band turadi, aks holda
          u katalog ustiga tushib, davrlar to'rini pastga itarardi (Lighthouse CLS, telefon) */}
      {reviewSummary === undefined && (
        <Panel corners aria-hidden className="flex items-center p-5">
          <span className="block h-5 w-48 max-w-full animate-pulse rounded bg-steel-2/50" />
        </Panel>
      )}

      {reviewSummary && (
        <Panel corners className="flex flex-wrap items-center justify-between gap-4 p-5">
          <div className="min-w-[12rem] flex-1">
            {reviewSummary.open === 0 ? (
              <p className="text-sm font-semibold text-marble">
                <span aria-hidden className="me-2">
                  🏅
                </span>
                {t.reviewEmpty}
              </p>
            ) : (
              <>
                <p className="text-sm font-semibold text-marble">
                  <span aria-hidden className="me-2">
                    📓
                  </span>
                  {t.reviewTitle(reviewSummary.open)}
                </p>
                <p className="mt-1 text-xs text-dust">
                  {reviewSummary.due > 0 ? t.reviewDue(reviewSummary.due) : t.reviewNotYet}
                </p>
              </>
            )}
          </div>
          {reviewSummary.open > 0 && (
            <Button
              variant="zar"
              size="sm"
              className="min-h-[44px]"
              disabled={reviewSummary.due === 0}
              onClick={() => openReview()}
            >
              {t.reviewGo}
            </Button>
          )}
        </Panel>
      )}

      {status === "loading" && <SkeletonCards />}

      <div className="grid gap-5 sm:grid-cols-2">
        {orderedEras.map((era, i) => (
          <div key={era.code} className="flex flex-col gap-2">
          <button
            onClick={() => setSelected(era)}
            className="tt-reveal group block flex-1 text-left"
            style={{ animationDelay: `${i * 70}ms` }}
          >
            <Panel className="h-full p-6 transition-all duration-500 ease-tt group-hover:-translate-y-1 group-hover:border-zar/50">
              <CornerFrame />
              <div className="flex items-start gap-4">
                <span aria-hidden className="text-3xl transition-transform duration-500 group-hover:scale-110">
                  {eraEmoji(era.code)}
                </span>
                <div className="flex-1">
                  {isGradeEra(curriculum, grade, era.code) && (
                    <Badge tone="feruza" className="mb-2">
                      {t.yourGrade}
                    </Badge>
                  )}
                  <p className="font-display text-[11px] font-semibold uppercase tracking-[0.22em] text-zar/90">
                    {formatYear(era.yearFrom, lang)} — {formatYear(era.yearTo, lang)}
                  </p>
                  <h2 className="mt-1.5 font-display text-base font-bold uppercase leading-snug tracking-[0.05em] text-marble">
                    {eraName(era, lang)}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-dust">{eraDescription(era, lang)}</p>
                  {progress && <EraProgressBadge entry={progress.eras[era.code]} />}
                  {goldLine(era.code, !progress) && (
                    <p className="mt-2 text-xs font-semibold text-zar-bright/90">
                      {goldLine(era.code, !progress)}
                    </p>
                  )}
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
          {hasDeck(era.code) && (
            <Button
              variant="steel"
              size="sm"
              className="min-h-[44px] w-full"
              onClick={() => {
                setSelected(era);
                openLastDeck(era.code);
              }}
            >
              {t.studyLast}
            </Button>
          )}
          </div>
        ))}
      </div>
    </div>
  );
}

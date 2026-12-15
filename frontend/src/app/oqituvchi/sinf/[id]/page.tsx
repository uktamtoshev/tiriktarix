"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  addManyToNextLesson, assignHref, classAverage, ClassPupil, ClassReport, createQuestionsAssignment, dueInDays, fmtDate, inLang,
  isIdle, parseAssignPrefill, Period, PERIOD_LABEL, PERIODS, pickedQuestionIds, pupilName, pupilsCsv, questionsCsv, questionText,
  pupilShortName, rankPupils, ruPlural, teacherApi, xpFor,
} from "@/lib/teacher";
import { useLang, useT } from "@/lib/lang";
import { AdminButton, AdminCard, Cell, Empty, Notice, Pill, Row, Spinner, StatTile, Table } from "@/components/admin/ui";
import WeekBars from "@/components/teacher/WeekBars";
import PupilCards from "@/components/teacher/PupilCards";
import AwardSheet, { AwardTarget } from "@/components/teacher/AwardSheet";
import FirstVisitTips from "@/components/teacher/FirstVisitTips";
import ClassInvite from "@/components/teacher/ClassInvite";
import Assignments from "@/components/teacher/Assignments";
import GradeTable from "@/components/teacher/GradeTable";
import QuestionBars from "@/components/teacher/QuestionBars";
import { buildRows, DEFAULT_THRESHOLDS, PupilScore, topicScores } from "@/lib/grades";
import { markStep } from "@/lib/teacherOnboarding";
import { api, Era } from "@/lib/api";
import { isPrintableScope, printHref } from "@/lib/print";

type Sort = "week" | "xp" | "avg" | "name";
type View = "cards" | "table";
type Tab = "report" | "assignments";

const MEDALS = ["🥇", "🥈", "🥉"];

/** O'quvchilarni ommaviy qo'shish sahifasiga havola (B53) — AdminButton ko'rinishida, lekin haqiqiy <a>. */
const ADD_PUPILS_LINK =
  "inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-sm border border-zar-bright/60 bg-[linear-gradient(180deg,#f3d98b,#c8a247)] px-4 py-2 font-display text-xs font-semibold uppercase tracking-[0.12em] text-[#241c06] transition hover:brightness-110";

const TXT = {
  uz: {
    loading: "Yuklanmoqda…",
    tabReport: "Hisobot",
    tabAssignments: "Topshiriqlar",
    tabsLabel: "Sinf bo'limlari",
    back: "← Sinflar",
    classFallback: "Sinf",
    classCode: "Sinf kodi",
    codeHint: "Bola saytda «Mening sinfim» (/sinfim) sahifasida kiritadi",
    addPupils: "O'quvchilar qo'shish / loginlar",
    pupils: "O'quvchilar",
    activeWeek: "Shu hafta faol",
    allActive: "Hamma shug'ullandi",
    idleN: (n: number) => `${n} ta bola bu hafta hech narsa qilmadi`,
    avgScore: "O'rtacha natija",
    avgHint: "Barcha testlardagi to'g'ri javoblar ulushi",
    thisWeek: "Shu hafta",
    weekHint: "test · suhbat",
    nobody: "Hali hech kim qo'shilmadi. O'quvchilarga sinf kodini bering: ",
    openGuide: "Qo'llanmani ochish",
    rating: "Reyting jadvali",
    showPodium: "Podiumni ko'rsatish",
    ratingAll: "Jami XP bo'yicha — butun davr.",
    ratingPeriod: (week: boolean) => `${week ? "Oxirgi 7" : "Oxirgi 30"} kunda sinovlardan olingan XP. Bu davrda XP olmaganlar ro'yxatda yo'q.`,
    noXpPeriod: "Bu davrda hali hech kim XP olmadi.",
    levelOf: (n: number) => `${n}-daraja`,
    activity4: "Sinf faolligi, 4 hafta",
    activityHint: "Butun sinf bo'yicha testlar va suhbatlar",
    heroTalks: "Ajdodlar bilan suhbatlar",
    heroTalksHint: "Sinf eng ko'p gaplashganlar",
    noTalks: "Hali hech kim ajdodlar bilan gaplashmagan.",
    talks: (n: number) => `${n} suhbat`,
    topics: "Mavzular bo'yicha natija",
    topicsHint: "Eng zaif mavzu birinchi — darsda shuni takrorlang",
    noQuizzes: "Sinf hali test yechmagan.",
    topicsHead: ["Mavzu", "Urinishlar", "O'quvchilar", "O'rtacha natija", ""],
    assignTopic: "Topshiriq qilib bering",
    assignTopicLabel: (n: string) => `Topshiriq qilib bering: ${n}`,
    kitLink: "Dars to'plami →",
    kitLinkLabel: (n: string) => `Dars to'plami: ${n}`,
    cards: "Kartochkalar",
    table: "Jadval",
    search: "Ism bo'yicha qidirish",
    csv: "CSV yuklab olish",
    sortBy: "Saralash:",
    sorts: [["week", "Haftalik faollik"], ["xp", "XP"], ["avg", "O'rtacha natija"], ["name", "Ism"]] as [Sort, string][],
    clickName: "Ism ustiga bosing — batafsil sahifa ochiladi",
    notFound: "Bunday ism topilmadi.",
    tableHead: ["O'quvchi", "Daraja", "XP", "Seriya", "7 kunda", "O'rtacha", "Xatosiz", "Ajdodlar", "Filmlar", "Yutuqlar", "Oxirgi faollik", "Maqtov", ""],
    days: (n: number) => `${n} kun`,
    weekPill: (q: number, c: number) => `${q} test · ${c} suhbat`,
    remove: "Chiqarish",
    confirmRemove: (name: string) => `${name} ni sinfdan chiqarasizmi? Progressi saqlanadi.`,
    journal: "Jurnal",
    journalAvg: "Jurnal (o'rtacha)",
    journalAvgTitle: "o'rtacha natija",
    journalHide: "Jurnalni yopish",
    hardest: "Eng qiyin savollar",
    hardestHint: (days: number) => `Xato ulushi bo'yicha, ${days} kun`,
    periodLabel: "Davr",
    periods: (n: number) => `${n} kun`,
    hardHead: ["Savol", "Xato %", "Urinishlar", "Taqsimot", ""],
    tooFew: "Hali yetarli javob yo'q (kamida 3 urinish)",
    makeAssignment: "Shu savollardan topshiriq",
    creating: "Yaratilmoqda…",
    createFailed: "Topshiriq yaratilmadi. Qayta urinib ko'ring.",
    addNext: "Keyingi darsga qo'shish",
    added: "Qo'shildi ✔",
    csvQuestions: "CSV",
    pickHint: (n: number) => `Tanlangan: ${n}. Tanlamasangiz — xatosi 40 % dan yuqori savollar olinadi.`,
    pickRow: (q: string) => `Tanlash: ${q}`,
    attemptsOf: (a: number, p: number) => `${a} (${p} o'quvchi)`,
    print: "Chop etish",
    award: "Maqtash",
    awardPupil: (name: string) => `Maqtash: ${name}`,
    awardedTodayTitle: "Bugun maqtalgan",
    printTest: "Test",
    printCards: "Kartochkalar",
    printTestLabel: (topic: string) => `Chop etish: ${topic} — kalitli test`,
    printCardsLabel: (topic: string) => `Chop etish: ${topic} — kartochkalar`,
  },
  ru: {
    loading: "Загрузка…",
    tabReport: "Отчёт",
    tabAssignments: "Задания",
    tabsLabel: "Разделы класса",
    back: "← Классы",
    classFallback: "Класс",
    classCode: "Код класса",
    codeHint: "Ребёнок вводит его на сайте на странице «Мой класс» (/sinfim)",
    addPupils: "Добавить учеников / логины",
    pupils: "Ученики",
    activeWeek: "Активны на этой неделе",
    allActive: "Занимались все",
    idleN: (n: number) => `${n} ${ruPlural(n, "ребёнок", "ребёнка", "детей")} на этой неделе ничего не делали`,
    avgScore: "Средний результат",
    avgHint: "Доля верных ответов во всех тестах",
    thisWeek: "На этой неделе",
    weekHint: "тесты · беседы",
    nobody: "Пока никто не присоединился. Дайте ученикам код класса: ",
    openGuide: "Открыть памятку",
    rating: "Рейтинг",
    showPodium: "Показать подиум",
    ratingAll: "По общему XP — за всё время.",
    ratingPeriod: (week: boolean) => `XP, набранный в тестах за последние ${week ? 7 : 30} дней. Кто не набрал XP за этот период, в списке нет.`,
    noXpPeriod: "За этот период никто ещё не набрал XP.",
    levelOf: (n: number) => `${n}-й уровень`,
    activity4: "Активность класса, 4 недели",
    activityHint: "Тесты и беседы всего класса",
    heroTalks: "Беседы с предками",
    heroTalksHint: "С кем класс говорил чаще всего",
    noTalks: "Пока никто не беседовал с предками.",
    talks: (n: number) => `${n} ${ruPlural(n, "беседа", "беседы", "бесед")}`,
    topics: "Результат по темам",
    topicsHint: "Самая слабая тема первой — повторите её на уроке",
    noQuizzes: "Класс ещё не решал тесты.",
    topicsHead: ["Тема", "Попытки", "Ученики", "Средний результат", ""],
    assignTopic: "Дать как задание",
    assignTopicLabel: (n: string) => `Дать как задание: ${n}`,
    kitLink: "Набор урока →",
    kitLinkLabel: (n: string) => `Набор урока: ${n}`,
    cards: "Карточки",
    table: "Таблица",
    search: "Поиск по имени",
    csv: "Скачать CSV",
    sortBy: "Сортировка:",
    sorts: [["week", "Активность за неделю"], ["xp", "XP"], ["avg", "Средний результат"], ["name", "Имя"]] as [Sort, string][],
    clickName: "Нажмите на имя — откроется подробная страница",
    notFound: "Такое имя не найдено.",
    tableHead: ["Ученик", "Уровень", "XP", "Серия", "За 7 дней", "Средний", "Без ошибок", "Предки", "Фильмы", "Достижения", "Последняя активность", "Похвалы", ""],
    days: (n: number) => `${n} ${ruPlural(n, "день", "дня", "дней")}`,
    weekPill: (q: number, c: number) => `${q} ${ruPlural(q, "тест", "теста", "тестов")} · ${c} ${ruPlural(c, "беседа", "беседы", "бесед")}`,
    remove: "Исключить",
    confirmRemove: (name: string) => `Исключить ${name} из класса? Прогресс сохранится.`,
    journal: "Журнал",
    journalAvg: "Журнал (средний)",
    journalAvgTitle: "средний результат",
    journalHide: "Скрыть журнал",
    hardest: "Самые трудные вопросы",
    hardestHint: (days: number) => `По доле ошибок, ${days} ${ruPlural(days, "день", "дня", "дней")}`,
    periodLabel: "Период",
    periods: (n: number) => `${n} ${ruPlural(n, "день", "дня", "дней")}`,
    hardHead: ["Вопрос", "Ошибок %", "Попытки", "Распределение", ""],
    tooFew: "Пока мало ответов (минимум 3 попытки)",
    makeAssignment: "Задание из этих вопросов",
    creating: "Создаём…",
    createFailed: "Не удалось создать задание. Попробуйте ещё раз.",
    addNext: "В следующий урок",
    added: "Добавлено ✔",
    csvQuestions: "CSV",
    pickHint: (n: number) => `Выбрано: ${n}. Если ничего не выбрано — берутся вопросы с долей ошибок выше 40 %.`,
    pickRow: (q: string) => `Выбрать: ${q}`,
    attemptsOf: (a: number, p: number) => `${a} (${p} ${ruPlural(p, "ученик", "ученика", "учеников")})`,
    print: "Печать",
    award: "Похвалить",
    awardPupil: (name: string) => `Похвалить: ${name}`,
    awardedTodayTitle: "Сегодня уже хвалили",
    printTest: "Тест",
    printCards: "Карточки",
    printTestLabel: (topic: string) => `Печать: ${topic} — тест с ключом`,
    printCardsLabel: (topic: string) => `Печать: ${topic} — карточки`,
  },
  en: {
    loading: "Loading…",
    tabReport: "Report",
    tabAssignments: "Assignments",
    tabsLabel: "Class sections",
    back: "← Classes",
    classFallback: "Class",
    classCode: "Class code",
    codeHint: "The child enters it on the \"My class\" page (/sinfim)",
    addPupils: "Add pupils / logins",
    pupils: "Pupils",
    activeWeek: "Active this week",
    allActive: "Everyone practised",
    idleN: (n: number) => `${n} ${n === 1 ? "child" : "children"} did nothing this week`,
    avgScore: "Average score",
    avgHint: "Share of correct answers across all quizzes",
    thisWeek: "This week",
    weekHint: "quizzes · chats",
    nobody: "Nobody has joined yet. Give the pupils the class code: ",
    openGuide: "Open the guide",
    rating: "Ranking",
    showPodium: "Show the podium",
    ratingAll: "By total XP — all time.",
    ratingPeriod: (week: boolean) => `XP earned in quizzes over the last ${week ? 7 : 30} days. Those who earned no XP in this period are not in the list.`,
    noXpPeriod: "Nobody has earned XP in this period yet.",
    levelOf: (n: number) => `Level ${n}`,
    activity4: "Class activity, 4 weeks",
    activityHint: "Quizzes and chats of the whole class",
    heroTalks: "Chats with ancestors",
    heroTalksHint: "Who the class talked to most often",
    noTalks: "Nobody has chatted with the ancestors yet.",
    talks: (n: number) => `${n} ${n === 1 ? "chat" : "chats"}`,
    topics: "Results by topic",
    topicsHint: "The weakest topic first — review it in class",
    noQuizzes: "The class has not taken any quizzes yet.",
    topicsHead: ["Topic", "Attempts", "Pupils", "Average score", ""],
    assignTopic: "Assign as a task",
    assignTopicLabel: (n: string) => `Assign as a task: ${n}`,
    kitLink: "Lesson kit →",
    kitLinkLabel: (n: string) => `Lesson kit: ${n}`,
    cards: "Cards",
    table: "Table",
    search: "Search by name",
    csv: "Download CSV",
    sortBy: "Sort:",
    sorts: [["week", "Activity this week"], ["xp", "XP"], ["avg", "Average score"], ["name", "Name"]] as [Sort, string][],
    clickName: "Tap a name — the detail page will open",
    notFound: "No such name found.",
    tableHead: ["Pupil", "Level", "XP", "Streak", "Last 7 days", "Average", "No mistakes", "Ancestors", "Films", "Achievements", "Last activity", "Praise", ""],
    days: (n: number) => `${n} ${n === 1 ? "day" : "days"}`,
    weekPill: (q: number, c: number) => `${q} ${q === 1 ? "quiz" : "quizzes"} · ${c} ${c === 1 ? "chat" : "chats"}`,
    remove: "Remove",
    confirmRemove: (name: string) => `Remove ${name} from the class? The progress will be kept.`,
    journal: "Register",
    journalAvg: "Register (average)",
    journalAvgTitle: "average score",
    journalHide: "Hide the register",
    hardest: "Hardest questions",
    hardestHint: (days: number) => `By share of mistakes, ${days} ${days === 1 ? "day" : "days"}`,
    periodLabel: "Period",
    periods: (n: number) => `${n} ${n === 1 ? "day" : "days"}`,
    hardHead: ["Question", "Mistakes %", "Attempts", "Distribution", ""],
    tooFew: "Too few answers so far (at least 3 attempts)",
    makeAssignment: "An assignment from these questions",
    creating: "Creating…",
    createFailed: "Could not create the assignment. Please try again.",
    addNext: "To the next lesson",
    added: "Added ✔",
    csvQuestions: "CSV",
    pickHint: (n: number) => `Selected: ${n}. If nothing is selected, questions with a mistake share above 40% are taken.`,
    pickRow: (q: string) => `Select: ${q}`,
    attemptsOf: (a: number, p: number) => `${a} (${p} ${p === 1 ? "pupil" : "pupils"})`,
    print: "Print",
    award: "Praise",
    awardPupil: (name: string) => `Praise: ${name}`,
    awardedTodayTitle: "Already praised today",
    printTest: "Test",
    printCards: "Cards",
    printTestLabel: (topic: string) => `Print: ${topic} — test with a key`,
    printCardsLabel: (topic: string) => `Print: ${topic} — cards`,
  },
};

/** Davr tugmalari (B57): serverdagi QuestionReport.DAYS bilan bir xil. */
const HARD_DAYS = [7, 30, 90] as const;

/** «#topshiriq-12» — shu topshiriq tafsiloti ochiladi (o'quvchi sahifasidan o'tish). */
function assignmentFromHash(): number | null {
  if (typeof window === "undefined") return null;
  const m = /^#topshiriq-(\d+)$/.exec(window.location.hash);
  return m ? Number(m[1]) : null;
}

/** Natija ulushi uchun yorliq rangi: 50 % dan past — ogohlantirish, 75 % dan yuqori — yaxshi. */
function scoreTone(pct: number | null): "ok" | "warn" | "dust" {
  if (pct === null) return "dust";
  if (pct < 50) return "warn";
  if (pct >= 75) return "ok";
  return "dust";
}

/**
 * Sinf sahifasi. Yuqorida umumiy raqamlar, so'ng reyting jadvali (davr
 * tanlanadi), sinfning to'rt haftalik faolligi, mavzular (eng zaifi birinchi)
 * va sinf ko'p gaplashgan ajdodlar. Pastda to'liq jadval: qidiruv, saralash,
 * CSV. Standart saralash — haftalik faollik: to'xtab qolganlar pastda,
 * kulrang belgi bilan.
 */
export default function SinfPage() {
  const t = useT(TXT);
  const periodLabel = useT(PERIOD_LABEL);
  const { lang } = useLang();
  const { id } = useParams<{ id: string }>();
  const [report, setReport] = useState<ClassReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sort, setSort] = useState<Sort>("week");
  const [period, setPeriod] = useState<Period>("WEEK");
  const [query, setQuery] = useState("");
  /** Kartochkalar — sinfni «yuzidan» ko'rish (ClassDojo uslubi); jadval — raqamlar bilan ishlash. */
  const [view, setView] = useState<View>("cards");
  /** «Hisobot» — odatdagi sahifa; «Topshiriqlar» — muddatli topshiriqlar (B27). */
  // B55: «Diqqat talab» havolasi #topshiriqlar bilan kelsa — shu yorliq ochiladi
  const [tab, setTab] = useState<Tab>(() =>
    typeof window !== "undefined" && (window.location.hash === "#topshiriqlar" || assignmentFromHash() !== null || parseAssignPrefill(window.location.search) !== null)
      ? "assignments"
      : "report",
  );
  /** B57: yaratilgan «savollar ro'yxati» topshirig'i — «Topshiriqlar» yorlig'i uni darrov ochadi. */
  const [openAssignment, setOpenAssignment] = useState<number | null>(assignmentFromHash);
  /** B64: «Topshiriq qilib bering» / «Bugungi dars» havolasi — mastyor mavzu va muddat bilan ochiladi. */
  const [assignPrefill] = useState(() => (typeof window !== "undefined" ? parseAssignPrefill(window.location.search) : null));
  /** B57: «Eng qiyin savollar» davri (kun), tanlangan savollar va holatlar. */
  const [days, setDays] = useState<number>(30);
  const [picked, setPicked] = useState<Set<number>>(() => new Set());
  const [addedNext, setAddedNext] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  /** B79: qaysi mavzuning jurnal jadvali ochiq (scope) va butun sinf «o'rtacha» jadvali. */
  const [journalTopic, setJournalTopic] = useState<string | null>(null);
  const [journalAvg, setJournalAvg] = useState(false);

  /** B30: maqtov varag'i — kimga ochilgan (null — yopiq). */
  const [awardTo, setAwardTo] = useState<AwardTarget[] | "class" | null>(null);

  /** B63: sinfda hali test yo'q bo'lsa «Chop etish» tugmasi birinchi davrga olib boradi. */
  const [fallbackEra, setFallbackEra] = useState<string | null>(null);

  /** So'rovlar tartibi: davr tugmalari tez bosilganda eski javob yangisini bosib ketmasin. */
  const loadSeq = useRef(0);
  const load = useCallback(() => {
    const seq = ++loadSeq.current;
    teacherApi<ClassReport>(`/api/teacher/classes/${id}?days=${days}`)
      .then((r) => {
        if (seq !== loadSeq.current) return;
        setReport(r);
        setError(null);
      })
      .catch((e: Error) => {
        if (seq === loadSeq.current) setError(e.message);
      });
  }, [id, days]);

  useEffect(() => {
    load();
  }, [load]);

  // B55: #oquvchilar kabi langarga hisobot yuklangach suramiz (karta undan oldin yo'q edi)
  const anchored = useRef(false);
  useEffect(() => {
    if (!report || anchored.current) return;
    anchored.current = true;
    const hash = window.location.hash.slice(1);
    if (hash) document.getElementById(hash)?.scrollIntoView?.({ behavior: "smooth", block: "start" });
  }, [report]);

  const topicScope = report?.topics.find((x) => isPrintableScope(x.scope))?.scope ?? null;
  useEffect(() => {
    if (!report || topicScope) return;
    let alive = true;
    api<Era[]>("/api/eras")
      .then((eras) => {
        if (alive && eras.length > 0) setFallbackEra(eras[0].code);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [report, topicScope]);
  const printScope = topicScope ?? (fallbackEra ? `era:${fallbackEra}` : null);

  // Hisobot ochildi va sinfda o'quvchi bor — cheklistning 4-qadami (B81)
  useEffect(() => {
    if (report && report.pupils.length > 0) markStep("hisobot");
  }, [report]);

  const remove = async (p: ClassPupil) => {
    if (!window.confirm(t.confirmRemove(pupilName(p)))) return;
    await teacherApi(`/api/teacher/classes/${id}/pupils/${p.profileId}`, { method: "DELETE" });
    load();
  };

  const all = useMemo(() => report?.pupils ?? [], [report]);
  const pupils = useMemo(() => {
    const q = query.trim().toLowerCase();
    return all
      .filter((p) => !q || pupilName(p).toLowerCase().includes(q))
      .sort((a, b) => {
        if (sort === "xp") return b.xp - a.xp;
        if (sort === "avg") return (b.avgScorePct ?? -1) - (a.avgScorePct ?? -1) || b.quizzesTotal - a.quizzesTotal;
        if (sort === "week") return b.quizzesWeek + b.chatsWeek - (a.quizzesWeek + a.chatsWeek) || b.xp - a.xp;
        return pupilName(a).localeCompare(pupilName(b));
      });
  }, [all, query, sort]);

  const ranked = useMemo(() => rankPupils(all, period), [all, period]);
  const topXp = ranked.length ? xpFor(ranked[0], period) : 0;

  const idle = all.filter(isIdle);
  const avg = classAverage(all);
  const quizzesWeek = all.reduce((n, p) => n + p.quizzesWeek, 0);
  const chatsWeek = all.reduce((n, p) => n + p.chatsWeek, 0);

  /** Butun sinf: o'quvchining umumiy o'rtacha foizi bo'yicha jurnal qatorlari. */
  const avgRows = useMemo(() => {
    const scores = new Map<number, PupilScore>(all.map((p) => [p.profileId, p.avgScorePct === null ? null : { pct: p.avgScorePct }]));
    return buildRows(all, scores, DEFAULT_THRESHOLDS);
  }, [all]);

  const hardest = useMemo(() => report?.hardestQuestions ?? [], [report]);
  const togglePicked = (qid: number) => {
    setAddedNext(false);
    setPicked((prev) => {
      const next = new Set(prev);
      if (!next.delete(qid)) next.add(qid);
      return next;
    });
  };
  const changeDays = (n: number) => {
    setDays(n);
    setPicked(new Set());
    setAddedNext(false);
  };
  const addToNextLesson = () => {
    addManyToNextLesson(pickedQuestionIds(hardest, picked));
    setAddedNext(true);
  };
  const makeAssignment = async () => {
    const ids = pickedQuestionIds(hardest, picked);
    if (ids.length === 0 || creating) return;
    setCreating(true);
    setCreateError(null);
    try {
      const created = await createQuestionsAssignment(id, { questionIds: ids, dueAt: dueInDays(7) });
      setOpenAssignment(created.id);
      setTab("assignments");
      document.getElementById("sinf-bolimlar")?.scrollIntoView?.({ block: "start" });
    } catch (e) {
      setCreateError(e instanceof Error && e.message ? e.message : t.createFailed);
    } finally {
      setCreating(false);
    }
  };
  const exportQuestionsCsv = () => {
    if (!report) return;
    const blob = new Blob([questionsCsv(hardest, lang)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `savollar-${report.classroom.nameUz.replace(/[^\p{L}\p{N}-]+/gu, "_")}-${days}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportCsv = () => {
    if (!report) return;
    const blob = new Blob([pupilsCsv(pupils, lang)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${report.classroom.nameUz.replace(/[^\p{L}\p{N}-]+/gu, "_")}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8">
      <Link href="/oqituvchi" className="inline-flex min-h-[44px] items-center text-[11px] font-semibold uppercase tracking-[0.2em] text-dust hover:text-marble">{t.back}</Link>

      {error && <Notice>{error}</Notice>}
      {!report && !error && <Spinner label={t.loading} />}

      {report && (
        <>
          <header className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-display text-[10px] font-semibold uppercase tracking-[0.3em] text-zar/90">{report.classroom.schoolUz ?? t.classFallback}</p>
              <h1 className="mt-1 font-display text-2xl font-bold uppercase tracking-[0.08em] text-marble">{report.classroom.nameUz}</h1>
            </div>
            <div className="text-right">
              <p className="font-display text-[10px] font-semibold uppercase tracking-[0.22em] text-zar/85">{t.classCode}</p>
              <p className="font-mono text-2xl font-bold tracking-[0.3em] text-zar-bright">{report.classroom.code}</p>
              <p className="text-[11px] text-dust">{t.codeHint}</p>
              <ClassInvite code={report.classroom.code} nameUz={report.classroom.nameUz} schoolUz={report.classroom.schoolUz} />
              <div className="mt-3 flex flex-wrap justify-end gap-2">
                <AdminButton
                  variant="zar"
                  className="min-h-[44px]"
                  disabled={report.pupils.length === 0}
                  onClick={() => setAwardTo("class")}
                >
                  <span aria-hidden>🌟</span> {t.award}
                </AdminButton>
                <Link href={`/oqituvchi/sinf/${id}/oquvchilar`} className={ADD_PUPILS_LINK}>{t.addPupils}</Link>
                {printScope && (
                  <Link href={printHref(printScope, "packet")} target="_blank" rel="noopener" className={ADD_PUPILS_LINK}>
                    🖨 {t.print}
                  </Link>
                )}
              </div>
            </div>
          </header>

          <FirstVisitTips />

          <div id="sinf-bolimlar" role="group" aria-label={t.tabsLabel} className="inline-flex scroll-mt-24 overflow-hidden rounded-sm border border-zar/30">
            {([["report", t.tabReport], ["assignments", t.tabAssignments]] as [Tab, string][]).map(([v, label]) => (
              <button
                key={v}
                onClick={() => setTab(v)}
                aria-pressed={tab === v}
                className={`min-h-[44px] px-4 font-display text-[11px] font-semibold uppercase tracking-[0.12em] transition ${
                  tab === v ? "bg-zar/20 text-zar-bright" : "text-dust hover:text-marble"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {tab === "assignments" && <Assignments classroomId={id} pupils={report.pupils} initialOpenId={openAssignment} prefill={assignPrefill} />}

          {tab === "report" && (
          <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatTile label={t.pupils} value={all.length} />
            <StatTile
              label={t.activeWeek}
              value={`${all.length - idle.length} / ${all.length}`}
              tone="feruza"
              hint={idle.length === 0 ? t.allActive : t.idleN(idle.length)}
            />
            <StatTile
              label={t.avgScore}
              value={avg === null ? "—" : `${avg} %`}
              tone={avg !== null && avg < 50 ? "qon" : "zar"}
              hint={t.avgHint}
            />
            <StatTile label={t.thisWeek} value={`${quizzesWeek} · ${chatsWeek}`} tone="dust" hint={t.weekHint} />
          </div>

          {all.length === 0 ? (
            <Empty>
              {t.nobody}{report.classroom.code}
              <span className="mt-4 block">
                <Link href={`/oqituvchi/sinf/${id}/oquvchilar`} className={ADD_PUPILS_LINK}>{t.addPupils}</Link>
              </span>
              <span className="mt-3 block">
                <Link href="/oqituvchi/qollanma" className="inline-flex min-h-[44px] items-center text-xs font-semibold text-zar-bright underline-offset-4 hover:underline">{t.openGuide}</Link>
              </span>
            </Empty>
          ) : (
            <>
              {/* ===================== Reyting ===================== */}
              <AdminCard
                title={t.rating}
                action={
                  <div className="flex flex-wrap gap-2">
                    <Link href={`/oqituvchi/sinf/${id}/podium`} className={ADD_PUPILS_LINK}>{t.showPodium}</Link>
                    {PERIODS.map((p) => (
                      <AdminButton key={p} size="sm" variant={period === p ? "zar" : undefined} onClick={() => setPeriod(p)} aria-pressed={period === p}>
                        {periodLabel[p]}
                      </AdminButton>
                    ))}
                  </div>
                }
              >
                <p className="mb-4 text-[11px] text-dust">
                  {period === "ALL" ? t.ratingAll : t.ratingPeriod(period === "WEEK")}
                </p>
                {ranked.length === 0 ? (
                  <Empty>{t.noXpPeriod}</Empty>
                ) : (
                  <ol className="space-y-2">
                    {ranked.map((p, i) => {
                      const xp = xpFor(p, period);
                      const width = topXp > 0 ? Math.max(4, Math.round((xp / topXp) * 100)) : 0;
                      return (
                        <li key={p.profileId} className="relative overflow-hidden rounded-sm border border-steel-2/70 bg-steel/30">
                          <div aria-hidden className={`absolute inset-y-0 left-0 ${i === 0 ? "bg-zar/20" : "bg-zar/10"}`} style={{ width: `${width}%` }} />
                          <div className="relative flex flex-wrap items-center gap-x-4 gap-y-1 px-3 py-2 text-sm">
                            <span className="w-8 shrink-0 text-center font-display text-base font-bold text-zar-bright">{MEDALS[i] ?? i + 1}</span>
                            <Link href={`/oqituvchi/oquvchi/${p.profileId}`} className="min-w-0 flex-1 truncate font-semibold text-marble underline-offset-4 hover:text-zar-bright hover:underline">
                              {pupilName(p)}
                            </Link>
                            <span className="hidden text-[11px] text-dust sm:inline">{t.levelOf(p.level)} · {inLang(p.rankRu, p.rankUz, lang)}</span>
                            <span className="text-[11px] text-dust">🔥 {p.streakDays}</span>
                            <span className="w-24 shrink-0 text-right font-display text-base font-bold text-zar-bright">{xp} XP</span>
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                )}
              </AdminCard>

              <div className="grid gap-6 lg:grid-cols-2">
                <AdminCard title={t.activity4} action={<span className="text-[11px] text-dust">{t.activityHint}</span>}>
                  <WeekBars weeks={report.weeks} />
                </AdminCard>

                <AdminCard title={t.heroTalks} action={<span className="text-[11px] text-dust">{t.heroTalksHint}</span>}>
                  {report.heroes.length === 0 ? <Empty>{t.noTalks}</Empty> : (
                    <ul className="flex flex-wrap gap-2">
                      {report.heroes.map((h) => (
                        <li key={h.slug ?? h.nameUz} className="rounded-sm border border-zar/25 bg-steel/60 px-3 py-1.5 text-xs">
                          <span className="font-semibold text-marble">{inLang(h.nameRu, h.nameUz, lang)}</span>
                          <span className="text-dust"> · {t.talks(h.conversations)}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </AdminCard>
              </div>

              {/* ===================== Mavzular ===================== */}
              <div id="mavzular" className="scroll-mt-24">
              <AdminCard title={t.topics} action={<span className="text-[11px] text-dust">{t.topicsHint}</span>}>
                {report.topics.length === 0 ? <Empty>{t.noQuizzes}</Empty> : (
                  <Table head={[...t.topicsHead, ""]}>
                    {report.topics.map((topic) => {
                      const scores = topicScores(topic);
                      const open = scores !== null && journalTopic === topic.scope;
                      return [
                      <Row key={topic.scope}>
                        <Cell className="font-semibold">{inLang(topic.labelRu, topic.label, lang)}</Cell>
                        <Cell className="text-dust">{topic.attempts}</Cell>
                        <Cell className="text-dust">{topic.pupils}</Cell>
                        <Cell>
                          <div className="flex items-center gap-3">
                            <div className="h-2 w-32 rounded-sm bg-steel/70">
                              <div className={`h-2 rounded-sm ${topic.avgScorePct < 50 ? "bg-qon/70" : topic.avgScorePct >= 75 ? "bg-feruza/70" : "bg-zar/70"}`} style={{ width: `${topic.avgScorePct}%` }} />
                            </div>
                            <Pill tone={scoreTone(topic.avgScorePct)}>{topic.avgScorePct} %</Pill>
                          </div>
                        </Cell>
                        <Cell className="text-right">
                          <span className="inline-flex flex-wrap items-center justify-end gap-x-3 gap-y-1">
                            {/* Faqat davr/ajdod/film mavzusi topshiriq bo'la oladi (o'yin, kirish sinovi va h.k. — yo'q) */}
                            {/^(era|hero|film):/.test(topic.scope) && (
                              <Link href={assignHref(id, topic.scope)} aria-label={t.assignTopicLabel(inLang(topic.labelRu, topic.label, lang))}>
                                <AdminButton size="sm" className="min-h-[44px]" tabIndex={-1}>{t.assignTopic}</AdminButton>
                              </Link>
                            )}
                            {topic.scope.startsWith("era:") && (
                              <Link
                                href={`/oqituvchi/dars/${topic.scope.slice(4)}`}
                                aria-label={t.kitLinkLabel(inLang(topic.labelRu, topic.label, lang))}
                                className="inline-flex min-h-[44px] items-center text-xs font-semibold text-zar-bright underline-offset-4 hover:underline"
                              >
                                {t.kitLink}
                              </Link>
                            )}
                          </span>
                        </Cell>
                        <Cell className="text-right">
                          {isPrintableScope(topic.scope) && (
                            <span className="mr-2 inline-flex flex-wrap justify-end gap-x-3">
                              <Link
                                href={printHref(topic.scope, "test", 10)}
                                target="_blank"
                                rel="noopener"
                                aria-label={t.printTestLabel(inLang(topic.labelRu, topic.label, lang))}
                                className="inline-flex min-h-[44px] items-center text-xs font-semibold text-zar-bright underline-offset-4 hover:underline"
                              >
                                🖨 {t.printTest}
                              </Link>
                              <Link
                                href={printHref(topic.scope, "cards")}
                                target="_blank"
                                rel="noopener"
                                aria-label={t.printCardsLabel(inLang(topic.labelRu, topic.label, lang))}
                                className="inline-flex min-h-[44px] items-center text-xs font-semibold text-zar-bright underline-offset-4 hover:underline"
                              >
                                {t.printCards}
                              </Link>
                            </span>
                          )}
                          {scores && (
                            <AdminButton
                              size="sm"
                              className="min-h-[44px]"
                              variant={open ? "zar" : undefined}
                              aria-expanded={open}
                              aria-label={`${t.journal}: ${inLang(topic.labelRu, topic.label, lang)}`}
                              onClick={() => setJournalTopic(open ? null : topic.scope)}
                            >
                              {t.journal}
                            </AdminButton>
                          )}
                        </Cell>
                      </Row>,
                      open && scores && (
                        <tr key={`${topic.scope}:journal`}>
                          <td colSpan={5} className="px-0 py-3">
                            <GradeTable
                              key={topic.scope}
                              rows={buildRows(all, scores, DEFAULT_THRESHOLDS)}
                              transferKey={`topic:${id}:${topic.scope}`}
                              title={inLang(topic.labelRu, topic.label, lang)}
                            />
                          </td>
                        </tr>
                      ),
                      ];
                    })}
                  </Table>
                )}
              </AdminCard>
              </div>

              {/* ===================== Eng qiyin savollar (B57) ===================== */}
              <div id="savollar" className="scroll-mt-24">
              <AdminCard
                title={t.hardest}
                action={
                  <div className="flex flex-wrap items-center gap-2" role="group" aria-label={t.periodLabel}>
                    <span className="text-[11px] text-dust">{t.hardestHint(days)}</span>
                    {HARD_DAYS.map((n) => (
                      <AdminButton key={n} size="sm" className="min-h-[44px]" variant={days === n ? "zar" : undefined} aria-pressed={days === n} onClick={() => changeDays(n)}>
                        {t.periods(n)}
                      </AdminButton>
                    ))}
                  </div>
                }
              >
                {hardest.length === 0 ? <Empty>{t.tooFew}</Empty> : (
                  <>
                    <Table head={t.hardHead}>
                      {hardest.map((q) => (
                        <Row key={q.questionId}>
                          <Cell className="max-w-xs font-semibold">
                            <span className="block text-marble">{questionText(q, lang)}</span>
                            {q.scopeLabel && <span className="mt-0.5 block text-[11px] font-normal text-dust">{inLang(q.scopeLabelRu, q.scopeLabel, lang)}</span>}
                          </Cell>
                          <Cell><Pill tone={q.wrongPct >= 50 ? "warn" : "dust"}>{q.wrongPct} %</Pill></Cell>
                          <Cell className="text-dust">{t.attemptsOf(q.attempts, q.pupils)}</Cell>
                          <Cell><QuestionBars stat={q} lang={lang} /></Cell>
                          <Cell className="text-right">
                            <label className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center">
                              <input
                                type="checkbox"
                                className="h-5 w-5 accent-[#c8a247]"
                                checked={picked.has(q.questionId)}
                                onChange={() => togglePicked(q.questionId)}
                                aria-label={t.pickRow(questionText(q, lang))}
                              />
                            </label>
                          </Cell>
                        </Row>
                      ))}
                    </Table>
                    <p className="mt-3 text-[11px] text-dust">{t.pickHint(picked.size)}</p>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <AdminButton variant="zar" className="min-h-[44px]" disabled={creating || pickedQuestionIds(hardest, picked).length === 0} onClick={makeAssignment}>
                        {creating ? t.creating : t.makeAssignment}
                      </AdminButton>
                      <AdminButton className="min-h-[44px]" disabled={pickedQuestionIds(hardest, picked).length === 0} onClick={addToNextLesson}>{t.addNext}</AdminButton>
                      {addedNext && <Pill tone="ok">{t.added}</Pill>}
                      <AdminButton className="min-h-[44px]" onClick={exportQuestionsCsv}>{t.csvQuestions}</AdminButton>
                    </div>
                    {createError && <div className="mt-3"><Notice>{createError}</Notice></div>}
                  </>
                )}
              </AdminCard>
              </div>

              {/* ===================== O'quvchilar: kartochkalar / jadval ===================== */}
              <div id="oquvchilar" className="scroll-mt-24">
              <AdminCard
                title={t.pupils}
                action={
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="mr-2 inline-flex overflow-hidden rounded-sm border border-zar/30">
                      {([["cards", t.cards], ["table", t.table]] as [View, string][]).map(([v, label]) => (
                        <button
                          key={v}
                          onClick={() => setView(v)}
                          aria-pressed={view === v}
                          className={`px-3 py-1 pointer-coarse:min-h-11 font-display text-[11px] font-semibold uppercase tracking-[0.12em] transition ${
                            view === v ? "bg-zar/20 text-zar-bright" : "text-dust hover:text-marble"
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                    <input
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder={t.search}
                      aria-label={t.search}
                      className="w-44 rounded-sm border border-zar/25 bg-steel/70 px-3 py-1.5 text-xs text-parchment outline-none focus:border-zar/70"
                    />
                    <AdminButton size="sm" onClick={exportCsv}>{t.csv}</AdminButton>
                  </div>
                }
              >
                {view === "cards" ? (
                  <PupilCards
                    pupils={pupils}
                    period={period}
                    onPeriod={setPeriod}
                    onAward={(p) => setAwardTo([{ profileId: p.profileId, name: pupilShortName(p) }])}
                    classId={id}
                  />
                ) : (
                <>
                <div className="mb-4 flex flex-wrap items-center gap-2">
                  <span className="text-[11px] text-dust">{t.sortBy}</span>
                  {t.sorts.map(([s, label]) => (
                    <AdminButton key={s} size="sm" variant={sort === s ? "zar" : undefined} onClick={() => setSort(s)} aria-pressed={sort === s}>{label}</AdminButton>
                  ))}
                  <AdminButton size="sm" className="min-h-[44px]" variant={journalAvg ? "zar" : undefined} aria-pressed={journalAvg} onClick={() => setJournalAvg((v) => !v)}>
                    {journalAvg ? t.journalHide : t.journalAvg}
                  </AdminButton>
                  <span className="ml-auto text-[11px] text-dust">{t.clickName}</span>
                </div>
                {journalAvg && (
                  <div className="mb-4">
                    <GradeTable rows={avgRows} transferKey={`avg:${id}`} title={`${report.classroom.nameUz} · ${t.journalAvgTitle}`} />
                  </div>
                )}
                {pupils.length === 0 ? <Empty>{t.notFound}</Empty> : (
                  <Table head={t.tableHead}>
                    {pupils.map((p) => {
                      const off = isIdle(p);
                      return (
                        <Row key={p.profileId}>
                          <Cell className="font-semibold">
                            <Link href={`/oqituvchi/oquvchi/${p.profileId}`} className="text-marble underline-offset-4 hover:text-zar-bright hover:underline">{pupilName(p)}</Link>
                          </Cell>
                          <Cell className="text-dust">{p.level} · {inLang(p.rankRu, p.rankUz, lang)}</Cell>
                          <Cell>
                            {p.xp}
                            {p.xpWeek > 0 && <span className="ml-1 text-[11px] text-feruza-bright">+{p.xpWeek}</span>}
                          </Cell>
                          <Cell className="text-dust">{t.days(p.streakDays)}</Cell>
                          <Cell><Pill tone={off ? "dust" : "ok"}>{t.weekPill(p.quizzesWeek, p.chatsWeek)}</Pill></Cell>
                          <Cell>{p.avgScorePct === null ? <span className="text-dust">—</span> : <Pill tone={scoreTone(p.avgScorePct)}>{p.avgScorePct} %</Pill>}</Cell>
                          <Cell className="text-dust">{p.perfectQuizzes} / {p.quizzesTotal}</Cell>
                          <Cell className="text-dust">{p.heroesTalked}</Cell>
                          <Cell className="text-dust">{p.filmsCompleted}</Cell>
                          <Cell className="text-dust">{p.achievementsEarned} / {p.achievementsTotal}</Cell>
                          <Cell className="text-[11px] text-dust">{fmtDate(p.lastActiveDate, lang)}</Cell>
                          <Cell>
                            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => setAwardTo([{ profileId: p.profileId, name: pupilShortName(p) }])}
                                title={p.awardedToday ? t.awardedTodayTitle : t.award}
                                aria-label={`${t.awardPupil(pupilShortName(p))}${p.awardedToday ? ` — ${t.awardedTodayTitle}` : ""}`}
                                className="grid h-11 w-11 place-items-center rounded-full border border-zar/30 bg-steel/60 text-lg transition hover:border-zar"
                              >
                                <span aria-hidden>🌟</span>
                              </button>
                              {p.awardedToday && <span aria-hidden className="font-bold text-feruza-bright">✓</span>}
                              <span className="text-dust">{p.awardsTotal}</span>
                            </span>
                          </Cell>
                          <Cell className="text-right"><AdminButton size="sm" onClick={() => remove(p)}>{t.remove}</AdminButton></Cell>
                        </Row>
                      );
                    })}
                  </Table>
                )}
                </>
                )}
              </AdminCard>
              </div>
            </>
          )}
          </>
          )}
          {awardTo && (
            <AwardSheet
              classId={id}
              targets={awardTo}
              classSize={report.pupils.length}
              onClose={() => setAwardTo(null)}
              onDone={load}
            />
          )}
        </>
      )}
    </div>
  );
}

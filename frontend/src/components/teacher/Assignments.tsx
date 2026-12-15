"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { api, Era, Film, Hero } from "@/lib/api";
import {
  ASSIGNMENT_KIND_LABEL, assignmentCsv, AssignmentGrid, assignmentTitle, AssignmentKind, AssignmentView, ClassPupil,
  closeAssignment, createAssignment, daysLeft, dateInputValue, ddmmyyyy, endOfDayIso, extendAssignment, extendedDue,
  fetchAssignmentGrid, fetchAssignments, fetchKitGames, fetchQuestionGrid, fetchVariantPool, GridRow, gridName, inLang,
  notDoneRows,
  pupilName, QuestionGrid, reminderText, ruPlural, TeacherApiError,
} from "@/lib/teacher";
import {
  canBeHonest, defaultGoal, GAME_GOAL_TXT, gameScope, goalPresets, HONEST_TXT, isHonest, MAX_GOAL_POINTS,
  parseGameScope, poolState, VARIANT_SIZE,
} from "@/lib/assignments";
import { GAME_TXT, gameHref, gameInfo, GAMES, type GameKind } from "@/lib/games";
import { pick, useLang, useT, type Lang } from "@/lib/lang";
import { buildRows, DEFAULT_THRESHOLDS, PupilScore } from "@/lib/grades";
import { AdminButton, AdminCard, Cell, Empty, Notice, Pill, Row, Spinner, Table } from "@/components/admin/ui";
import GradeTable from "@/components/teacher/GradeTable";
import AnswerGrid from "@/components/teacher/AnswerGrid";
import GuestResults from "@/components/teacher/GuestResults";

const KINDS: AssignmentKind[] = ["QUIZ_ERA", "QUIZ_HERO", "FILM", "HERO_TALK", "CARDS", "GAME"];
const DEFAULT_DAYS = 7;
const DEFAULT_MIN_SCORE = 80;
const FIELD =
  "min-h-[44px] w-full rounded-sm border border-zar/25 bg-steel/70 px-3 py-2 text-sm text-parchment outline-none focus:border-zar/70";
const TOUCH = "min-h-[44px]";

const TXT = {
  uz: {
    title: "Topshiriqlar",
    newOne: "Yangi topshiriq",
    loading: "Yuklanmoqda…",
    empty: "Hali topshiriq yo'q. «Yangi topshiriq» tugmasi bilan sinfga muddatli topshiriq bering — bajarilganini sayt o'zi hisoblaydi.",
    created: "Topshiriq berildi",
    due: (date: string) => `Muddat: ${date}`,
    daysLeft: (n: number) => (n > 0 ? `${n} kun qoldi` : n === 0 ? "Bugun oxirgi kun" : `Muddat o'tdi (${-n} kun)`),
    progress: (done: number, total: number) => `${done}/${total} bajardi`,
    partial: (n: number) => `yana ${n} ta bola chegaradan past natija oldi`,
    closedPill: "Yopilgan",
    toClass: "Butun sinf",
    toSome: (n: number) => `${n} ta o'quvchi`,
    open: "Ochish",
    // mastyor
    steps: ["Nima?", "Kimga?", "Muddat"],
    stepOf: (n: number) => `${n}-qadam / 3`,
    back: "Orqaga",
    next: "Keyingi",
    give: "Berish",
    cancel: "Bekor qilish",
    kindHint: "Topshiriq turi",
    topic: "Mavzu",
    topicPlaceholder: "Mavzuni tanlang…",
    topicLoading: "Mavzular yuklanmoqda…",
    topicFailed: "Mavzularni yuklab bo'lmadi. Internetni tekshirib, sahifani yangilang.",
    groupEras: "Davrlar",
    groupHeroes: "Ajdodlar",
    whoHint: "Kim bajaradi?",
    whole: "Butun sinf",
    chosen: "Tanlab",
    pickPupils: "O'quvchilarni belgilang",
    noPupils: "Sinfda hali o'quvchi yo'q.",
    selectedN: (n: number) => `Tanlandi: ${n}`,
    dueDate: "Muddat (shu kunning oxirigacha)",
    minScore: "Eng kam natija, %",
    minScoreHint: "Bo'sh qoldirsangiz — bajarilgani yetarli",
    attempts: "Urinishlar soni (ixtiyoriy)",
    titleLabel: "Sarlavha",
    bonusNote: "Muddatida bajargan bola bonus XP oladi, kechikkani — yarmini.",
    pastDate: "Muddat bugundan oldin bo'lmasin.",
    saveFailed: "Topshiriqni berib bo'lmadi: ",
    rejected:
      "Topshiriq qabul qilinmadi: bu mavzu bo'yicha ochiq topshiriq allaqachon bor (uni uzaytiring yoki yoping), ochiq topshiriqlar juda ko'p yoki ma'lumotlar noto'g'ri.",
    badScore: "Eng kam natija 1 dan 100 gacha bo'lsin.",
    badTries: "Urinishlar soni 1 dan 20 gacha bo'lsin.",
    // tafsilot
    backToList: "← Topshiriqlar",
    gridHead: ["O'quvchi", "Holat", "Urinishlar", "Sana"],
    questionsGrid: "Savollar bo'yicha",
    doneOk: (pct: number | null) => (pct === null ? "Bajardi ✓" : `Bajardi ✓ ${pct}%`),
    doneLow: (pct: number | null) => (pct === null ? "Bajardi" : `Bajardi ${pct}%`),
    notStarted: "Boshlamadi",
    late: "Kech",
    notDoneTitle: "Bajarmaganlar",
    notDoneHint: "Telegram guruhiga tayyor matn:",
    everyoneDone: "Hamma bajardi. Eslatish shart emas.",
    copy: "Nusxalash",
    copied: "Matn nusxalandi",
    copySelect: "Matn tanlandi — Ctrl+C (telefonda: «Nusxalash») bosing",
    extendTitle: "Muddatni uzaytirish",
    plus3: "+3 kun",
    plus7: "+7 kun",
    saveDate: "Saqlash",
    extended: "Muddat uzaytirildi",
    csv: "CSV yuklab olish",
    closeIt: "Topshiriqni yopish",
    confirmClose: "Topshiriq yopilsinmi? O'quvchilar uni endi ko'rmaydi.",
    closedDone: "Topshiriq yopildi",
    actionFailed: "Bajarib bo'lmadi: ",
    attemptsN: (n: number) => `${n} urinish`,
    // o'yin-topshiriq (B90)
    gamePick: "O'yin",
    gameEra: "Davr",
    eraPlaceholder: "Davrni tanlang…",
    allEras: "Barcha davrlar",
    allOnlyNote: "Barcha davrlar bo'yicha — davr tanlanmaydi",
    notAvailable: "Bu davr uchun ma'lumot kam — boshqa o'yin yoki davrni tanlang",
    goal: "Maqsad: jami ball",
    goalPreset: (r: number, p: number) => `≈${r} raund · ${p}`,
    goalPresetsLabel: "Tayyor maqsadlar",
    goalHint:
      "Har bir to'g'ri javob — 1 ball. Bola istagancha o'ynaydi, ballar qo'shilib boradi — sust o'quvchi ham ko'proq o'ynab bajaradi.",
    goalHintQachon:
      "«Qachon?»da har 100 ochko — 1 ball. Bola istagancha o'ynaydi, ballar qo'shilib boradi — sust o'quvchi ham ko'proq o'ynab bajaradi.",
    badGoal: "Maqsad 1 dan 200 gacha bo'lsin.",
    gridHeadGame: ["O'quvchi", "Ball", "Raundlar", "Sana"],
    roundsN: (n: number) => `${n} raund`,
    gameStarted: (n: number) => `yana ${n} ta bola o'ynashni boshladi`,
    gameLine: (g: number, label: string) => `Maqsad: ${g} ball · o'yin: ${label}`,
    previewGame: "O'yinni ko'rish →",
    gameTitle: (game: string, era: string) => `O'yin · ${game} · ${era}`,
    allErasLower: "barcha davrlar",
    // halol nazorat (B91)
    honestTitle: "Halol nazorat",
    revealLabel: "Javoblar ochiladi",
    revealNow: "Darhol",
    revealAfter: "Muddat tugagach",
    variantLabel: "Har kimga o'z varianti",
    no: "Yo'q",
    yes: "Ha",
    oneAttempt: "Nazoratda bitta urinish: yuborgach javob o'zgarmaydi",
    poolOk: (n: number, p: number) => `Har bir o'quvchiga ${n} ta savol — mavzudagi ${p} ta savoldan tanlanadi`,
    poolSmall: (p: number) =>
      `Bu mavzuda savollar kam (${p} ta) — variantlar deyarli bir xil bo'ladi. Boshqa mavzu tanlang yoki variantsiz bering.`,
    poolLoading: "Savollar soni tekshirilmoqda…",
    honestLine: (reveal: boolean, variant: boolean, n: number, p: number | null) =>
      [
        reveal ? "Javoblar muddat tugagach ochiladi" : null,
        variant ? `${reveal ? "har" : "Har"} kimga ${n} ta savol${p !== null ? ` (${p} tadan)` : ""}` : null,
      ].filter(Boolean).join(" · "),
  },
  ru: {
    title: "Задания",
    newOne: "Новое задание",
    loading: "Загрузка…",
    empty: "Заданий пока нет. Кнопкой «Новое задание» дайте классу задание со сроком — выполнение сайт посчитает сам.",
    created: "Задание выдано",
    due: (date: string) => `Срок: ${date}`,
    daysLeft: (n: number) =>
      n > 0
        ? `${n} ${ruPlural(n, "день", "дня", "дней")} осталось`
        : n === 0 ? "Сегодня последний день" : `Срок вышел (${-n} ${ruPlural(-n, "день", "дня", "дней")})`,
    progress: (done: number, total: number) => `${done}/${total} выполнили`,
    partial: (n: number) => `ещё ${n} ${ruPlural(n, "ученик получил", "ученика получили", "учеников получили")} результат ниже порога`,
    closedPill: "Закрыто",
    toClass: "Весь класс",
    toSome: (n: number) => `${n} ${ruPlural(n, "ученик", "ученика", "учеников")}`,
    open: "Открыть",
    steps: ["Что?", "Кому?", "Срок"],
    stepOf: (n: number) => `Шаг ${n} из 3`,
    back: "Назад",
    next: "Дальше",
    give: "Выдать",
    cancel: "Отмена",
    kindHint: "Вид задания",
    topic: "Тема",
    topicPlaceholder: "Выберите тему…",
    topicLoading: "Темы загружаются…",
    topicFailed: "Не удалось загрузить темы. Проверьте интернет и обновите страницу.",
    groupEras: "Эпохи",
    groupHeroes: "Предки",
    whoHint: "Кто выполняет?",
    whole: "Весь класс",
    chosen: "Выбрать",
    pickPupils: "Отметьте учеников",
    noPupils: "В классе пока нет учеников.",
    selectedN: (n: number) => `Выбрано: ${n}`,
    dueDate: "Срок (до конца этого дня)",
    minScore: "Минимальный результат, %",
    minScoreHint: "Если оставить пустым — достаточно выполнить",
    attempts: "Число попыток (необязательно)",
    titleLabel: "Название",
    bonusNote: "Кто выполнит в срок — получит бонус XP, кто опоздает — половину.",
    pastDate: "Срок не может быть раньше сегодняшнего дня.",
    saveFailed: "Не удалось выдать задание: ",
    rejected:
      "Задание не принято: по этой теме уже есть открытое задание (продлите или закройте его), открытых заданий слишком много или данные неверны.",
    badScore: "Минимальный результат — от 1 до 100.",
    badTries: "Число попыток — от 1 до 20.",
    backToList: "← Задания",
    gridHead: ["Ученик", "Статус", "Попытки", "Дата"],
    questionsGrid: "По вопросам",
    doneOk: (pct: number | null) => (pct === null ? "Выполнил ✓" : `Выполнил ✓ ${pct}%`),
    doneLow: (pct: number | null) => (pct === null ? "Выполнил" : `Выполнил ${pct}%`),
    notStarted: "Не начал",
    late: "С опозданием",
    notDoneTitle: "Не выполнили",
    notDoneHint: "Готовый текст для группы в Telegram:",
    everyoneDone: "Выполнили все. Напоминать не нужно.",
    copy: "Копировать",
    copied: "Текст скопирован",
    copySelect: "Текст выделен — нажмите Ctrl+C (на телефоне: «Копировать»)",
    extendTitle: "Продлить срок",
    plus3: "+3 дня",
    plus7: "+7 дней",
    saveDate: "Сохранить",
    extended: "Срок продлён",
    csv: "Скачать CSV",
    closeIt: "Закрыть задание",
    confirmClose: "Закрыть задание? Ученики его больше не увидят.",
    closedDone: "Задание закрыто",
    actionFailed: "Не удалось выполнить: ",
    attemptsN: (n: number) => `${n} ${ruPlural(n, "попытка", "попытки", "попыток")}`,
    gamePick: "Игра",
    gameEra: "Эпоха",
    eraPlaceholder: "Выберите эпоху…",
    allEras: "Все эпохи",
    allOnlyNote: "По всем эпохам — эпоху выбирать не нужно",
    notAvailable: "Для этой эпохи мало данных — выберите другую игру или эпоху",
    goal: "Цель: сумма очков",
    goalPreset: (r: number, p: number) => `≈${r} ${ruPlural(r, "раунд", "раунда", "раундов")} · ${p}`,
    goalPresetsLabel: "Готовые цели",
    goalHint:
      "Каждый верный ответ — 1 очко. Ученик играет сколько хочет, очки копятся — даже слабый ученик выполнит, просто сыграв больше.",
    goalHintQachon:
      "В «Когда?» каждые 100 игровых очков — 1 очко задания. Ученик играет сколько хочет, очки копятся — даже слабый ученик выполнит, просто сыграв больше.",
    badGoal: "Цель — от 1 до 200 очков.",
    gridHeadGame: ["Ученик", "Очки", "Раунды", "Дата"],
    roundsN: (n: number) => `${n} ${ruPlural(n, "раунд", "раунда", "раундов")}`,
    gameStarted: (n: number) => `ещё ${n} ${ruPlural(n, "ученик начал", "ученика начали", "учеников начали")} играть`,
    honestTitle: "Честная контрольная",
    revealLabel: "Ответы открываются",
    revealNow: "Сразу",
    revealAfter: "После срока",
    variantLabel: "Свой вариант каждому",
    no: "Нет",
    yes: "Да",
    oneAttempt: "В контрольной одна попытка: после отправки ответ не меняется",
    poolOk: (n: number, p: number) =>
      `Каждому ученику ${n} ${ruPlural(n, "вопрос", "вопроса", "вопросов")} из ${p} ${ruPlural(p, "вопроса", "вопросов", "вопросов")} темы`,
    poolSmall: (p: number) =>
      `В этой теме мало вопросов (${p}) — варианты почти совпадут. Выберите другую тему или дайте без вариантов.`,
    poolLoading: "Проверяем число вопросов…",
    honestLine: (reveal: boolean, variant: boolean, n: number, p: number | null) =>
      [
        reveal ? "Ответы откроются после срока" : null,
        variant
          ? `${reveal ? "каждому" : "Каждому"} ${n} ${ruPlural(n, "вопрос", "вопроса", "вопросов")}${p !== null ? ` (из ${p})` : ""}`
          : null,
      ].filter(Boolean).join(" · "),
    gameLine: (g: number, label: string) => `Цель: ${g} ${ruPlural(g, "очко", "очка", "очков")} · игра: ${label}`,
    previewGame: "Посмотреть игру →",
    gameTitle: (game: string, era: string) => `Игра · ${game} · ${era}`,
    allErasLower: "все эпохи",
  },
  en: {
    title: "Assignments",
    newOne: "New assignment",
    loading: "Loading…",
    empty: "No assignments yet. With the \"New assignment\" button give the class a task with a deadline — the site counts the completion itself.",
    created: "The assignment is given",
    due: (date: string) => `Due: ${date}`,
    daysLeft: (n: number) =>
      n > 0
        ? `${n} ${n === 1 ? "day" : "days"} left`
        : n === 0 ? "Today is the last day" : `Overdue (${-n} ${-n === 1 ? "day" : "days"})`,
    progress: (done: number, total: number) => `${done}/${total} completed`,
    partial: (n: number) => `${n} more ${n === 1 ? "pupil" : "pupils"} got a result below the threshold`,
    closedPill: "Closed",
    toClass: "Whole class",
    toSome: (n: number) => `${n} ${n === 1 ? "pupil" : "pupils"}`,
    open: "Open",
    steps: ["What?", "Who?", "Deadline"],
    stepOf: (n: number) => `Step ${n} of 3`,
    back: "Back",
    next: "Next",
    give: "Assign",
    cancel: "Cancel",
    kindHint: "Assignment type",
    topic: "Topic",
    topicPlaceholder: "Pick a topic…",
    topicLoading: "Loading the topics…",
    topicFailed: "Could not load the topics. Check your internet and refresh the page.",
    groupEras: "Eras",
    groupHeroes: "Ancestors",
    whoHint: "Who does it?",
    whole: "Whole class",
    chosen: "Choose",
    pickPupils: "Select the pupils",
    noPupils: "The class has no pupils yet.",
    selectedN: (n: number) => `Selected: ${n}`,
    dueDate: "Deadline (until the end of that day)",
    minScore: "Minimum result, %",
    minScoreHint: "If left empty — completing it is enough",
    attempts: "Number of attempts (optional)",
    titleLabel: "Title",
    bonusNote: "Whoever completes it on time gets bonus XP, whoever is late — half.",
    pastDate: "The deadline cannot be earlier than today.",
    saveFailed: "Could not assign: ",
    rejected:
      "The assignment was not accepted: there is already an open assignment on this topic (extend or close it), there are too many open assignments, or the data is wrong.",
    badScore: "The minimum result is from 1 to 100.",
    badTries: "The number of attempts is from 1 to 20.",
    backToList: "← Assignments",
    gridHead: ["Pupil", "Status", "Attempts", "Date"],
    questionsGrid: "By question",
    doneOk: (pct: number | null) => (pct === null ? "Done ✓" : `Done ✓ ${pct}%`),
    doneLow: (pct: number | null) => (pct === null ? "Done" : `Done ${pct}%`),
    notStarted: "Not started",
    late: "Late",
    notDoneTitle: "Not completed",
    notDoneHint: "Ready text for the Telegram group:",
    everyoneDone: "Everyone completed it. No reminder needed.",
    copy: "Copy",
    copied: "Text copied",
    copySelect: "The text is selected — press Ctrl+C (on a phone: \"Copy\")",
    extendTitle: "Extend the deadline",
    plus3: "+3 days",
    plus7: "+7 days",
    saveDate: "Save",
    extended: "The deadline is extended",
    csv: "Download CSV",
    closeIt: "Close the assignment",
    confirmClose: "Close the assignment? Pupils will no longer see it.",
    closedDone: "The assignment is closed",
    actionFailed: "Could not do it: ",
    attemptsN: (n: number) => `${n} ${n === 1 ? "attempt" : "attempts"}`,
    gamePick: "Game",
    gameEra: "Era",
    eraPlaceholder: "Pick an era…",
    allEras: "All eras",
    allOnlyNote: "Across all eras — no need to pick an era",
    notAvailable: "There is too little data for this era — pick another game or era",
    goal: "Goal: sum of points",
    goalPreset: (r: number, p: number) => `≈${r} ${r === 1 ? "round" : "rounds"} · ${p}`,
    goalPresetsLabel: "Ready goals",
    goalHint:
      "Every correct answer is 1 point. The pupil plays as much as they like, points add up — even a weaker pupil will complete it by simply playing more.",
    goalHintQachon:
      "In \"Qachon?\" every 100 game points are 1 assignment point. The pupil plays as much as they like, points add up — even a weaker pupil will complete it by simply playing more.",
    badGoal: "The goal is from 1 to 200 points.",
    gridHeadGame: ["Pupil", "Points", "Rounds", "Date"],
    roundsN: (n: number) => `${n} ${n === 1 ? "round" : "rounds"}`,
    gameStarted: (n: number) => `${n} more ${n === 1 ? "pupil has" : "pupils have"} started playing`,
    honestTitle: "Honest test",
    revealLabel: "Answers open",
    revealNow: "Immediately",
    revealAfter: "After the deadline",
    variantLabel: "A separate variant for everyone",
    no: "No",
    yes: "Yes",
    oneAttempt: "The test has one attempt: after sending, the answer does not change",
    poolOk: (n: number, p: number) =>
      `Each pupil gets ${n} ${n === 1 ? "question" : "questions"} out of ${p} on the topic`,
    poolSmall: (p: number) =>
      `This topic has few questions (${p}) — the variants will almost coincide. Pick another topic or give it without variants.`,
    poolLoading: "Checking the number of questions…",
    honestLine: (reveal: boolean, variant: boolean, n: number, p: number | null) =>
      [
        reveal ? "Answers will open after the deadline" : null,
        variant
          ? `${reveal ? "each" : "Each"} gets ${n} ${n === 1 ? "question" : "questions"}${p !== null ? ` (of ${p})` : ""}`
          : null,
      ].filter(Boolean).join(" · "),
    gameLine: (g: number, label: string) => `Goal: ${g} ${g === 1 ? "point" : "points"} · game: ${label}`,
    previewGame: "Preview the game →",
    gameTitle: (game: string, era: string) => `Game · ${game} · ${era}`,
    allErasLower: "all eras",
  },
};

/** Mavzular katalogi — jadval ochilganda bir marta yuklanadi. */
type Catalog = { eras: Era[]; heroes: Hero[]; films: Film[] };

/** Mavzu ro'yxati elementi: scope va ko'rsatiladigan nom. */
type TopicOption = { scope: string; label: string };

/** Tanlangan tur uchun mavzular: davr, ajdod, film (faqat ko'rish mumkinlari) yoki davr+ajdod. */
function topicGroups(kind: AssignmentKind, cat: Catalog, lang: Lang, t: { groupEras: string; groupHeroes: string }) {
  const eras: TopicOption[] = cat.eras.map((e) => ({ scope: `era:${e.code}`, label: inLang(e.nameRu, e.nameUz, lang) }));
  const heroes: TopicOption[] = cat.heroes.map((h) => ({ scope: `hero:${h.slug}`, label: inLang(h.nameRu ?? null, h.nameUz, lang) }));
  const films: TopicOption[] = cat.films
    .filter((f) => f.status === "PUBLISHED")
    .map((f) => ({ scope: `film:${f.id}`, label: inLang(f.titleRu, f.titleUz, lang) }));
  switch (kind) {
    case "QUIZ_ERA":
      return [{ label: null as string | null, options: eras }];
    case "QUIZ_HERO":
    case "HERO_TALK":
      return [{ label: null, options: heroes }];
    case "FILM":
      return [{ label: null, options: films }];
    case "CARDS":
      return [{ label: t.groupEras, options: eras }, { label: t.groupHeroes, options: heroes }];
    case "QUESTIONS":
      // Savollar ro'yxati mavzu tanlanmaydi: u «Eng qiyin savollar» kartasidan yaratiladi (B57)
      return [{ label: null, options: [] as TopicOption[] }];
    case "GAME":
      // O'yin-topshiriq (B90): mavzu ro'yxatdan emas, GamePicker'da (o'yin + davr) tanlanadi
      return [{ label: null, options: [] as TopicOption[] }];
  }
}

/**
 * O'yin-topshiriq sarlavhasi — serverdagi ClassroomService.gameLabel bilan bir xil:
 * «O'yin · Juftlash · Temuriylar davri» / «Игра · Пары · Эпоха Тимуридов».
 */
function gameTitle(
  kind: GameKind,
  eraCode: string,
  eras: Era[],
  lang: Lang,
  t: { gameTitle: (game: string, era: string) => string; allErasLower: string },
): string {
  const [game, era] = gameParts(kind, eraCode, eras, lang, t);
  return t.gameTitle(game, era);
}

/** O'yin nomi va davr nomi (davr topilmasa — kodi; «all» — «barcha davrlar»). */
function gameParts(
  kind: GameKind,
  eraCode: string,
  eras: Era[],
  lang: Lang,
  t: { allErasLower: string },
): [string, string] {
  const era = eras.find((e) => e.code === eraCode);
  const eraName = eraCode === "all" ? t.allErasLower : era ? inLang(era.nameRu, era.nameUz, lang) : eraCode;
  // pick — joriy yozuv (lotin/kirill) bilan, LessonKitCard dagi useT(GAME_TXT) kabi
  return [pick(GAME_TXT, lang)[kind]?.title ?? kind, eraName];
}

/** Natija chegarasi bor turlar: sinovlar va film (film testi). */
const hasScore = (k: AssignmentKind) => k === "QUIZ_ERA" || k === "QUIZ_HERO" || k === "FILM";

/**
 * Sinf sahifasidagi «Topshiriqlar» yorlig'i (B27): ro'yxat, 3 qadamli
 * mastyor, ustun × o'quvchi jadvali, eslatma matni, muddatni uzaytirish, CSV.
 * Bajarilgani saytdagi natijalardan o'zi hisoblanadi — o'qituvchi "tekshirmaydi".
 */
export default function Assignments({
  classroomId, pupils, initialOpenId = null, prefill = null,
}: {
  classroomId: number | string;
  pupils: ClassPupil[];
  /** B64: «Topshiriq qilib bering» — mastyor shu mavzu va muddat bilan (kun) ochiladi. */
  prefill?: { scope: string; days: number } | null;
  /** B57: sahifa ochilishi bilan shu topshiriq tafsiloti ko'rsatiladi (savollardan yaratilgandan keyin). */
  initialOpenId?: number | null;
}) {
  const t = useT(TXT);
  const kindLabel = useT(ASSIGNMENT_KIND_LABEL);
  const goalTxt = useT(GAME_GOAL_TXT);
  const honestTxt = useT(HONEST_TXT);
  const { lang } = useLang();

  const [list, setList] = useState<AssignmentView[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [wizard, setWizard] = useState(prefill !== null);
  const [openId, setOpenId] = useState<number | null>(initialOpenId);

  const load = useCallback(() => {
    fetchAssignments(classroomId)
      .then((r) => {
        setList(r);
        setError(null);
      })
      .catch((e: Error) => setError(e.message));
  }, [classroomId]);

  useEffect(() => {
    load();
  }, [load]);

  const afterCreate = () => {
    setWizard(false);
    setNotice(t.created);
    load();
  };

  if (openId !== null) {
    return (
      <Detail
        id={openId}
        pupils={pupils}
        onBack={() => {
          setOpenId(null);
          load();
        }}
        onNotice={(m) => {
          setNotice(m);
          setOpenId(null);
          load();
        }}
      />
    );
  }

  return (
    <div className="space-y-6">
      {notice && <Notice tone="ok">{notice}</Notice>}
      {error && <Notice>{error}</Notice>}

      {wizard ? (
        <Wizard classroomId={classroomId} pupils={pupils} prefill={prefill} onCancel={() => setWizard(false)} onCreated={afterCreate} />
      ) : (
        <AdminCard
          title={t.title}
          action={<AdminButton variant="zar" className={TOUCH} onClick={() => { setNotice(null); setWizard(true); }}>{t.newOne}</AdminButton>}
        >
          {list === null && !error ? (
            <Spinner label={t.loading} />
          ) : list && list.length === 0 ? (
            <Empty>{t.empty}</Empty>
          ) : (
            <ul className="grid gap-3 md:grid-cols-2">
              {(list ?? []).map((a) => {
                const left = daysLeft(a.dueAt);
                const pct = a.total > 0 ? Math.round((a.doneWithThreshold / a.total) * 100) : 0;
                const low = a.done - a.doneWithThreshold;
                const game = a.kind === "GAME";
                return (
                  <li key={a.id} className="rounded-sm border border-steel-2/70 bg-steel/30 p-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <Pill tone="info">{kindLabel[a.kind] ?? a.kind}</Pill>
                      {a.revealAfterDue && <Pill tone="info">{honestTxt.honestPill}</Pill>}
                      {a.perPupilVariant && <Pill tone="info">{honestTxt.variantPill}</Pill>}
                      {a.closedAt && <Pill>{t.closedPill}</Pill>}
                      <Pill>{a.targets === null ? t.toClass : t.toSome(a.targets)}</Pill>
                    </div>
                    <p className="mt-2 font-semibold text-marble">{assignmentTitle(a, lang)}</p>
                    <p className="mt-0.5 text-[11px] text-dust">
                      {t.due(ddmmyyyy(a.dueAt))} · <span className={left < 0 && !a.closedAt ? "text-[#e8a99f]" : ""}>{t.daysLeft(left)}</span>
                      {a.minScore !== null && ` · ≥ ${a.minScore}%`}
                      {game && a.goalPoints != null && ` · 🎯 ${goalTxt.goalShort(a.goalPoints)}`}
                      {a.attempts !== null && ` · ${t.attemptsN(a.attempts)}`}
                    </p>
                    <div className="mt-3">
                      <div
                        role="progressbar"
                        aria-label={t.progress(a.doneWithThreshold, a.total)}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={pct}
                        className="h-2 w-full rounded-sm bg-steel/70"
                      >
                        <div className="h-2 rounded-sm bg-feruza/70" style={{ width: `${pct}%` }} />
                      </div>
                      <p className="mt-1 text-xs text-parchment">{t.progress(a.doneWithThreshold, a.total)}</p>
                      {low > 0 && <p className="text-[11px] text-dust">{game ? t.gameStarted(low) : t.partial(low)}</p>}
                    </div>
                    <div className="mt-3">
                      <AdminButton size="sm" className={TOUCH} onClick={() => { setNotice(null); setOpenId(a.id); }}>{t.open}</AdminButton>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </AdminCard>
      )}
    </div>
  );
}

// ============================ Mastyor ============================

function Wizard({
  classroomId, pupils, prefill = null, onCancel, onCreated,
}: {
  classroomId: number | string;
  pupils: ClassPupil[];
  prefill?: { scope: string; days: number } | null;
  onCancel: () => void;
  onCreated: () => void;
}) {
  const t = useT(TXT);
  const kindLabel = useT(ASSIGNMENT_KIND_LABEL);
  const { lang } = useLang();

  const [step, setStep] = useState(0);
  const prefillGame = parseGameScope(prefill?.scope);
  const [kind, setKind] = useState<AssignmentKind>(() =>
    prefillGame ? "GAME"
      : prefill?.scope.startsWith("hero:") ? "QUIZ_HERO" : prefill?.scope.startsWith("film:") ? "FILM" : "QUIZ_ERA",
  );
  const [scope, setScope] = useState(prefillGame ? "" : prefill?.scope ?? "");
  // O'yin-topshiriq (B90): o'yin, davr va maqsad (jami ball)
  const [gameKind, setGameKind] = useState<GameKind | null>(prefillGame?.kind ?? null);
  const [gameEra, setGameEra] = useState<string>(prefillGame?.era ?? "");
  const [goal, setGoal] = useState<string>(prefillGame ? String(defaultGoal(prefillGame.kind)) : "");
  /** Davr → shu davrda o'ynash mumkin bo'lgan o'yinlar; «error» — so'rov o'tmadi (bloklamaydi). */
  const [kitGames, setKitGames] = useState<Record<string, string[] | "error">>({});
  const asked = useRef(new Set<string>());
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [catalogError, setCatalogError] = useState(false);
  const [whole, setWhole] = useState(true);
  const [picked, setPicked] = useState<Set<number>>(new Set());
  const [day, setDay] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + (prefill?.days ?? DEFAULT_DAYS));
    return dateInputValue(d);
  });
  const [minScore, setMinScore] = useState<string>(
    prefill?.scope.startsWith("film:") || prefillGame ? "" : String(DEFAULT_MIN_SCORE),
  );
  const [attempts, setAttempts] = useState("");
  // Halol nazorat (B91): javoblar muddatdan keyin va har kimga o'z varianti (faqat sinovlarda)
  const [reveal, setReveal] = useState(false);
  const [variant, setVariant] = useState(false);
  /** Mavzu → puldagi savollar soni; «error» — so'rov o'tmadi (bloklamaydi, server baribir tekshiradi). */
  const [pools, setPools] = useState<Record<string, number | "error">>({});
  const askedPool = useRef(new Set<string>());
  /** null — o'qituvchi sarlavhaga tegmagan: mavzu nomi ko'rinadi va serverga yuborilmaydi (ruscha ham avtomatik). */
  const [titleEdited, setTitleEdited] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    Promise.all([api<Era[]>("/api/eras"), api<Hero[]>("/api/heroes"), api<Film[]>("/api/films")])
      .then(([eras, heroes, films]) => {
        if (live) setCatalog({ eras, heroes, films });
      })
      .catch(() => {
        if (live) setCatalogError(true);
      });
    return () => {
      live = false;
    };
  }, []);

  // Aniq davr tanlanganda — shu davrda qaysi o'yinlar bor (kesh: qayta tanlash serverga bormaydi)
  useEffect(() => {
    if (kind !== "GAME" || gameEra === "" || gameEra === "all" || asked.current.has(gameEra)) return;
    asked.current.add(gameEra);
    const era = gameEra;
    fetchKitGames(era)
      .then((games) => setKitGames((prev) => ({ ...prev, [era]: Array.isArray(games) ? games : "error" })))
      .catch(() => setKitGames((prev) => ({ ...prev, [era]: "error" })));
  }, [kind, gameEra]);

  // «O'z varianti» yoqilganda — mavzu pulining hajmi (kesh: qayta tanlash serverga bormaydi)
  useEffect(() => {
    if (!variant || !canBeHonest(kind) || scope === "" || askedPool.current.has(scope)) return;
    askedPool.current.add(scope);
    const asking = scope;
    fetchVariantPool(asking)
      .then((r) => setPools((prev) => ({ ...prev, [asking]: typeof r?.pool === "number" ? r.pool : "error" })))
      .catch(() => setPools((prev) => ({ ...prev, [asking]: "error" })));
  }, [variant, kind, scope]);

  const honestAllowed = canBeHonest(kind);
  const poolRaw = honestAllowed && scope !== "" ? pools[scope] : undefined;
  /** null — noma'lum (yuklanmoqda / xato); mavzu almashganda o'zi «tozalanadi». */
  const pool = typeof poolRaw === "number" ? poolRaw : null;
  const poolSmall = honestAllowed && variant && poolState(pool) === "small";
  const sealed = honestAllowed && reveal;

  const isGame = kind === "GAME";
  const eraGames = gameEra !== "" && gameEra !== "all" ? kitGames[gameEra] : undefined;
  /** false — davrda o'yin uchun ma'lumot kam; undefined — noma'lum (yuklanmoqda / xato / «all»). */
  const available: boolean | undefined =
    gameKind && Array.isArray(eraGames) ? eraGames.includes(gameKind) : undefined;
  const effectiveScope = isGame ? (gameKind && gameEra ? gameScope(gameKind, gameEra) : "") : scope;

  const groups = useMemo(
    () => (catalog ? topicGroups(kind, catalog, lang, t) : []),
    [catalog, kind, lang, t],
  );
  const topicLabel = useMemo(
    () =>
      isGame
        ? gameKind && gameEra ? gameTitle(gameKind, gameEra, catalog?.eras ?? [], lang, t) : ""
        : groups.flatMap((g) => g.options).find((o) => o.scope === scope)?.label ?? "",
    [isGame, gameKind, gameEra, catalog, lang, t, groups, scope],
  );
  const title = titleEdited ?? topicLabel;
  const today = dateInputValue(new Date());
  const dayOk = day >= today && endOfDayIso(day) !== null;

  const chooseKind = (k: AssignmentKind) => {
    setKind(k);
    setScope("");
    setMinScore(k === "QUIZ_ERA" || k === "QUIZ_HERO" ? String(DEFAULT_MIN_SCORE) : "");
    setTitleEdited(null);
    if (k === "GAME") {
      setGameKind(null);
      setGameEra("");
      setGoal("");
      setMinScore("");
    }
  };

  const chooseGame = (g: GameKind) => {
    const info = gameInfo(g);
    setGameKind(g);
    setGoal(String(defaultGoal(g)));
    setTitleEdited(null);
    // qaysi-davr — faqat «barcha davrlar»; «all» ni qo'llamaydigan o'yinga o'tilsa davr qayta tanlanadi
    if (info.allOnly) setGameEra("all");
    else if (gameEra === "all" && !info.allowAll) setGameEra("");
  };

  const togglePupil = (id: number) =>
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const canNext =
    step === 0
      ? isGame ? gameKind !== null && gameEra !== "" && available !== false : scope !== ""
      : step === 1 ? whole || picked.size > 0 : dayOk && !poolSmall;

  const submit = async () => {
    const dueAt = endOfDayIso(day);
    if (!dueAt || !dayOk) {
      setProblem(t.pastDate);
      return;
    }
    const min = hasScore(kind) && minScore.trim() !== "" ? Number(minScore) : null;
    // Nazoratda bitta urinish — server o'zi 1 qo'yadi
    const tries = hasScore(kind) && !sealed && attempts.trim() !== "" ? Number(attempts) : null;
    // Server xabarlari o'zbekcha — chegaralarni mijozda ikki tilda tekshiramiz
    if (min !== null && (!Number.isInteger(min) || min < 1 || min > 100)) {
      setProblem(t.badScore);
      return;
    }
    if (tries !== null && (!Number.isInteger(tries) || tries < 1 || tries > 20)) {
      setProblem(t.badTries);
      return;
    }
    const goalPoints = isGame ? Number(goal) : null;
    if (goalPoints !== null && (goal.trim() === "" || !Number.isInteger(goalPoints) || goalPoints < 1 || goalPoints > MAX_GOAL_POINTS)) {
      setProblem(t.badGoal);
      return;
    }
    setBusy(true);
    setProblem(null);
    try {
      await createAssignment(classroomId, {
        kind,
        scope: effectiveScope,
        titleUz: titleEdited !== null && titleEdited.trim() !== "" ? titleEdited.trim() : undefined,
        dueAt,
        minScore: isGame ? null : min,
        attempts: isGame ? null : tries,
        profileIds: whole ? undefined : [...picked],
        ...(isGame ? { goalPoints } : {}),
        ...(honestAllowed ? { revealAfterDue: reveal, perPupilVariant: variant } : {}),
      });
      onCreated();
    } catch (e) {
      // 400 — serverning o'zbekcha matni o'rniga tilga mos umumiy xabar
      setProblem(
        e instanceof TeacherApiError && e.status === 400
          ? t.rejected
          : t.saveFailed + (e instanceof Error ? e.message : ""),
      );
      setBusy(false);
    }
  };

  return (
    <AdminCard
      title={`${t.newOne} · ${t.stepOf(step + 1)}`}
      action={<AdminButton variant="ghost" className={TOUCH} onClick={onCancel}>{t.cancel}</AdminButton>}
    >
      <ol className="mb-5 flex flex-wrap gap-2" aria-label={t.stepOf(step + 1)}>
        {t.steps.map((label, i) => (
          <li key={label} aria-current={i === step ? "step" : undefined}>
            <Pill tone={i === step ? "ok" : "dust"}>{i + 1}. {label}</Pill>
          </li>
        ))}
      </ol>

      {step === 0 && (
        <div className="space-y-5">
          <fieldset>
            <legend className="mb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-dust">{t.kindHint}</legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
              {KINDS.map((k) => (
                <button
                  key={k}
                  type="button"
                  aria-pressed={kind === k}
                  onClick={() => chooseKind(k)}
                  className={`${TOUCH} rounded-sm border px-3 py-2 text-left text-sm font-semibold transition ${
                    kind === k ? "border-zar-bright/70 bg-zar/20 text-zar-bright" : "border-steel-2 bg-steel/40 text-parchment hover:border-zar/50"
                  }`}
                >
                  {kindLabel[k]}
                </button>
              ))}
            </div>
          </fieldset>
          {isGame ? (
            <GamePicker
              catalog={catalog}
              catalogError={catalogError}
              gameKind={gameKind}
              gameEra={gameEra}
              available={available}
              onGame={chooseGame}
              onEra={(e) => {
                setGameEra(e);
                setTitleEdited(null);
              }}
            />
          ) : (
          <div>
            <label htmlFor="asg-topic" className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.16em] text-dust">{t.topic}</label>
            {catalogError ? (
              <Notice>{t.topicFailed}</Notice>
            ) : !catalog ? (
              <Spinner label={t.topicLoading} />
            ) : (
              <select id="asg-topic" value={scope} onChange={(e) => { setScope(e.target.value); setTitleEdited(null); }} className={FIELD}>
                <option value="">{t.topicPlaceholder}</option>
                {groups.map((g, gi) =>
                  g.label ? (
                    <optgroup key={gi} label={g.label}>
                      {g.options.map((o) => <option key={o.scope} value={o.scope}>{o.label}</option>)}
                    </optgroup>
                  ) : (
                    g.options.map((o) => <option key={o.scope} value={o.scope}>{o.label}</option>)
                  ),
                )}
              </select>
            )}
          </div>
          )}
        </div>
      )}

      {step === 1 && (
        <div className="space-y-4">
          <div role="group" aria-label={t.whoHint} className="inline-flex overflow-hidden rounded-sm border border-zar/30">
            {([[true, t.whole], [false, t.chosen]] as [boolean, string][]).map(([v, label]) => (
              <button
                key={label}
                type="button"
                aria-pressed={whole === v}
                onClick={() => setWhole(v)}
                className={`${TOUCH} px-4 font-display text-[11px] font-semibold uppercase tracking-[0.12em] transition ${
                  whole === v ? "bg-zar/20 text-zar-bright" : "text-dust hover:text-marble"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          {!whole && (
            pupils.length === 0 ? (
              <Empty>{t.noPupils}</Empty>
            ) : (
              <fieldset>
                <legend className="mb-2 text-xs text-dust">{t.pickPupils} · {t.selectedN(picked.size)}</legend>
                <ul className="grid gap-1 sm:grid-cols-2">
                  {pupils.map((p) => (
                    <li key={p.profileId}>
                      <label className={`${TOUCH} flex cursor-pointer items-center gap-3 rounded-sm border border-steel-2/70 bg-steel/30 px-3 text-sm text-parchment hover:border-zar/40`}>
                        <input
                          type="checkbox"
                          checked={picked.has(p.profileId)}
                          onChange={() => togglePupil(p.profileId)}
                          className="h-5 w-5 accent-[#c8a247]"
                        />
                        <span className="min-w-0 truncate">{pupilName(p)}</span>
                      </label>
                    </li>
                  ))}
                </ul>
              </fieldset>
            )
          )}
        </div>
      )}

      {step === 2 && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="asg-day" className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.16em] text-dust">{t.dueDate}</label>
            <input id="asg-day" type="date" value={day} min={today} onChange={(e) => setDay(e.target.value)} className={FIELD} />
            {!dayOk && <p role="alert" className="mt-1 text-[11px] text-[#e8a99f]">{t.pastDate}</p>}
          </div>
          {hasScore(kind) && (
            <div>
              <label htmlFor="asg-min" className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.16em] text-dust">{t.minScore}</label>
              <input
                id="asg-min"
                type="number"
                inputMode="numeric"
                min={1}
                max={100}
                value={minScore}
                onChange={(e) => setMinScore(e.target.value)}
                className={FIELD}
              />
              <p className="mt-1 text-[11px] text-dust">{t.minScoreHint}</p>
            </div>
          )}
          {isGame && gameKind && (
            <div className="sm:col-span-2">
              <label htmlFor="asg-goal" className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.16em] text-dust">{t.goal}</label>
              <input
                id="asg-goal"
                type="number"
                inputMode="numeric"
                min={1}
                max={MAX_GOAL_POINTS}
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
                aria-describedby="asg-goal-hint"
                className={`${FIELD} sm:max-w-[12rem]`}
              />
              <div role="group" aria-label={t.goalPresetsLabel} className="mt-2 flex flex-wrap gap-2">
                {goalPresets(gameKind).map((p) => (
                  <button
                    key={p.points}
                    type="button"
                    aria-pressed={goal === String(p.points)}
                    onClick={() => setGoal(String(p.points))}
                    className={`${TOUCH} rounded-sm border px-3 text-sm font-semibold transition ${
                      goal === String(p.points)
                        ? "border-zar-bright/70 bg-zar/20 text-zar-bright"
                        : "border-steel-2 bg-steel/40 text-parchment hover:border-zar/50"
                    }`}
                  >
                    {t.goalPreset(p.rounds, p.points)}
                  </button>
                ))}
              </div>
              <p id="asg-goal-hint" className="mt-2 text-[11px] text-dust">
                {gameKind === "qachon" ? t.goalHintQachon : t.goalHint}
              </p>
            </div>
          )}
          {honestAllowed && (
            <fieldset className="sm:col-span-2 rounded-sm border border-zar/25 bg-steel/30 p-3">
              <legend className="px-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-zar-bright">🔒 {t.honestTitle}</legend>
              <div className="flex flex-col gap-3">
                {([
                  ["asg-reveal", t.revealLabel, reveal, setReveal, t.revealNow, t.revealAfter],
                  ["asg-variant", t.variantLabel, variant, setVariant, t.no, t.yes],
                ] as [string, string, boolean, (v: boolean) => void, string, string][]).map(([key, label, value, set, off, on]) => (
                  <div key={key} className="flex flex-col gap-1.5">
                    <span id={`${key}-label`} className="text-xs text-parchment">{label}</span>
                    <div role="group" aria-labelledby={`${key}-label`} className="inline-flex w-fit overflow-hidden rounded-sm border border-zar/30">
                      {([[false, off], [true, on]] as [boolean, string][]).map(([v, text]) => (
                        <button
                          key={text}
                          type="button"
                          aria-pressed={value === v}
                          onClick={() => set(v)}
                          className={`${TOUCH} px-4 font-display text-[11px] font-semibold uppercase tracking-[0.12em] transition ${
                            value === v ? "bg-zar/20 text-zar-bright" : "text-dust hover:text-marble"
                          }`}
                        >
                          {text}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
                {variant && scope !== "" && (
                  poolSmall && pool !== null ? (
                    <Notice>{t.poolSmall(pool)}</Notice>
                  ) : pool !== null ? (
                    <p role="status" className="text-[11px] text-dust">{t.poolOk(Math.min(VARIANT_SIZE, pool), pool)}</p>
                  ) : poolRaw === undefined ? (
                    <p role="status" className="text-[11px] text-dust">{t.poolLoading}</p>
                  ) : null
                )}
              </div>
            </fieldset>
          )}
          {sealed && (
            <p className="text-[11px] text-dust sm:col-span-2" data-testid="one-attempt">{t.oneAttempt}</p>
          )}
          {hasScore(kind) && !sealed && (
            <div>
              <label htmlFor="asg-tries" className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.16em] text-dust">{t.attempts}</label>
              <input
                id="asg-tries"
                type="number"
                inputMode="numeric"
                min={1}
                max={20}
                value={attempts}
                onChange={(e) => setAttempts(e.target.value)}
                className={FIELD}
              />
            </div>
          )}
          <div className="sm:col-span-2">
            <label htmlFor="asg-title" className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.16em] text-dust">{t.titleLabel}</label>
            <input
              id="asg-title"
              type="text"
              maxLength={120}
              value={title}
              onChange={(e) => setTitleEdited(e.target.value)}
              className={FIELD}
            />
            <p className="mt-1 text-[11px] text-dust">{t.bonusNote}</p>
          </div>
        </div>
      )}

      {problem && <div className="mt-4"><Notice>{problem}</Notice></div>}

      <div className="mt-6 flex flex-wrap gap-2">
        {step > 0 && <AdminButton className={TOUCH} onClick={() => setStep(step - 1)} disabled={busy}>{t.back}</AdminButton>}
        {step < 2 ? (
          <AdminButton variant="zar" className={TOUCH} onClick={() => setStep(step + 1)} disabled={!canNext}>{t.next}</AdminButton>
        ) : (
          <AdminButton variant="zar" className={TOUCH} onClick={submit} disabled={!canNext || busy}>{t.give}</AdminButton>
        )}
      </div>
    </AdminCard>
  );
}

// ============================ O'yin tanlash (B90) ============================

/**
 * O'yin-topshiriq: o'yin (zal /oyinlar dagi kabi emoji bilan) va davr. «Qaysi davr?» —
 * faqat barcha davrlar (davr tanlanmaydi); «Tezkor takror» — «Barcha davrlar» ham mumkin.
 * Tanlangan davrda o'yin uchun ma'lumot kam bo'lsa — ogohlantirish (mastyor «Keyingi» ni bloklaydi).
 */
function GamePicker({
  catalog, catalogError, gameKind, gameEra, available, onGame, onEra,
}: {
  catalog: Catalog | null;
  catalogError: boolean;
  gameKind: GameKind | null;
  gameEra: string;
  available: boolean | undefined;
  onGame: (g: GameKind) => void;
  onEra: (era: string) => void;
}) {
  const t = useT(TXT);
  const games = useT(GAME_TXT);
  const { lang } = useLang();
  const info = gameKind ? gameInfo(gameKind) : null;
  return (
    <div className="space-y-4">
      <fieldset>
        <legend className="mb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-dust">{t.gamePick}</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {GAMES.map((g) => (
            <button
              key={g.kind}
              type="button"
              aria-pressed={gameKind === g.kind}
              onClick={() => onGame(g.kind)}
              className={`${TOUCH} flex items-center gap-2 rounded-sm border px-3 py-2 text-left text-sm font-semibold transition ${
                gameKind === g.kind
                  ? "border-zar-bright/70 bg-zar/20 text-zar-bright"
                  : "border-steel-2 bg-steel/40 text-parchment hover:border-zar/50"
              }`}
            >
              <span aria-hidden="true">{g.emoji}</span>
              <span className="min-w-0">{games[g.kind].title}</span>
            </button>
          ))}
        </div>
      </fieldset>
      {info && (
        info.allOnly ? (
          <p className="text-sm text-parchment">{t.allOnlyNote}</p>
        ) : (
          <div>
            <label htmlFor="asg-game-era" className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.16em] text-dust">{t.gameEra}</label>
            {catalogError ? (
              <Notice>{t.topicFailed}</Notice>
            ) : !catalog ? (
              <Spinner label={t.topicLoading} />
            ) : (
              <select id="asg-game-era" value={gameEra} onChange={(e) => onEra(e.target.value)} className={FIELD}>
                <option value="">{t.eraPlaceholder}</option>
                {info.allowAll && <option value="all">{t.allEras}</option>}
                {catalog.eras.map((e) => (
                  <option key={e.code} value={e.code}>{inLang(e.nameRu, e.nameUz, lang)}</option>
                ))}
              </select>
            )}
          </div>
        )
      )}
      {available === false && <Notice>{t.notAvailable}</Notice>}
    </div>
  );
}

// ============================ Tafsilot: jadval ============================

/** Jadval tartibi: avval bajarmaganlar, so'ng past natija, so'ng bajarganlar; ichida ism bo'yicha. */
const ORDER: Record<GridRow["status"], number> = { NOT_STARTED: 0, DONE: 1, DONE_THRESHOLD: 2 };

function Detail({
  id, pupils, onBack, onNotice,
}: {
  id: number;
  /** Sinf ro'yxati — mehmon natijasini bolaga bog'lash uchun (B77). */
  pupils: ClassPupil[];
  onBack: () => void;
  onNotice: (message: string) => void;
}) {
  const t = useT(TXT);
  const kindLabel = useT(ASSIGNMENT_KIND_LABEL);
  const { lang } = useLang();
  const [grid, setGrid] = useState<AssignmentGrid | null>(null);
  /** Ustun × o'quvchi × savol jadvali (B57); eski serverda yoki javob bo'lmasa — null va karta chizilmaydi. */
  const [qGrid, setQGrid] = useState<QuestionGrid | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [newDay, setNewDay] = useState("");
  const [busy, setBusy] = useState(false);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const goalTxt = useT(GAME_GOAL_TXT);
  /** O'yin-topshiriq qatoridagi davr nomi uchun (faqat GAME da yuklanadi). */
  const [eras, setEras] = useState<Era[]>([]);

  const load = useCallback(() => {
    fetchAssignmentGrid(id)
      .then((g) => {
        setGrid(g);
        setError(null);
      })
      .catch((e: Error) => setError(e.message));
    fetchQuestionGrid(id)
      .then(setQGrid)
      .catch(() => setQGrid(null));
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const rows = useMemo(
    () => [...(grid?.rows ?? [])].sort((a, b) => ORDER[a.status] - ORDER[b.status] || gridName(a).localeCompare(gridName(b))),
    [grid],
  );
  const text = grid ? reminderText(grid, lang) : "";
  // Jurnal jadvali (B79): eng yaxshi foiz bo'yicha; boshlamagan — bahosiz. Bahoni GradeTable o'zi hisoblaydi
  const journalRows = useMemo(() => {
    const rs = grid?.rows ?? [];
    const scores = new Map<number, PupilScore>(rs.map((r) => [r.profileId, r.bestScorePct === null ? null : { pct: r.bestScorePct }]));
    return buildRows(rs, scores, DEFAULT_THRESHOLDS);
  }, [grid]);

  const run = async (action: () => Promise<unknown>, done: string, leave = false) => {
    setBusy(true);
    setInfo(null);
    try {
      await action();
      if (leave) {
        onNotice(done);
        return;
      }
      setInfo(done);
      load();
    } catch (e) {
      setError(t.actionFailed + (e instanceof Error ? e.message : ""));
    } finally {
      setBusy(false);
    }
  };

  const extendBy = (days: number) => grid && run(() => extendAssignment(id, extendedDue(grid.assignment.dueAt, days)), t.extended);

  const extendTo = () => {
    const iso = endOfDayIso(newDay);
    if (iso) run(() => extendAssignment(id, iso), t.extended);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setInfo(t.copied);
    } catch {
      // Clipboard API yo'q (http, eski brauzer) — matnni tanlab beramiz, o'zi nusxalaydi
      textRef.current?.focus();
      textRef.current?.select();
      setInfo(t.copySelect);
    }
  };

  const exportCsv = () => {
    if (!grid) return;
    const blob = new Blob([assignmentCsv(grid, lang)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `topshiriq-${id}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const closeIt = () => {
    if (!window.confirm(t.confirmClose)) return;
    run(() => closeAssignment(id), t.closedDone, true);
  };

  const a = grid?.assignment;
  const today = dateInputValue(new Date());
  const game = a?.kind === "GAME" ? parseGameScope(a.scope) : null;
  const gameEraCode = game?.era ?? null;

  useEffect(() => {
    if (!gameEraCode || gameEraCode === "all") return;
    let live = true;
    api<Era[]>("/api/eras")
      .then((r) => {
        if (live && Array.isArray(r)) setEras(r);
      })
      .catch(() => {
        // Davr nomi bo'lmasa — kodi ko'rinadi
      });
    return () => {
      live = false;
    };
  }, [gameEraCode]);
  const goalPoints = a?.goalPoints ?? 0;

  return (
    <div className="space-y-6">
      <AdminButton variant="ghost" className={TOUCH} onClick={onBack}>{t.backToList}</AdminButton>
      {error && <Notice>{error}</Notice>}
      {info && <Notice tone="ok">{info}</Notice>}
      {!grid && !error && <Spinner label={t.loading} />}

      {grid && a && (
        <>
          <AdminCard
            title={assignmentTitle(a, lang)}
            action={
              <div className="flex flex-wrap items-center gap-2">
                <Pill tone="info">{kindLabel[a.kind] ?? a.kind}</Pill>
                {a.closedAt && <Pill>{t.closedPill}</Pill>}
                <span className="text-[11px] text-dust">
                  {t.due(ddmmyyyy(a.dueAt))} · {t.daysLeft(daysLeft(a.dueAt))}
                </span>
              </div>
            }
          >
            <p className="mb-3 text-xs text-parchment">{t.progress(a.doneWithThreshold, a.total)}</p>
            {isHonest(a) && (
              <p className="mb-3 text-xs text-parchment" data-testid="honest-line">
                🔒 {t.honestLine(!!a.revealAfterDue, !!a.perPupilVariant, Math.min(VARIANT_SIZE, a.variantPool ?? VARIANT_SIZE), a.variantPool ?? null)}
              </p>
            )}
            {game && (
              <p className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-parchment">
                <span>🎯 {t.gameLine(goalPoints, gameParts(game.kind, game.era, eras, lang, t).join(" · "))}</span>
                <Link
                  href={gameHref(game.kind, game.era, { projector: true })}
                  className={`${TOUCH} inline-flex items-center font-semibold text-zar-bright underline-offset-4 hover:underline`}
                >
                  {t.previewGame}
                </Link>
              </p>
            )}
            {rows.length === 0 ? (
              <Empty>{t.noPupils}</Empty>
            ) : (
              <Table head={game ? t.gridHeadGame : t.gridHead}>
                {rows.map((r) => (
                  <Row key={r.profileId}>
                    <Cell className="font-semibold text-marble">{gridName(r)}</Cell>
                    <Cell>
                      {game ? (
                        r.status === "DONE_THRESHOLD" ? (
                          <Pill tone="ok">✓ {goalTxt.points(r.points ?? 0, goalPoints)}</Pill>
                        ) : r.status === "DONE" ? (
                          <Pill>{goalTxt.points(r.points ?? 0, goalPoints)}</Pill>
                        ) : (
                          <Pill tone="warn">{t.notStarted}</Pill>
                        )
                      ) : r.status === "DONE_THRESHOLD" ? (
                        <Pill tone="ok">{t.doneOk(r.bestScorePct)}</Pill>
                      ) : r.status === "DONE" ? (
                        <Pill>{t.doneLow(r.bestScorePct)}</Pill>
                      ) : (
                        <Pill tone="warn">{t.notStarted}</Pill>
                      )}
                      {r.late && <span className="ml-2"><Pill tone="warn">{t.late}</Pill></span>}
                    </Cell>
                    <Cell className="text-dust">{r.attempts > 0 ? (game ? t.roundsN(r.attempts) : t.attemptsN(r.attempts)) : "—"}</Cell>
                    <Cell className="text-[11px] text-dust">{ddmmyyyy(r.completedAt) || "—"}</Cell>
                  </Row>
                ))}
              </Table>
            )}
          </AdminCard>

          {/* Kirishsiz havola (B77): kod, nusxalash va havola orqali yechgan mehmonlar */}
          <GuestResults assignment={a} pupils={pupils} onAttached={load} />

          {/* Suhbat va kartalar topshirig'ida foiz yo'q: jurnal jadvali bo'sh baholar bilan chiqmasin.
              O'yinda foiz — maqsadga yaqinlik, baho emas (B90) */}
          {rows.length > 0 && a.kind !== "HERO_TALK" && a.kind !== "CARDS" && a.kind !== "GAME" && (
            <GradeTable key={id} rows={journalRows} transferKey={`assignment:${id}`} title={assignmentTitle(a, lang)} />
          )}

          {qGrid && qGrid.questions.length > 0 && (
            <AdminCard title={t.questionsGrid}>
              <AnswerGrid grid={qGrid} lang={lang} />
            </AdminCard>
          )}

          <AdminCard title={`${t.notDoneTitle} · ${notDoneRows(grid).length}`}>
            {text === "" ? (
              <Empty>{t.everyoneDone}</Empty>
            ) : (
              <div className="space-y-3">
                <p className="text-[11px] text-dust">{t.notDoneHint}</p>
                <textarea
                  ref={textRef}
                  readOnly
                  rows={4}
                  value={text}
                  aria-label={t.notDoneHint}
                  className="w-full rounded-sm border border-zar/25 bg-steel/70 px-3 py-2 text-sm text-parchment outline-none focus:border-zar/70"
                />
                <AdminButton variant="zar" className={TOUCH} onClick={copy}>{t.copy}</AdminButton>
              </div>
            )}
          </AdminCard>

          <AdminCard>
            <div className="flex flex-wrap items-end gap-3">
              {!a.closedAt && (
                <>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-dust">{t.extendTitle}</span>
                    <AdminButton className={TOUCH} disabled={busy} onClick={() => extendBy(3)}>{t.plus3}</AdminButton>
                    <AdminButton className={TOUCH} disabled={busy} onClick={() => extendBy(7)}>{t.plus7}</AdminButton>
                    <input
                      type="date"
                      value={newDay}
                      min={today}
                      onChange={(e) => setNewDay(e.target.value)}
                      aria-label={t.extendTitle}
                      className={`${FIELD} w-auto`}
                    />
                    <AdminButton className={TOUCH} disabled={busy || newDay < today || !endOfDayIso(newDay)} onClick={extendTo}>{t.saveDate}</AdminButton>
                  </div>
                </>
              )}
              <AdminButton className={TOUCH} onClick={exportCsv}>{t.csv}</AdminButton>
              {!a.closedAt && <AdminButton variant="qon" className={TOUCH} disabled={busy} onClick={closeIt}>{t.closeIt}</AdminButton>}
            </div>
          </AdminCard>
        </>
      )}
    </div>
  );
}

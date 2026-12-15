"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api, type AnswerReview, type Era, type Film, type Hero, type QuizQuestion, type TeacherClass } from "@/lib/api";
import { eraName } from "@/lib/content.ru";
import { heroName } from "@/lib/heroes.ru";
import { eraEmoji } from "@/lib/eras";
import { useLang, useT, pick } from "@/lib/lang";
import { matchesQuery } from "@/lib/search";
import { markStep } from "@/lib/teacherOnboarding";
import { teacherApi } from "@/lib/teacher";
import {
  answer, boardSize, clearSaved, clearSavedSiege, createGame, createSiege, DYNASTIES, loadSaved, loadSavedSiege,
  MAX_TEAMS, MIN_TEAMS, POINTS_CORRECT, QALA_TAROZI_DAMAGE, QALA_XAZINA_DAMAGE, restart, restartSiege,
  saveGame, saveSiege, siegeAnswer, siegeUsedCount, standings, usedCount, VAZIR_STEAL, winners, XAZINA_BONUS,
  type Game, type JangMode, type Siege,
} from "@/lib/sinfJangi";
import { AdminButton, AdminCard, Notice, Spinner } from "@/components/admin/ui";
import JangBoard from "@/components/teacher/JangBoard";
import JangScoreboard from "@/components/teacher/JangScoreboard";
import QalaBattlefield from "@/components/teacher/QalaBattlefield";
import QalaFinish from "@/components/teacher/QalaFinish";

const TXT = {
  uz: {
    overline: "O'qituvchi · o'yin",
    title: "Sinf jangi",
    lead: "Proyektorda bitta ekran, bolalarda telefon shart emas: jamoalar navbat bilan lavha tanlaydi, siz savolni o'qib, ✓ yoki ✗ bosasiz.",
    resumeTitle: "Tugallanmagan o'yin bor",
    resumeText: "Davom ettirishni xohlaysizmi?",
    resume: "Davom ettirish",
    discard: "Yangi o'yin",
    topic: "Mavzu",
    eras: "Davrlar",
    heroes: "Qahramonlar",
    films: "Filmlar",
    search: "Mavzuni qidirish",
    none: "Hech narsa topilmadi",
    teams: "Jamoalar soni",
    teamName: "Jamoa nomi",
    tumars: "Tumarlar",
    tumarsHint: "Ba'zi lavhalar ostida sirli ta'sirlar yashiringan: xazina, ayyor vazir, tulpor, tarozi.",
    start: "Jangni boshlash",
    loading: "Savollar yuklanmoqda…",
    loadError: "Savollarni yuklab bo'lmadi. Internetni tekshiring va qayta urining.",
    tooFew: (n: number) => `Bu mavzuda savol kam (${n} ta) — boshqa mavzu tanlang`,
    catalogError: "Mavzular ro'yxati yuklanmadi.",
    pickTopic: "Avval mavzuni tanlang",
    fullscreen: "To'liq ekran",
    exitFullscreen: "Ekrandan chiqish",
    tile: "Lavha",
    reveal: "Javobni ko'rsatish",
    right: `✓ To'g'ri (+${POINTS_CORRECT})`,
    wrong: "✗ Noto'g'ri",
    offline: "Internet yo'q — javobni o'zingiz tekshiring",
    close: "Yopish (Esc)",
    next: "Davom etish",
    xazina: `Xazina! +${XAZINA_BONUS}`,
    vazir: (victim: string, n: number) => `Ayyor vazir: ${victim}dan ${n} ball o'g'irlandi`,
    vazirNone: "Ayyor vazir: o'g'irlaydigan ball topilmadi",
    tulpor: "Tulpor! Jamoa birinchi o'ringa chiqdi",
    tarozi: "Tarozi: kim bilan almashasiz?",
    taroziDone: (a: string, b: string) => `Tarozi: ${a} ⇄ ${b} ballari almashdi`,
    winnerTitle: "G'olib",
    draw: "Durang",
    again: "Yana o'ynash",
    otherTopic: "Boshqa mavzu",
    points: "ball",
    progress: "Lavhalar",
    explanation: "Izoh",
    option: "Variant",
    // B88 «Qal'ani himoya qil»
    mode: "O'yin turi",
    modeTeams: "Jamoalar jangi",
    modeQala: "Qal'ani himoya qil",
    qalaLead: "Butun sinf — bitta jamoa: to'g'ri javob qo'shinni zaiflashtiradi, xato uni devorga yaqinlashtiradi.",
    qalaTumarsHint: "Tumarlar butun sinfga yordam beradi: qo'shimcha zarba, qo'shin chekinishi, qalqon, xatoni kechirish.",
    qalaClass: "Maqtov uchun sinf (ixtiyoriy)",
    noClass: "Sinfsiz",
    qalaStart: "Qal'ani himoya qilish",
    qalaRight: "✓ To'g'ri — zarba",
    qalaWrong: "✗ Noto'g'ri",
    qalaXazina: `Xazina! Yangi qurollar — qo'shinga qo'shimcha zarba (+${QALA_XAZINA_DAMAGE})`,
    qalaVazir: "Ayyor vazir qo'shinni chalg'itdi — qo'shin bir qadam ortga chekindi",
    qalaVazirNone: "Ayyor vazir qo'shinni chalg'itdi — qo'shin hali yo'lning boshida turibdi",
    qalaTulpor: "Tulpor chopar yordam olib keldi — keyingi xatoda qo'shin yurmaydi",
    qalaTaroziSaved: "Tarozi: adolat! Xato hisobga olinmadi",
    qalaTaroziHit: `Tarozi: adolat! Qo'shinga yana zarba +${QALA_TAROZI_DAMAGE}`,
  },
  ru: {
    overline: "Учитель · игра",
    title: "Битва класса",
    lead: "Один экран на проекторе, телефоны у детей не нужны: команды по очереди выбирают плитку, вы читаете вопрос и нажимаете ✓ или ✗.",
    resumeTitle: "Есть незавершённая игра",
    resumeText: "Продолжить игру?",
    resume: "Продолжить игру",
    discard: "Новая игра",
    topic: "Тема",
    eras: "Эпохи",
    heroes: "Герои",
    films: "Фильмы",
    search: "Найти тему",
    none: "Ничего не найдено",
    teams: "Число команд",
    teamName: "Название команды",
    tumars: "Тумары",
    tumarsHint: "Под некоторыми плитками спрятаны тайные эффекты: сокровище, хитрый визирь, тулпар, весы.",
    start: "Начать битву",
    loading: "Загрузка вопросов…",
    loadError: "Не удалось загрузить вопросы. Проверьте интернет и попробуйте ещё раз.",
    tooFew: (n: number) => `В этой теме мало вопросов (${n}) — выберите другую`,
    catalogError: "Список тем не загрузился.",
    pickTopic: "Сначала выберите тему",
    fullscreen: "Полный экран",
    exitFullscreen: "Выйти из полного экрана",
    tile: "Плитка",
    reveal: "Показать ответ",
    right: `✓ Верно (+${POINTS_CORRECT})`,
    wrong: "✗ Неверно",
    offline: "Нет сети — проверьте ответ сами",
    close: "Закрыть (Esc)",
    next: "Продолжить",
    xazina: `Сокровище! +${XAZINA_BONUS}`,
    vazir: (victim: string, n: number) => `Хитрый визирь: украдено ${n} очков у ${victim}`,
    vazirNone: "Хитрый визирь: красть нечего",
    tulpor: "Тулпар! Команда вышла на первое место",
    tarozi: "Весы: с кем поменяться?",
    taroziDone: (a: string, b: string) => `Весы: ${a} ⇄ ${b} поменялись очками`,
    winnerTitle: "Победитель",
    draw: "Ничья",
    again: "Сыграть ещё",
    otherTopic: "Другая тема",
    points: "очков",
    progress: "Плитки",
    explanation: "Пояснение",
    option: "Вариант",
    // B88 «Защити крепость»
    mode: "Режим игры",
    modeTeams: "Битва команд",
    modeQala: "Защити крепость",
    qalaLead: "Весь класс — одна команда: верный ответ ослабляет войско, ошибка приближает его к стене.",
    qalaTumarsHint: "Тумары помогают всему классу: дополнительный удар, отступление войска, щит, прощение ошибки.",
    qalaClass: "Класс для похвалы (необязательно)",
    noClass: "Без класса",
    qalaStart: "Защищать крепость",
    qalaRight: "✓ Верно — удар",
    qalaWrong: "✗ Неверно",
    qalaXazina: `Сокровище! Новое оружие — ещё удар по войску (+${QALA_XAZINA_DAMAGE})`,
    qalaVazir: "Хитрый визирь обманул войско — оно отступило на шаг",
    qalaVazirNone: "Хитрый визирь обманул войско — оно и так в самом начале пути",
    qalaTulpor: "Гонец на тулпаре привёз подмогу — при следующей ошибке войско не продвинется",
    qalaTaroziSaved: "Весы: справедливость! Ошибка не засчитана",
    qalaTaroziHit: `Весы: справедливость! Ещё удар +${QALA_TAROZI_DAMAGE}`,
  },
  en: {
    overline: "Teacher · game",
    title: "Class battle",
    lead: "One screen on the projector, the children need no phones: teams take turns choosing a tile, you read the question and press ✓ or ✗.",
    resumeTitle: "There is an unfinished game",
    resumeText: "Continue the game?",
    resume: "Continue the game",
    discard: "New game",
    topic: "Topic",
    eras: "Eras",
    heroes: "Heroes",
    films: "Films",
    search: "Find a topic",
    none: "Nothing found",
    teams: "Number of teams",
    teamName: "Team name",
    tumars: "Tumars",
    tumarsHint: "Some tiles hide secret effects: a treasure, a cunning vizier, a tulpar, the scales.",
    start: "Start the battle",
    loading: "Loading the questions…",
    loadError: "Could not load the questions. Check your internet and try again.",
    tooFew: (n: number) => `This topic has few questions (${n}) — pick another`,
    catalogError: "The topic list did not load.",
    pickTopic: "Pick a topic first",
    fullscreen: "Full screen",
    exitFullscreen: "Exit full screen",
    tile: "Tile",
    reveal: "Show the answer",
    right: `✓ Correct (+${POINTS_CORRECT})`,
    wrong: "✗ Wrong",
    offline: "No network — check the answer yourself",
    close: "Close (Esc)",
    next: "Continue",
    xazina: `Treasure! +${XAZINA_BONUS}`,
    vazir: (victim: string, n: number) => `Cunning vizier: ${n} points stolen from ${victim}`,
    vazirNone: "Cunning vizier: nothing to steal",
    tulpor: "Tulpar! The team moved into first place",
    tarozi: "Scales: who to swap with?",
    taroziDone: (a: string, b: string) => `Scales: ${a} ⇄ ${b} swapped points`,
    winnerTitle: "Winner",
    draw: "Draw",
    again: "Play again",
    otherTopic: "Another topic",
    points: "points",
    progress: "Tiles",
    explanation: "Explanation",
    option: "Option",
    // B88 "Defend the fortress"
    mode: "Game mode",
    modeTeams: "Team battle",
    modeQala: "Defend the fortress",
    qalaLead: "The whole class is one team: a correct answer weakens the army, a mistake brings it closer to the wall.",
    qalaTumarsHint: "Tumars help the whole class: an extra blow, the army's retreat, a shield, forgiveness of a mistake.",
    qalaClass: "Class to praise (optional)",
    noClass: "No class",
    qalaStart: "Defend the fortress",
    qalaRight: "✓ Correct — a blow",
    qalaWrong: "✗ Wrong",
    qalaXazina: `Treasure! A new weapon — another blow to the army (+${QALA_XAZINA_DAMAGE})`,
    qalaVazir: "The cunning vizier tricked the army — it fell back a step",
    qalaVazirNone: "The cunning vizier tricked the army — it is already at the very start of the path",
    qalaTulpor: "A messenger on a tulpar brought help — on the next mistake the army will not advance",
    qalaTaroziSaved: "Scales: justice! The mistake does not count",
    qalaTaroziHit: `Scales: justice! Another blow +${QALA_TAROZI_DAMAGE}`,
  },
};

type Kind = "era" | "hero" | "film";

type Topic = {
  kind: Kind;
  key: string;
  scope: string;
  labelUz: string;
  labelRu: string;
  emoji: string;
};

const MEDALS = ["🥇", "🥈", "🥉"];
const LETTERS = ["A", "B", "C", "D", "E", "F"];

/** Qadam-baqadam modal: savol → (tarozi tanlovi) → natija sahnasi. */
type Modal = {
  index: number;
  stage: "question" | "tarozi" | "result";
  /** Tarozi tanlovi kutilayotganda — javob to'g'rimi. */
  pendingCorrect: boolean;
  correctIndex: number | null;
  explanation: string | null;
  offline: boolean;
};

const QUESTIONS_WANTED = 16;

/** «Bugungi dars» bilan bir xil kalit: o'qituvchi tanlagan sinf (dars/[eraCode]/page.tsx dagi CLASS_KEY). */
const CLASS_KEY = "tirik-oqituvchi-dars-sinf";

/** Sahifa query'si (?scope=era:x&mode=qala) — «Bugungi dars» havolalari shu bilan ochadi. */
function queryParam(name: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    return new URLSearchParams(window.location.search).get(name);
  } catch {
    return null;
  }
}

function kindOfScope(scope: string | null): Kind | null {
  const k = scope?.split(":")[0];
  return k === "era" || k === "hero" || k === "film" ? k : null;
}

function topicUrl(scope: string): string | null {
  const [kind, ...rest] = scope.split(":");
  const key = rest.join(":");
  if (!key || (kind !== "era" && kind !== "hero" && kind !== "film")) return null;
  return `/api/quiz/${kind}/${encodeURIComponent(key)}?size=${QUESTIONS_WANTED}`;
}

export default function JangPage() {
  const t = useT(TXT);
  const { lang } = useLang();

  const [eras, setEras] = useState<Era[]>([]);
  const [heroes, setHeroes] = useState<Hero[]>([]);
  const [films, setFilms] = useState<Film[]>([]);
  const [catalogLoaded, setCatalogLoaded] = useState(false);
  const [catalogError, setCatalogError] = useState(false);

  // Query bir marta, boshlang'ich qiymatda o'qiladi (useSearchParams Suspense talab qilardi).
  // Sahifa faqat brauzerda chiziladi (pastdagi sessionStorage izohiga qarang).
  const [wantedScope] = useState<string | null>(() => queryParam("scope"));
  const [mode, setMode] = useState<JangMode>(() => (queryParam("mode") === "qala" ? "qala" : "jamoa"));
  const [kind, setKind] = useState<Kind>(() => kindOfScope(wantedScope) ?? "era");
  const [query, setQuery] = useState("");
  const [picked, setTopic] = useState<Topic | null>(null);
  const [teamCount, setTeamCount] = useState(3);
  // null — o'qituvchi hali o'zgartirmagan, joriy tildagi odatiy nom ko'rinadi
  const [names, setNames] = useState<(string | null)[]>([null, null, null, null]);
  const [tumarsOn, setTumarsOn] = useState(true);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [game, setGame] = useState<Game | null>(null);
  const [siege, setSiege] = useState<Siege | null>(null);
  const [classes, setClasses] = useState<TeacherClass[]>([]);
  const [classId, setClassId] = useState<number | null>(null);
  const classesAsked = useRef(false);
  // F5 dan keyin: tugallanmagan o'yin bo'lsa — davom ettirishni taklif qilamiz.
  // Panel faqat brauzerda chiziladi (layout tokenni tekshirguncha kutadi),
  // shuning uchun sessionStorage ni boshlang'ich qiymatda o'qish xavfsiz.
  const [saved, setSaved] = useState<Game | null>(() => {
    if (typeof window === "undefined") return null;
    const s = loadSaved();
    return s && !s.finished ? s : null;
  });
  const [savedSiege, setSavedSiege] = useState<Siege | null>(() => {
    if (typeof window === "undefined") return null;
    const s = loadSavedSiege();
    return s && s.outcome == null ? s : null;
  });
  const [modal, setModal] = useState<Modal | null>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);

  // Katalog: faqat chop etilgan filmlar
  useEffect(() => {
    let live = true;
    let pending = 3;
    const done = () => {
      if (live && --pending === 0) setCatalogLoaded(true);
    };
    const fail = () => {
      if (live) setCatalogError(true);
    };
    api<Era[]>("/api/eras").then((v) => live && setEras(v)).catch(fail).finally(done);
    api<Hero[]>("/api/heroes").then((v) => live && setHeroes(v)).catch(fail).finally(done);
    api<Film[]>("/api/films")
      .then((v) => live && setFilms(v.filter((f) => f.status === "PUBLISHED")))
      .catch(fail)
      .finally(done);
    return () => {
      live = false;
    };
  }, []);

  // Har o'zgarishda saqlanadi
  useEffect(() => {
    if (game) saveGame(game);
  }, [game]);

  // Dars cheklistidagi «Sinf jangi» qadami — o'yin oxiriga yetganda
  const finished = game?.finished === true;
  useEffect(() => {
    if (finished) markStep("jang");
  }, [finished]);

  // Qal'a qamali ham har o'zgarishda saqlanadi; tugaganda — cheklist qadami
  useEffect(() => {
    if (siege) saveSiege(siege);
  }, [siege]);
  const siegeOver = siege != null && siege.outcome != null;
  useEffect(() => {
    if (siegeOver) markStep("jang");
  }, [siegeOver]);

  // Maqtov uchun sinflar — «qala» rejimi birinchi tanlanganda bir marta. Xato — jimgina bo'sh ro'yxat.
  useEffect(() => {
    if (mode !== "qala" || classesAsked.current) return;
    classesAsked.current = true;
    teacherApi<TeacherClass[]>("/api/teacher/classes")
      .then((list) => {
        if (!Array.isArray(list)) return;
        setClasses(list);
        let stored: number | null = null;
        try {
          stored = Number(window.localStorage.getItem(CLASS_KEY)) || null;
        } catch {
          /* xotira yopiq */
        }
        setClassId(list.find((c) => c.id === stored)?.id ?? list[0]?.id ?? null);
      })
      .catch(() => undefined);
  }, [mode]);

  const changeClass = (value: string) => {
    const id = Number(value) || null;
    setClassId(id);
    if (id == null) return;
    try {
      window.localStorage.setItem(CLASS_KEY, String(id));
    } catch {
      /* xotira yopiq */
    }
  };

  useEffect(() => {
    const onChange = () => setFullscreen(document.fullscreenElement != null);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  const closeModal = useCallback(() => setModal(null), []);

  // Oyna ochilganda fokus qayerda bo'lsa (plitka) — yopilganda o'sha yerga qaytariladi
  const modalOpen = modal != null;
  useEffect(() => {
    if (!modalOpen) return;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    return () => opener?.focus();
  }, [modalOpen]);

  // Esc — javobsiz yopish (plitka ochilmagan qoladi); Tab oyna ichida aylanadi
  useEffect(() => {
    if (!modal) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeModal();
      if (e.key === "Tab" && dialogRef.current) {
        const items = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>("button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex='-1'])"),
        );
        if (items.length === 0) return;
        const first = items[0];
        const last = items[items.length - 1];
        const active = document.activeElement;
        if (e.shiftKey && (active === first || active === dialogRef.current)) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && active === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    dialogRef.current?.focus();
    return () => window.removeEventListener("keydown", onKey);
  }, [modal, closeModal]);

  const topics = useMemo<Topic[]>(() => {
    const out: Topic[] = [];
    for (const e of eras) {
      out.push({ kind: "era", key: e.code, scope: `era:${e.code}`, labelUz: eraName(e, "uz"), labelRu: eraName(e, "ru"), emoji: eraEmoji(e.code) });
    }
    for (const h of heroes) {
      out.push({ kind: "hero", key: h.slug, scope: `hero:${h.slug}`, labelUz: heroName(h, "uz"), labelRu: heroName(h, "ru"), emoji: h.portraitEmoji });
    }
    for (const f of films) {
      out.push({
        kind: "film", key: String(f.id), scope: `film:${f.id}`, labelUz: f.titleUz, labelRu: f.titleRu?.trim() ? f.titleRu : f.titleUz,
        emoji: f.posterEmoji ?? "🎬",
      });
    }
    return out;
  }, [eras, heroes, films]);

  // ?scope= bilan kelgan mavzu katalog yuklangach o'zi tanlanadi (o'qituvchi boshqasini bosmaguncha)
  const topic = picked ?? (wantedScope ? topics.find((x) => x.scope === wantedScope) ?? null : null);

  const labelOf = (x: Topic) => (lang === "ru" ? x.labelRu : x.labelUz);
  const shown = topics.filter((x) => x.kind === kind && matchesQuery([x.labelUz, x.labelRu], query));

  const defaults = pick(DYNASTIES, lang);
  const teamNames = Array.from({ length: teamCount }, (_, i) => (names[i]?.trim() ? names[i]!.trim() : defaults[i]));

  const start = async () => {
    if (!topic) {
      setError(t.pickTopic);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const url = topicUrl(topic.scope);
      if (!url) throw new Error("topic");
      const questions = await api<QuizQuestion[]>(url);
      if (boardSize(questions.length) === 0) {
        setError(t.tooFew(questions.length));
        return;
      }
      // Bir vaqtda faqat bitta tugallanmagan o'yin saqlanadi
      clearSaved();
      clearSavedSiege();
      setSaved(null);
      setSavedSiege(null);
      const chosen = { scope: topic.scope, label: labelOf(topic) };
      if (mode === "qala") {
        setSiege(createSiege(questions, tumarsOn, Math.random, chosen, classId));
      } else {
        setGame(createGame(questions, teamNames, tumarsOn, Math.random, chosen));
      }
    } catch {
      setError(t.loadError);
    } finally {
      setBusy(false);
    }
  };

  const toggleFullscreen = () => {
    try {
      if (document.fullscreenElement) {
        void document.exitFullscreen().catch(() => undefined);
      } else {
        void document.documentElement.requestFullscreen().catch(() => undefined);
      }
    } catch {
      // eski brauzer — jimgina o'tkazib yuboramiz
    }
  };

  const openTile = (index: number) => {
    setModal({ index, stage: "question", pendingCorrect: false, correctIndex: null, explanation: null, offline: false });
  };

  const reveal = async () => {
    const board = siege ?? game;
    if (!modal || !board) return;
    const q = board.tiles[modal.index].question;
    try {
      const review = await api<AnswerReview>("/api/quiz/check", {
        method: "POST",
        body: JSON.stringify({ questionId: q.id, chosenIndex: 0 }),
      });
      const explanation = lang === "ru" ? review.explanationRu || review.explanationUz : review.explanationUz;
      setModal((m) => (m && m.index === modal.index ? { ...m, correctIndex: review.correctIndex, explanation, offline: false } : m));
    } catch {
      setModal((m) => (m && m.index === modal.index ? { ...m, offline: true } : m));
    }
  };

  /** ✓/✗: tumar bo'lsa — sahna, bo'lmasa to'g'ridan-to'g'ri yopiladi. */
  const judge = (correct: boolean) => {
    if (!modal || !game) return;
    const tile = game.tiles[modal.index];
    if (game.tumarsOn && tile.tumar === "TAROZI") {
      setModal({ ...modal, stage: "tarozi", pendingCorrect: correct });
      return;
    }
    const next = answer(game, modal.index, correct);
    setGame(next);
    setModal(game.tumarsOn && tile.tumar ? { ...modal, stage: "result" } : null);
  };

  /** Qal'a: ✓/✗ → qamal hisobi; tumar bo'lsa — sahna (tarozi tanlovi yo'q). */
  const judgeSiege = (correct: boolean) => {
    if (!modal || !siege) return;
    const next = siegeAnswer(siege, modal.index, correct);
    setSiege(next);
    setModal(next.last?.tumar ? { ...modal, stage: "result" } : null);
  };

  const chooseTarozi = (withTeam: number) => {
    if (!modal || !game) return;
    setGame(answer(game, modal.index, modal.pendingCorrect, { withTeam }));
    setModal({ ...modal, stage: "result" });
  };

  const playAgain = async () => {
    if (!game) return;
    setBusy(true);
    setError(null);
    let next: Game | null = null;
    try {
      const url = topicUrl(game.topic.scope);
      if (url) {
        const questions = await api<QuizQuestion[]>(url);
        if (boardSize(questions.length) > 0) {
          next = createGame(questions, game.teams.map((x) => x.name), game.tumarsOn, Math.random, game.topic);
        }
      }
    } catch {
      // tarmoq yo'q — o'sha savollar qayta aralashtiriladi
    }
    setGame(next ?? restart(game));
    setBusy(false);
  };

  const otherTopic = () => {
    clearSaved();
    setGame(null);
    setModal(null);
    setError(null);
  };

  /** «Revansh»: o'sha mavzu, yangi savollar; tarmoq yo'q — o'sha savollar yangi tartibda. */
  const revansh = async () => {
    if (!siege) return;
    setBusy(true);
    setError(null);
    let next: Siege | null = null;
    try {
      const url = topicUrl(siege.topic.scope);
      if (url) {
        const questions = await api<QuizQuestion[]>(url);
        if (boardSize(questions.length) > 0) {
          next = createSiege(questions, siege.tumarsOn, Math.random, siege.topic, siege.classId ?? classId);
        }
      }
    } catch {
      // tarmoq yo'q — o'sha savollar qayta aralashtiriladi
    }
    setSiege(next ?? restartSiege(siege));
    setBusy(false);
  };

  /** Boshqa mavzu: qamal yopiladi, rejim «qala» qoladi. */
  const otherSiegeTopic = () => {
    clearSavedSiege();
    setSiege(null);
    setModal(null);
    setError(null);
  };

  const questionText = (q: QuizQuestion) => (lang === "ru" && q.questionRu ? q.questionRu : q.questionUz);
  const optionsOf = (q: QuizQuestion) => (lang === "ru" && q.optionsRu && q.optionsRu.length === q.options.length ? q.optionsRu : q.options);

  // ====================== SETUP ======================
  if (!game && !siege) {
    const kinds: { id: Kind; label: string }[] = [
      { id: "era", label: t.eras },
      { id: "hero", label: t.heroes },
      { id: "film", label: t.films },
    ];
    return (
      <div className="space-y-6">
        <header>
          <p className="font-display text-[10px] font-semibold uppercase tracking-[0.3em] text-zar/90">{t.overline}</p>
          <h1 className="mt-1 font-display text-2xl font-bold text-marble">{t.title}</h1>
          <p className="mt-2 max-w-2xl text-sm text-dust">{mode === "qala" ? t.qalaLead : t.lead}</p>
        </header>

        {saved && (
          <AdminCard>
            <p className="font-display text-sm font-semibold text-marble">{t.resumeTitle}</p>
            <p className="mt-1 text-sm text-dust">
              {saved.topic.label} · {t.progress} {usedCount(saved)}/{saved.tiles.length} · {t.resumeText}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <AdminButton variant="zar" className="min-h-[44px]" onClick={() => { setGame(saved); setSaved(null); }}>
                {t.resume}
              </AdminButton>
              <AdminButton className="min-h-[44px]" onClick={() => { clearSaved(); setSaved(null); }}>
                {t.discard}
              </AdminButton>
            </div>
          </AdminCard>
        )}

        {savedSiege && (
          <AdminCard>
            <p className="font-display text-sm font-semibold text-marble">{t.resumeTitle}</p>
            <p className="mt-1 text-sm text-dust">
              {savedSiege.topic.label} · {t.modeQala} · {t.progress} {siegeUsedCount(savedSiege)}/{savedSiege.tiles.length} · {t.resumeText}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <AdminButton
                variant="zar"
                className="min-h-[44px]"
                onClick={() => { setMode("qala"); setSiege(savedSiege); setSavedSiege(null); }}
              >
                {t.resume}
              </AdminButton>
              <AdminButton className="min-h-[44px]" onClick={() => { clearSavedSiege(); setSavedSiege(null); }}>
                {t.discard}
              </AdminButton>
            </div>
          </AdminCard>
        )}

        {/* O'yin turi: jamoalar jangi yoki butun sinf qal'ani himoya qiladi (B88) */}
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap" role="group" aria-label={t.mode}>
          {([
            { id: "jamoa", label: t.modeTeams, emoji: "⚔️" },
            { id: "qala", label: t.modeQala, emoji: "🏰" },
          ] as const).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setMode(m.id)}
              aria-pressed={mode === m.id}
              className={`min-h-[44px] rounded-md border px-4 py-2 text-sm font-semibold transition-colors ${
                mode === m.id ? "border-zar/70 bg-zar/15 text-marble" : "border-steel-2 text-dust hover:border-zar/40 hover:text-marble"
              }`}
            >
              <span aria-hidden>{m.emoji} </span>
              {m.label}
            </button>
          ))}
        </div>

        <AdminCard>
          <p className="font-display text-[11px] font-semibold uppercase tracking-[0.24em] text-zar/90">{t.topic}</p>
          {!catalogLoaded ? (
            <div className="mt-3"><Spinner label={t.loading} /></div>
          ) : (
            <>
              {catalogError && <div className="mt-3"><Notice>{t.catalogError}</Notice></div>}
              <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label={t.topic}>
                {kinds.map((k) => (
                  <button
                    key={k.id}
                    type="button"
                    onClick={() => setKind(k.id)}
                    aria-pressed={kind === k.id}
                    className={`min-h-[44px] rounded-md border px-4 py-2 text-xs transition-colors ${
                      kind === k.id ? "border-zar/70 bg-zar/15 text-marble" : "border-steel-2 text-dust hover:border-zar/40 hover:text-marble"
                    }`}
                  >
                    {k.label}
                  </button>
                ))}
              </div>
              {/* text-base — iOS fokusda zoom qilmasligi uchun (≥16px) */}
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t.search}
                aria-label={t.search}
                autoComplete="off"
                className="mt-3 min-h-[44px] w-full rounded-md border border-steel-2 bg-obsidian/60 px-4 py-2.5 text-base text-marble outline-none placeholder:text-dust/60 focus:border-zar/60 sm:text-sm"
              />
              <div className="tt-no-scrollbar mt-3 max-h-64 overflow-y-auto pr-1">
                {shown.length === 0 && <p className="text-xs text-dust">{t.none}</p>}
                <div className="flex flex-wrap gap-2">
                  {shown.map((x) => (
                    <button
                      key={x.scope}
                      type="button"
                      onClick={() => { setTopic(x); setError(null); }}
                      aria-pressed={topic?.scope === x.scope}
                      className={`min-h-[44px] rounded-md border px-3 py-2 text-xs transition-colors ${
                        topic?.scope === x.scope ? "border-zar/70 bg-zar/15 text-marble" : "border-steel-2 text-dust hover:border-zar/40 hover:text-marble"
                      }`}
                    >
                      {x.emoji} {labelOf(x)}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
        </AdminCard>

        {mode === "qala" ? (
          <AdminCard>
            <label className="block" htmlFor="tt-qala-class">
              <span className="font-display text-[11px] font-semibold uppercase tracking-[0.24em] text-zar/90">{t.qalaClass}</span>
            </label>
            {/* text-base — iOS fokusda zoom qilmasligi uchun */}
            <select
              id="tt-qala-class"
              value={classId ?? ""}
              onChange={(e) => changeClass(e.target.value)}
              className="mt-3 min-h-[44px] w-full rounded-md border border-steel-2 bg-obsidian/60 px-4 py-2 text-base text-marble outline-none focus:border-zar/60 sm:max-w-sm sm:text-sm"
            >
              <option value="">{t.noClass}</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>{c.nameUz}</option>
              ))}
            </select>
            <label className="mt-4 flex min-h-[44px] cursor-pointer items-start gap-3">
              <input
                type="checkbox"
                checked={tumarsOn}
                onChange={(e) => setTumarsOn(e.target.checked)}
                className="mt-1 h-5 w-5 accent-[#c8a247]"
              />
              <span>
                <span className="block text-sm font-semibold text-marble">{t.tumars}</span>
                <span className="block text-xs text-dust">{t.qalaTumarsHint}</span>
              </span>
            </label>
          </AdminCard>
        ) : (
        <AdminCard>
          <p className="font-display text-[11px] font-semibold uppercase tracking-[0.24em] text-zar/90">{t.teams}</p>
          <div className="mt-3 flex gap-2" role="group" aria-label={t.teams}>
            {Array.from({ length: MAX_TEAMS - MIN_TEAMS + 1 }, (_, i) => MIN_TEAMS + i).map((n) => (
              <AdminButton
                key={n}
                variant={teamCount === n ? "zar" : "steel"}
                aria-pressed={teamCount === n}
                className="min-h-[44px] min-w-[44px]"
                onClick={() => setTeamCount(n)}
              >
                {n}
              </AdminButton>
            ))}
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {Array.from({ length: teamCount }, (_, i) => (
              <label key={i} className="block">
                <span className="text-xs text-dust">{t.teamName} {i + 1}</span>
                <input
                  value={names[i] ?? defaults[i]}
                  onChange={(e) => setNames((prev) => prev.map((v, j) => (j === i ? e.target.value.slice(0, 24) : v)))}
                  aria-label={`${t.teamName} ${i + 1}`}
                  className="mt-1 min-h-[44px] w-full rounded-md border border-steel-2 bg-obsidian/60 px-4 py-2 text-base text-marble outline-none focus:border-zar/60 sm:text-sm"
                />
              </label>
            ))}
          </div>
          <label className="mt-4 flex min-h-[44px] cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              checked={tumarsOn}
              onChange={(e) => setTumarsOn(e.target.checked)}
              className="mt-1 h-5 w-5 accent-[#c8a247]"
            />
            <span>
              <span className="block text-sm font-semibold text-marble">{t.tumars}</span>
              <span className="block text-xs text-dust">{t.tumarsHint}</span>
            </span>
          </label>
        </AdminCard>
        )}

        {error && <Notice>{error}</Notice>}

        <AdminButton variant="zar" disabled={busy || !topic} className="min-h-[48px] px-8" onClick={start}>
          {busy ? t.loading : mode === "qala" ? t.qalaStart : t.start}
        </AdminButton>
      </div>
    );
  }

  // ====================== QAL'A: YAKUN ======================
  if (siege && siege.outcome != null && !modal) {
    // Qamal sinflar yuklanmasdan boshlangan bo'lsa (classId null) — maqtov uchun hozir tanlangan sinf
    const finishedSiege = siege.classId == null && classId != null ? { ...siege, classId } : siege;
    const cls = classes.find((c) => c.id === finishedSiege.classId);
    return (
      <QalaFinish
        siege={finishedSiege}
        className={cls?.nameUz ?? null}
        classSize={cls?.pupils}
        busy={busy}
        onRevansh={revansh}
        onOtherTopic={otherSiegeTopic}
      />
    );
  }

  // ====================== FINISH ======================
  if (game && game.finished && !modal) {
    const order = standings(game);
    const top = winners(game);
    return (
      <div className="mx-auto max-w-3xl space-y-6 text-center">
        <p className="font-display text-[10px] font-semibold uppercase tracking-[0.3em] text-zar/90">{game.topic.label}</p>
        <h1 className="font-display text-3xl font-bold text-marble sm:text-5xl">
          🏆 {top.length > 1 ? t.draw : `${t.winnerTitle}: ${top[0].name}`}
        </h1>
        <ol className="space-y-3">
          {order.map((team, i) => (
            <li
              key={team.id}
              className={`flex items-center gap-4 rounded-md border-2 px-5 py-4 text-left ${
                team.score === order[0].score ? "border-zar bg-zar/15" : "border-steel-2 bg-steel/50"
              }`}
            >
              <span className="w-12 shrink-0 text-center text-4xl" aria-hidden>{MEDALS[i] ?? i + 1}</span>
              <span className="min-w-0 flex-1 truncate font-display text-xl font-semibold text-marble sm:text-2xl">{team.name}</span>
              <span className="font-display text-4xl font-bold text-zar-bright">{team.score}<span className="sr-only"> {t.points}</span></span>
            </li>
          ))}
        </ol>
        <div className="flex flex-wrap justify-center gap-3">
          <AdminButton variant="zar" disabled={busy} className="min-h-[48px] px-8" onClick={playAgain}>
            {t.again}
          </AdminButton>
          <AdminButton className="min-h-[48px] px-8" onClick={otherTopic}>
            {t.otherTopic}
          </AdminButton>
        </div>
      </div>
    );
  }

  // ====================== BOARD ======================
  // Ikki rejim bitta doska va bitta savol oynasidan foydalanadi
  const board: { topic: { label: string }; tiles: Game["tiles"] } = siege ?? game!;
  const tile = modal ? board.tiles[modal.index] : null;
  // Natija sahnasida navbat allaqachon o'tgan — javob bergan jamoa `last` da.
  // Qal'ada jamoa yo'q: butun sinf bitta — rejim nomi ko'rsatiladi.
  const actorName = siege
    ? t.modeQala
    : game && modal && game.last && modal.stage === "result" ? game.teams[game.last.team]?.name : game?.teams[game.turn]?.name;
  const used = siege ? siegeUsedCount(siege) : game ? usedCount(game) : 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-display text-[10px] font-semibold uppercase tracking-[0.3em] text-zar/90">
            {siege ? `${t.title} · ${t.modeQala}` : t.title}
          </p>
          <p className="font-display text-lg font-bold text-marble">
            {board.topic.label}
            <span className="ml-3 text-sm font-semibold text-dust">{t.progress} {used}/{board.tiles.length}</span>
          </p>
        </div>
        <AdminButton className="min-h-[44px]" onClick={toggleFullscreen}>
          {fullscreen ? t.exitFullscreen : t.fullscreen}
        </AdminButton>
      </div>

      {siege ? <QalaBattlefield siege={siege} /> : game && <JangScoreboard teams={game.teams} turn={game.turn} />}
      <JangBoard game={board} onPick={openTile} disabled={modal != null} />

      {modal && tile && (
        <div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-label={`${t.tile} ${modal.index + 1}`}
          tabIndex={-1}
          className="fixed inset-0 z-[70] overflow-y-auto bg-obsidian/95 px-4 py-6 outline-none sm:px-10"
        >
          <div className="mx-auto flex min-h-full max-w-5xl flex-col justify-center gap-6">
            <div className="flex items-start justify-between gap-4">
              <p className="font-display text-sm font-semibold uppercase tracking-[0.24em] text-zar-bright sm:text-base">
                {t.tile} {modal.index + 1} · {actorName}
              </p>
              <AdminButton variant="ghost" className="min-h-[44px]" onClick={closeModal} aria-label={t.close}>
                ✕ Esc
              </AdminButton>
            </div>

            {modal.stage === "question" && (
              <>
                <h2 className="text-3xl leading-tight text-marble sm:text-5xl">{questionText(tile.question)}</h2>
                <ul className="grid gap-3 sm:grid-cols-2">
                  {optionsOf(tile.question).map((opt, i) => {
                    const isRight = modal.correctIndex === i;
                    return (
                      <li
                        key={i}
                        className={`flex items-start gap-3 rounded-md border-2 px-4 py-3 text-2xl transition-colors ${
                          isRight ? "border-feruza-bright bg-feruza/25 text-marble" : "border-steel-2 bg-steel/50 text-parchment"
                        }`}
                      >
                        <span className="font-display font-bold text-zar-bright">{LETTERS[i]}</span>
                        <span className="min-w-0 flex-1">{opt}</span>
                        {isRight && <span aria-hidden>✓</span>}
                      </li>
                    );
                  })}
                </ul>
                {modal.offline && <Notice tone="info">{t.offline}</Notice>}
                {modal.explanation && (
                  <p className="text-lg text-dust"><span className="font-semibold text-zar/90">{t.explanation}: </span>{modal.explanation}</p>
                )}
                <div className="flex flex-wrap gap-3">
                  <AdminButton className="min-h-[52px] px-6 text-sm" onClick={reveal} disabled={modal.correctIndex != null}>
                    {t.reveal}
                  </AdminButton>
                  <AdminButton variant="zar" className="min-h-[52px] px-6 text-sm" onClick={() => (siege ? judgeSiege(true) : judge(true))}>
                    {siege ? t.qalaRight : t.right}
                  </AdminButton>
                  <AdminButton variant="qon" className="min-h-[52px] px-6 text-sm" onClick={() => (siege ? judgeSiege(false) : judge(false))}>
                    {siege ? t.qalaWrong : t.wrong}
                  </AdminButton>
                </div>
              </>
            )}

            {modal.stage === "tarozi" && game && (
              <div className="space-y-6 text-center">
                <p className="text-8xl" aria-hidden>⚖️</p>
                <h2 className="text-3xl text-marble sm:text-5xl">{t.tarozi}</h2>
                <div className="flex flex-wrap justify-center gap-3">
                  {game.teams
                    .filter((x) => x.id !== game.turn)
                    .map((x) => (
                      <AdminButton key={x.id} variant="zar" className="min-h-[56px] px-8 text-base" onClick={() => chooseTarozi(x.id)}>
                        {x.name} · {x.score}
                      </AdminButton>
                    ))}
                </div>
              </div>
            )}

            {modal.stage === "result" && siege?.last && (
              <QalaTumarScene siege={siege} t={t} onNext={closeModal} />
            )}
            {modal.stage === "result" && game?.last && (
              <ResultScene game={game} t={t} onNext={closeModal} />
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/** Tumar sahnasi: katta emoji va ta'sir matni. */
function ResultScene({ game, t, onNext }: { game: Game; t: (typeof TXT)["uz"]; onNext: () => void }) {
  const last = game.last!;
  const name = (id: number | undefined) => (id == null ? "" : game.teams[id]?.name ?? "");
  let emoji = "💰";
  let text = t.xazina;
  switch (last.tumar) {
    case "AYYOR_VAZIR":
      emoji = "🗡️";
      text = last.victim != null ? t.vazir(name(last.victim), last.stolen ?? VAZIR_STEAL) : t.vazirNone;
      break;
    case "TULPOR":
      emoji = "🐎";
      text = t.tulpor;
      break;
    case "TAROZI":
      emoji = "⚖️";
      text = t.taroziDone(name(last.team), name(last.partner));
      break;
    default:
      break;
  }
  return (
    <div className="space-y-6 text-center">
      <p className="text-8xl sm:text-9xl" aria-hidden>{emoji}</p>
      <h2 className="text-3xl leading-tight text-marble sm:text-5xl" role="status">{text}</h2>
      <AdminButton variant="zar" autoFocus className="min-h-[56px] px-10 text-base" onClick={onNext}>
        {t.next}
      </AdminButton>
    </div>
  );
}

/** Qal'a rejimidagi tumar sahnasi (B88): umumiy bonus — katta emoji va matn. */
function QalaTumarScene({ siege, t, onNext }: { siege: Siege; t: (typeof TXT)["uz"]; onNext: () => void }) {
  const last = siege.last!;
  let emoji = "💰";
  let text = t.qalaXazina;
  switch (last.tumar) {
    case "AYYOR_VAZIR":
      emoji = "🗡️";
      text = last.pushedBack ? t.qalaVazir : t.qalaVazirNone;
      break;
    case "TULPOR":
      emoji = "🐎";
      text = t.qalaTulpor;
      break;
    case "TAROZI":
      emoji = "⚖️";
      text = last.correct ? t.qalaTaroziHit : t.qalaTaroziSaved;
      break;
    default:
      break;
  }
  return (
    <div className="space-y-6 text-center">
      <p className="text-8xl sm:text-9xl" aria-hidden>{emoji}</p>
      <h2 className="text-3xl leading-tight text-marble sm:text-5xl" role="status">{text}</h2>
      <AdminButton variant="zar" autoFocus className="min-h-[56px] px-10 text-base" onClick={onNext}>
        {t.next}
      </AdminButton>
    </div>
  );
}

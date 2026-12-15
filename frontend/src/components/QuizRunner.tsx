"use client";

import { ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import confetti from "canvas-confetti";
import {
  AnswerReview,
  api,
  getClientId,
  QuizDifficulty,
  QuizHint,
  QuizQuestion,
  SubmitResult,
  tellMascot,
} from "@/lib/api";
import { optionOrders } from "@/lib/quiz";
import { rememberLast } from "@/lib/lastActivity";
import { clearQuiz, loadQuiz, matchesQuestions, quizKey, saveQuiz, SavedQuiz } from "@/lib/quizStorage";
import Link from "next/link";
import Button from "@/components/ui/Button";
import Panel from "@/components/ui/Panel";
import Badge from "@/components/ui/Badge";
import { CornerFrame, Star } from "@/components/ui/Ornament";
import { useLang, useT } from "@/lib/lang";
import { httpStatus } from "@/lib/serverError";
import { useLite } from "@/lib/lite";
import { buzz } from "@/lib/haptics";
import QuestionFeedback from "@/components/QuestionFeedback";
import NextSteps from "@/components/NextSteps";
import { quizExplanation, quizQuestion } from "@/lib/content.ru";
import { DeckCard, quizToDeck, saveQuizDeck } from "@/lib/flashcards";
import { useHtmlFlag } from "@/lib/useHtmlFlag";
import { byLang } from "@/lib/pickText";

const TXT = {
  ru: {
    unlocked: (name: string) => `Открыто новое снаряжение: ${name}!`,
    perfectStreak: (days: number) => `Без единой ошибки! Твоя серия — ${days} дн., ты чемпион! 🔥`,
    perfectMascot: "Молодец! Ни одной ошибки! 🎉",
    goodXp: (xp: number) => `Хороший результат! Ты набрал +${xp} XP!`,
    goodPractice: "Хороший результат! Это была тренировка — побей рекорд, и получишь XP.",
    sadMascot: "Не расстраивайся… Почитаем карточки и попробуем ещё раз?",
    shieldSaved: "Щит сохранил твою серию 🛡️",
    shieldKept: "🛡️ Щит спас твою серию",
    shieldGained: "🛡️ +1 щит: тест без ошибок!",
    noQuestions: "Вопросы не найдены.",
    unlockedTitle: "Открыто новое снаряжение",
    equipInArmoury: "Надеть в Оружейной →",
    resultTitle: "Итог испытания",
    perfect: "Отлично! Все ответы верны.",
    good: "Хороший результат! Попробуй ещё.",
    retry: "Попробуй ещё раз — история требует терпения.",
    practiceMode: "Режим тренировки — XP даётся за первую попытку или новый рекорд",
    practiceHint: (pct: number) => `Режим тренировки — побей свой рекорд (${pct}%) и получишь половину XP`,
    recordBeaten: (xp: number) => `Рекорд побит! +${xp} XP`,
    recordMascot: "Рекорд! Ты превзошёл себя",
    streakBadge: (n: number) => `${n} подряд!`,
    streakBonus: (n: number) => `+${n} XP за серию`,
    unanswered: "Без ответа — засчитано как неверный",
    correctAnswer: "Правильный ответ:",
    prev: "← Предыдущий",
    next: "Следующий →",
    hint: "Подсказка",
    hintCost: "С подсказкой — половина XP",
    noHint: "Для этого вопроса подсказки нет",
    hintFailed: "Не удалось загрузить подсказку",
    hintBadge: "с подсказкой",
    timerPaused: "Таймер на паузе — прочитай разбор и нажми «Дальше»",
    submitting: "Отправляется…",
    finish: "Завершить",
    unansweredLeft: (n: number) => `Без ответа осталось ${n}. Всё равно завершить?`,
    finishAnyway: "Да, завершить",
    backToQuestions: "Вернуться к вопросам",
    submitFailed: "Не удалось отправить ответы — похоже, пропала связь. Ответы сохранены, их можно отправить ещё раз.",
    submitRetry: "Отправить ещё раз",
    reviewNow: "Повторить ошибки сейчас",
    studyThese: "Выучить эти вопросы",
    reviewClosed: (n: number) => `Закрыто ошибок: ${n}`,
    reviewRule: "Ошибка закрывается после двух верных ответов подряд",
    reviewCelebrate: (n: number) => `Молодец! Закрыто ошибок: ${n}`,
    reviewKeepGoing: "Продолжай — закроется в следующий раз",
    reviewAgain: "Повторить оставшиеся",
    reviewBack: "Вернуться к испытаниям",
    sealedConfirm: "После отправки ответы изменить нельзя",
    sealedMascot: "Ответы приняты! Результат увидишь после срока.",
    sealedSend: "Да, отправить",
  },
  en: {
    unlocked: (name: string) => `New gear unlocked: ${name}!`,
    perfectStreak: (days: number) => `Not a single mistake! Your streak is ${days} d., you are a champion! 🔥`,
    perfectMascot: "Well done! Not one mistake! 🎉",
    goodXp: (xp: number) => `A good result! You earned +${xp} XP!`,
    goodPractice: "A good result! This was practice — beat your record and you will get XP.",
    sadMascot: "Don't be sad… Shall we read the cards and try again?",
    shieldSaved: "The shield saved your streak 🛡️",
    shieldKept: "🛡️ The shield saved your streak",
    shieldGained: "🛡️ +1 shield: a quiz with no mistakes!",
    noQuestions: "No questions found.",
    unlockedTitle: "New gear unlocked",
    equipInArmoury: "Equip in the Armoury →",
    resultTitle: "Challenge result",
    perfect: "Excellent! All answers are correct.",
    good: "A good result! Try again.",
    retry: "Try again — history takes patience.",
    practiceMode: "Practice mode — XP is given for the first attempt or a new record",
    practiceHint: (pct: number) => `Practice mode — beat your record (${pct}%) and get half the XP`,
    recordBeaten: (xp: number) => `Record beaten! +${xp} XP`,
    recordMascot: "A record! You outdid yourself",
    streakBadge: (n: number) => `${n} in a row!`,
    streakBonus: (n: number) => `+${n} XP for the streak`,
    unanswered: "Unanswered — counted as wrong",
    correctAnswer: "Correct answer:",
    prev: "← Previous",
    next: "Next →",
    hint: "Hint",
    hintCost: "With a hint — half the XP",
    noHint: "There is no hint for this question",
    hintFailed: "Could not load the hint",
    hintBadge: "with a hint",
    timerPaused: "The timer is paused — read the explanation and press \"Next\"",
    submitting: "Sending…",
    finish: "Finish",
    unansweredLeft: (n: number) => `${n} unanswered left. Finish anyway?`,
    finishAnyway: "Yes, finish",
    backToQuestions: "Back to the questions",
    submitFailed: "Could not send the answers — the connection seems lost. The answers are saved, you can send them again.",
    submitRetry: "Send again",
    reviewNow: "Review the mistakes now",
    studyThese: "Study these questions",
    reviewClosed: (n: number) => `Mistakes closed: ${n}`,
    reviewRule: "A mistake is closed after two correct answers in a row",
    reviewCelebrate: (n: number) => `Well done! Mistakes closed: ${n}`,
    reviewKeepGoing: "Keep going — it will close next time",
    reviewAgain: "Review the rest",
    reviewBack: "Back to the challenges",
    sealedConfirm: "After sending, the answers cannot be changed",
    sealedMascot: "Answers received! You will see the result after the deadline.",
    sealedSend: "Yes, send",
  },
  uz: {
    unlocked: (name: string) => `Yangi jihoz ochildi: ${name}!`,
    perfectStreak: (days: number) => `Xatosiz! Seriyang ${days} kun bo'ldi — sen chempionsan! 🔥`,
    perfectMascot: "Barakalla! Bitta ham xato yo'q! 🎉",
    goodXp: (xp: number) => `Yaxshi natija! +${xp} XP to'plading!`,
    goodPractice: "Yaxshi natija! Bu mashq edi — rekordni yangilasang, XP olasan.",
    sadMascot: "Xafa bo'lma... Kartochkalarni o'qib, yana urinib ko'ramizmi?",
    shieldSaved: "Qalqon seriyangni saqlab qoldi 🛡️",
    shieldKept: "🛡️ Qalqon seriyangni saqladi",
    shieldGained: "🛡️ +1 qalqon: xatosiz test uchun!",
    noQuestions: "Savollar topilmadi.",
    unlockedTitle: "Yangi jihoz ochildi",
    equipInArmoury: "Qurolxonada kiyish →",
    resultTitle: "Sinov yakuni",
    perfect: "Ajoyib! Barcha javoblar to'g'ri.",
    good: "Yaxshi natija! Yana harakat qil.",
    retry: "Qayta urinib ko'r — tarix sabr talab qiladi.",
    practiceMode: "Mashq rejimi — XP birinchi urinish yoki yangi rekord uchun beriladi",
    practiceHint: (pct: number) => `Mashq rejimi — rekordni yangilasang, XP ning yarmini olasan (eng yaxshing: ${pct}%)`,
    recordBeaten: (xp: number) => `Rekord yangilandi! +${xp} XP`,
    recordMascot: "Rekord! Avvalgi natijangdan o'tding",
    streakBadge: (n: number) => `${n} ketma-ket!`,
    streakBonus: (n: number) => `+${n} XP seriya uchun`,
    unanswered: "Javob berilmagan — noto'g'ri hisoblandi",
    correctAnswer: "To'g'ri javob:",
    prev: "← Oldingi",
    next: "Keyingi →",
    hint: "Maslahat",
    hintCost: "Maslahat bilan — yarim XP",
    noHint: "Bu savolga maslahat yo'q",
    hintFailed: "Maslahatni yuklab bo'lmadi",
    hintBadge: "maslahat bilan",
    timerPaused: "Taymer to'xtadi — izohni o'qib, «Keyingi» ni bos",
    submitting: "Yuborilmoqda…",
    finish: "Yakunlash",
    unansweredLeft: (n: number) => `${n} ta savolga javob berilmagan. Baribir yakunlaymi?`,
    finishAnyway: "Ha, yakunlash",
    backToQuestions: "Savollarga qaytish",
    submitFailed: "Javoblarni yuborib bo'lmadi — aloqa uzilgan ko'rinadi. Javoblar saqlangan, yana yuborib ko'r.",
    submitRetry: "Qayta yuborish",
    reviewNow: "Xatolarni hozir takrorlash",
    studyThese: "Shu savollarni o'rganish",
    reviewClosed: (n: number) => `Yopildi: ${n} ta xato`,
    reviewRule: "Har bir xato ikki marta ketma-ket to'g'ri yechilsa yopiladi",
    reviewCelebrate: (n: number) => `Barakalla! ${n} ta xato yopildi`,
    reviewKeepGoing: "Davom et — keyingi safar yopiladi",
    reviewAgain: "Qolganlarini takrorlash",
    reviewBack: "Sinovlarga qaytish",
    sealedConfirm: "Yuborgandan keyin javobni o'zgartirib bo'lmaydi",
    sealedMascot: "Javoblaring qabul qilindi! Natijani muddat tugagach ko'rasan.",
    sealedSend: "Ha, yuborish",
  },
  uk: {
    unlocked: (name: string) => `Відкрито нове спорядження: ${name}!`,
    perfectStreak: (days: number) => `Без жодної помилки! Твоя серія — ${days} дн., ти чемпіон! 🔥`,
    perfectMascot: "Молодець! Жодної помилки! 🎉",
    goodXp: (xp: number) => `Хороший результат! Ти набрав +${xp} XP!`,
    goodPractice: "Хороший результат! Це було тренування — побий рекорд, і отримаєш XP.",
    sadMascot: "Не засмучуйся… Почитаємо картки і спробуємо ще раз?",
    shieldSaved: "Щит зберіг твою серію 🛡️",
    shieldKept: "🛡️ Щит врятував твою серію",
    shieldGained: "🛡️ +1 щит: тест без помилок!",
    noQuestions: "Питань не знайдено.",
    unlockedTitle: "Відкрито нове спорядження",
    equipInArmoury: "Вдягнути у Зброярні →",
    resultTitle: "Підсумок випробування",
    perfect: "Чудово! Усі відповіді правильні.",
    good: "Хороший результат! Спробуй ще.",
    retry: "Спробуй ще раз — історія вимагає терпіння.",
    practiceMode: "Режим тренування — XP дається за першу спробу або новий рекорд",
    practiceHint: (pct: number) => `Режим тренування — побий свій рекорд (${pct}%) і отримаєш половину XP`,
    recordBeaten: (xp: number) => `Рекорд побито! +${xp} XP`,
    recordMascot: "Рекорд! Ти перевершив себе",
    streakBadge: (n: number) => `${n} поспіль!`,
    streakBonus: (n: number) => `+${n} XP за серію`,
    unanswered: "Без відповіді — зараховано як неправильну",
    correctAnswer: "Правильна відповідь:",
    prev: "← Попереднє",
    next: "Наступне →",
    hint: "Підказка",
    hintCost: "З підказкою — половина XP",
    noHint: "Для цього питання підказки немає",
    hintFailed: "Не вдалося завантажити підказку",
    hintBadge: "з підказкою",
    timerPaused: "Таймер на паузі — прочитай розбір і натисни «Далі»",
    submitting: "Надсилається…",
    finish: "Завершити",
    unansweredLeft: (n: number) => `Без відповіді залишилося ${n}. Усе одно завершити?`,
    finishAnyway: "Так, завершити",
    backToQuestions: "Повернутися до питань",
    submitFailed: "Не вдалося надіслати відповіді — схоже, зникло з'єднання. Відповіді збережено, їх можна надіслати ще раз.",
    submitRetry: "Надіслати ще раз",
    reviewNow: "Повторити помилки зараз",
    studyThese: "Вивчити ці питання",
    reviewClosed: (n: number) => `Закрито помилок: ${n}`,
    reviewRule: "Помилка закривається після двох правильних відповідей поспіль",
    reviewCelebrate: (n: number) => `Молодець! Закрито помилок: ${n}`,
    reviewKeepGoing: "Продовжуй — закриється наступного разу",
    reviewAgain: "Повторити решту",
    reviewBack: "Повернутися до випробувань",
    sealedConfirm: "Після надсилання відповіді змінити не можна",
    sealedMascot: "Відповіді прийнято! Результат побачиш після терміну.",
    sealedSend: "Так, надіслати",
  },
};


type Props = {
  questions: QuizQuestion[];
  scope: string;
  /** Berilsa, umumiy taymer ishlaydi. */
  timerSeconds?: number;
  /** Qiyinlik darajasi — XP hisobiga ta'sir qiladi (standart: EASY). */
  difficulty?: QuizDifficulty;
  onFinished?: (result: SubmitResult) => void;
  /**
   * Natija ekranida «Sinov yakuni» paneli bilan xatolar tahlili orasiga
   * chiqadigan blok (odatda `QuizNextSteps`). Berilmasa — hech narsa chiqmaydi.
   */
  renderNext?: (result: SubmitResult) => ReactNode;
  /**
   * Bosh sahifadagi «Davom etish» kartasi uchun (lib/lastActivity.ts):
   * berilsa, sinov boshlanganda va yakunlanganda shu manzil eslab qolinadi.
   * Kunlik topishmoq va ajdod mikro-sinovi bermaydi — ularga qaytib bo'lmaydi.
   */
  resume?: { href: string; labelUz: string; labelRu: string | null };
  /**
   * Javoblarni yuborish usuli. Berilsa, /api/quiz/submit o'rniga shu chaqiriladi
   * (xatolar daftari: `submitReview`). Natija `SubmitResult` shaklida bo'lishi shart.
   */
  submitter?: (answers: { questionId: number; chosenIndex: number }[]) => Promise<SubmitResult>;
  /**
   * Ajdod sahifasining o'zida: «Ajdoddan so'rash» havola o'rniga tugma bo'ladi va
   * savol matni bilan chaqiriladi (sahifa qayta yuklanmaydi, quti to'ldiriladi).
   */
  onAskHero?: (question: string) => void;
  /**
   * `review` — xatolar daftaridagi takrorlash: taymersiz, holat saqlanmaydi,
   * natijada «Yopildi: N ta xato» ko'rsatiladi (XP faqat yopilganlar uchun).
   * `sealed` — halol nazorat (B91): darhol tekshiruv, maslahat va taymer yo'q, javobni
   * yuborguncha o'zgartirish mumkin; natija ekranida faqat `renderSealed` (ball ko'rsatilmaydi).
   */
  mode?: "quiz" | "review" | "sealed";
  /** `sealed` rejimida yuborilgandan keyingi blok («Javoblaring qabul qilindi…»). */
  renderSealed?: (result: SubmitResult) => ReactNode;
  /**
   * Server yuborishni 409 bilan rad etdi (nazorat yopildi yoki javoblar boshqa oynadan
   * allaqachon yuborilgan). Berilsa, «aloqa xatosi va qayta yuborish» o'rniga shu chaqiriladi —
   * sahifa holatni qayta so'raydi (LOCKED/SUBMITTED): takroriy yuborish baribir 409 olardi.
   */
  onSubmitConflict?: () => void;
  /**
   * Natijada xatolar bo'lsa «Xatolarni hozir takrorlash» tugmasi chiqadi va shu
   * funksiya noto'g'ri javob berilgan savollar id lari bilan chaqiriladi.
   * Review rejimida «Yana» tugmasi ham shuni chaqiradi (hali yopilmaganlar uchun).
   */
  onReviewNow?: (wrongIds: number[]) => void;
  /** Review rejimida «Sinovlarga qaytish» tugmasi uchun. */
  onExit?: () => void;
  /**
   * Natija ekranida «Shu savollarni o'rganish» tugmasi chiqadi va savol → to'g'ri
   * javob kolodasi bilan chaqiriladi (yangi so'rovsiz: javoblar natijada bor).
   * Koloda ayni paytda sessiyaga ham yoziladi — /testlar da «O'rganish» tugmasi uchun.
   */
  onStudy?: (deck: DeckCard[]) => void;
};

/** Daftar javobi qo'shimcha `closedCount` olib keladi; oddiy sinovda u yo'q. */
type ResultWithClosed = SubmitResult & { closedCount?: number };

/** Salyut — zar va po'lat ranglarida. */
function fireConfetti() {
  const defaults = {
    spread: 70,
    ticks: 90,
    gravity: 0.9,
    scalar: 1.1,
    colors: ["#f3d98b", "#c8a247", "#7a5f1c", "#ede2c8"],
  };
  confetti({ ...defaults, particleCount: 80, origin: { x: 0.3, y: 0.7 }, angle: 60 });
  confetti({ ...defaults, particleCount: 80, origin: { x: 0.7, y: 0.7 }, angle: 120 });
  setTimeout(
    () => confetti({ ...defaults, particleCount: 60, origin: { x: 0.5, y: 0.6 }, spread: 100 }),
    250
  );
}

/** Saqlangan holat shu savollarga mos keladimi: tartib, indekslar chegarada. */
function isRestorable(saved: SavedQuiz, questions: QuizQuestion[]): boolean {
  return (
    saved.chosen.length === questions.length &&
    saved.order.length === questions.length &&
    saved.current >= 0 &&
    saved.current < questions.length &&
    questions.every((q, i) => {
      const o = saved.order[i];
      const c = saved.chosen[i];
      return (
        Array.isArray(o) &&
        o.length === q.options.length &&
        (c === null || (Number.isInteger(c) && c >= 0 && c < q.options.length))
      );
    })
  );
}

/** Sinov scope idan shu mavzuning sahifasi: tavsiyalarda hozirgi sinov takrorlanmasin. */
function scopeHref(scope: string): string | undefined {
  const [kind, ref] = scope.split(":");
  if (!ref) return undefined;
  if (kind === "era") return `/testlar?davr=${ref}`;
  if (kind === "hero") return `/qahramonlar/${ref}`;
  if (kind === "film") return `/filmlar?film=${ref}`;
  return undefined;
}

export default function QuizRunner({
  questions,
  scope,
  timerSeconds: timerSecondsProp,
  difficulty,
  onFinished,
  renderNext,
  resume,
  submitter,
  mode = "quiz",
  onReviewNow,
  onExit,
  onStudy,
  onAskHero,
  renderSealed,
  onSubmitConflict,
}: Props) {
  const isReview = mode === "review";
  /* Halol nazorat (B91): javoblar muddatgacha yopiq — tahlil ham, ball ham ko'rsatilmaydi */
  const isSealed = mode === "sealed";
  /* B22: savolma-savol tahlil va qulflangan javoblar. Xatolar daftarida (review) va
     nazoratda (sealed) eski tartib: javobni o'zgartirish, orqaga qaytish. */
  const instant = mode === "quiz";
  // Daftardagi takrorlash va nazorat doim taymersiz — bola shoshmasdan o'ylasin
  const timerSeconds = isReview || isSealed ? undefined : timerSecondsProp;
  const t = useT(TXT);
  useHtmlFlag("data-focus");
  const { lang } = useLang();
  /* `submit` — taymer effektidagi barqaror `useCallback`. Til almashganda u
     qayta yaratilib, sanoq boshidan ketmasligi uchun matn ref orqali olinadi. */
  const tRef = useRef(t);
  useEffect(() => {
    tRef.current = t;
  }, [t]);
  /* «Davom etish» manzili ham ref orqali: `submit` ni qayta yaratmaslik uchun
     (resume obyekti har renderda yangi bo'lishi mumkin). */
  const resumeRef = useRef(isReview ? undefined : resume);
  useEffect(() => {
    resumeRef.current = isReview ? undefined : resume;
  }, [resume, isReview]);

  // Sinov boshlandi — bosh sahifadagi karta shu yerga qaytaradi
  useEffect(() => {
    if (resume && !isReview && questions.length > 0) rememberLast({ kind: "quiz", ...resume });
    // Faqat o'rnatilganda: manzil keyin o'zgarsa ham, yangi sinov yangi QuizRunner (key) bilan keladi
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  /* Kunlik topishmoq («riddle») saqlanmaydi: unga qaytib bo'lmaydi. Qolganlarida
     F5 dan keyin shu savollar bilan kelgan bo'lsak — holat tiklanadi (lib/quizStorage.ts). */
  const persistable = scope !== "riddle" && !isReview;
  /* Yozuv clientId ga bog'langan: umumiy kompyuterda boshqa bola uni ko'rmaydi */
  const [clientId] = useState(() => getClientId());
  const storageKey = quizKey(scope, difficulty ?? "EASY", clientId);
  const [restored] = useState<SavedQuiz | null>(() => {
    if (!persistable) return null;
    const saved = loadQuiz(storageKey, clientId);
    return saved && matchesQuestions(saved, questions) && isRestorable(saved, questions) ? saved : null;
  });
  const [current, setCurrent] = useState(restored?.current ?? 0);
  const [chosen, setChosen] = useState<(number | null)[]>(
    () => restored?.chosen ?? questions.map(() => null)
  );
  // Variantlar ekranda aralash tartibda, lekin `chosen` va server DOIM asl
  // indeks bilan ishlaydi — order[savol][ekran o'rni] = asl indeks.
  const [order] = useState<number[][]>(
    () => restored?.order ?? optionOrders(questions.map((q) => q.options.length))
  );
  const [result, setResult] = useState<SubmitResult | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const lite = useLite();
  /* B22: savolma-savol tahlil. `reviews[i]` — server javobi; tarmoq uzilsa null qoladi
     (javob baribir submit bilan ketadi). Maslahat faqat era:/hero: sinovlarida va
     QIYIN rejimdan tashqarida — XP faqat shularda maslahatga qarab o'zgaradi. */
  const [reviews, setReviews] = useState<(AnswerReview | null)[]>(() => questions.map(() => null));
  const [hints, setHints] = useState<(QuizHint | null)[]>(() => questions.map(() => null));
  const [noHint, setNoHint] = useState<(string | null)[]>(() => questions.map(() => null));
  const [hintLoading, setHintLoading] = useState(false);
  /* Maslahat ochilgan savollar. `submit` taymer effektidan ham chaqiriladi —
     eskirgan yopilmaga tushmaslik uchun state emas, ref */
  const hintUsedRef = useRef<boolean[]>(questions.map(() => false));
  /* Qaysi savollar uchun tahlil so'rovi allaqachon ketgan (qayta so'ralmaydi) */
  const askedRef = useRef<Set<number>>(new Set());
  /* Taymerli rejimda javobdan so'ng taymer to'xtaydi va bola «Keyingi» ni bosguncha turadi:
     tahlilni (to'g'ri javob, izoh, karta) shoshilmay o'qishi uchun */
  const [paused, setPaused] = useState(false);
  const hintAllowed =
    instant && difficulty !== "HARD" && (scope.startsWith("era:") || scope.startsWith("hero:"));
  /* Tiklashda taymer saqlangan joydan davom etadi (kamida 1 soniya: 0 bo'lsa darrov yakunlanadi). */
  const [secondsLeft, setSecondsLeft] = useState(
    restored && timerSeconds && restored.secondsLeft !== null
      ? Math.max(1, restored.secondsLeft)
      : (timerSeconds ?? 0)
  );
  /* «Yakunlash» da javobsiz savollar qolgan bo'lsa — avval so'raymiz */
  const [confirmFinish, setConfirmFinish] = useState(false);
  /* Yuborish tarmoq xatosi bilan tugadi — «Qayta yuborish» chiqadi, javoblar joyida */
  const [submitError, setSubmitError] = useState(false);
  const submittedRef = useRef(false);

  const submit = useCallback(
    async (answers: (number | null)[]) => {
      if (submittedRef.current) return;
      submittedRef.current = true;
      setSubmitting(true);
      // O'tkazib yuborilgan yoki ulgurilmagan savollar avtomatik noto'g'ri
      // hisoblanadi: chosenIndex -1 hech qaysi variantga mos kelmaydi.
      const payload = questions.map((q, i) => ({
        questionId: q.id,
        chosenIndex: answers[i] ?? -1,
        // Daftar (review) serveri maslahatni bilmaydi — unga yuborilmaydi
        ...(isReview ? {} : { hintUsed: !!hintUsedRef.current[i] }),
      }));
      setSubmitError(false);
      let res: SubmitResult;
      try {
        res = submitter
          ? await submitter(payload)
          : await api<SubmitResult>("/api/quiz/submit", {
              method: "POST",
              body: JSON.stringify({
                clientId,
                scope,
                difficulty: difficulty ?? "EASY",
                answers: payload,
              }),
            });
      } catch (e) {
        if (onSubmitConflict && httpStatus(e) === 409) {
          // Qaror yakuniy: qayta yuborish yo'q, saqlangan holat kerak emas
          clearQuiz(storageKey);
          setSubmitting(false);
          setConfirmFinish(false);
          onSubmitConflict();
          return;
        }
        // Aloqa uzildi: yana yuborishga ruxsat, javoblar va saqlangan holat joyida
        submittedRef.current = false;
        setSubmitError(true);
        setConfirmFinish(false);
        setSubmitting(false);
        return;
      }
      setSubmitting(false);
      setResult(res);
      // Header va seriya bosqichi kuzatuvchisi yangilansin (B05): seriya, qalqon, bosqich o'zgargan bo'lishi mumkin
      window.dispatchEvent(new Event("tirik-xp"));
      // Yakunlangan sinov «tugallanmagan» emas — saqlangan holat kerak emas
      clearQuiz(storageKey);
      // Yakunlangan sinov ham «oxirgi joy» — vaqt tamg'asi yangilanadi
      if (resumeRef.current) rememberLast({ kind: "quiz", ...resumeRef.current });
      if (isSealed) {
        // Nazorat: natija yopiq — salyut ham, ballga qarab gap ham yo'q
        tellMascot("happy", tRef.current.sealedMascot);
        onFinished?.(res);
        return;
      }
      if (res.score >= Math.ceil(res.total * 0.8)) {
        fireConfetti();
      }
      if (isReview) {
        // Daftar: xursandchilik yopilgan xatolar soniga qarab, jihoz/seriya gapi yo'q
        const closed = (res as ResultWithClosed).closedCount ?? 0;
        if (closed > 0) tellMascot("celebrate", tRef.current.reviewCelebrate(closed));
        else tellMascot("happy", tRef.current.reviewKeepGoing);
        onFinished?.(res);
        return;
      }
      // Yangi jihoz ochilgan bo'lsa — bu sinovning eng yoqimli lahzasi
      if (res.newlyUnlocked && res.newlyUnlocked.length > 0) {
        fireConfetti();
        tellMascot("celebrate", tRef.current.unlocked(res.newlyUnlocked[0].nameUz));
      } else if (res.shieldUsed) {
        // Qalqon seriyani saqladi — xafalik o'rniga shu xabar (B05)
        tellMascot("happy", tRef.current.shieldSaved);
      } else if (res.recordBeaten) {
        // «Ikkinchi imkoniyat»: avvalgi eng yaxshi natijadan o'tildi
        tellMascot("celebrate", tRef.current.recordMascot);
      } else if (res.score === res.total) {
        tellMascot(
          "celebrate",
          res.streakDays >= 3
            ? tRef.current.perfectStreak(res.streakDays)
            : tRef.current.perfectMascot
        );
      } else if (res.score >= res.total / 2) {
        tellMascot(
          "happy",
          res.xpEarned > 0 ? tRef.current.goodXp(res.xpEarned) : tRef.current.goodPractice
        );
      } else {
        tellMascot("sad", tRef.current.sadMascot);
      }
      onFinished?.(res);
    },
    [questions, scope, difficulty, onFinished, storageKey, clientId, submitter, isReview, isSealed, onSubmitConflict]
  );

  useEffect(() => {
    // Tahlil ko'rsatilayotganda (paused) taymer to'xtaydi
    if (!timerSeconds || result || paused) return;
    const t = setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          clearInterval(t);
          setChosen((answers) => {
            submit(answers);
            return answers;
          });
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timerSeconds, paused]);

  /* Tanlangan javob uchun darhol tekshiruv (XP siz, yozuvsiz — hammasi submit da).
     Tiklangan (F5) javoblar uchun ham shu yerda so'raladi. Xato bo'lsa — jim: bola
     «Keyingi» ni bosib davom etadi, javob baribir yakunda yuboriladi. */
  useEffect(() => {
    if (result || !instant) return;
    const idx = current;
    const picked = chosen[idx];
    if (picked === null || reviews[idx] || askedRef.current.has(idx)) return;
    askedRef.current.add(idx);
    void (async () => {
      try {
        const review = await api<AnswerReview>("/api/quiz/answer", {
          method: "POST",
          body: JSON.stringify({
            questionId: questions[idx].id,
            chosenIndex: picked,
            hintUsed: !!hintUsedRef.current[idx],
          }),
        });
        if (review) {
          setReviews((prev) => prev.map((r, i) => (i === idx ? review : r)));
          // Telefonda xato javob qisqa titraydi (M8.4); qo'llamaydigan qurilmada jim
          if (!review.correct) buzz([30, 40, 30]);
        }
      } catch {
        // aloqa uzildi: tahlilsiz davom etiladi
      }
    })();
  }, [current, chosen, reviews, questions, result, instant]);

  /* Holatni saqlash: javob, savol raqami yoki taymer o'zgarganda. Hech narsa
     javoblanmagan yoki yuborish boshlangan bo'lsa — yozilmaydi. */
  useEffect(() => {
    if (!persistable || result || submittedRef.current || questions.length === 0) return;
    if (!chosen.some((c) => c !== null)) return;
    saveQuiz({
      clientId,
      scope,
      difficulty: difficulty ?? "EASY",
      questions,
      chosen,
      order,
      current,
      secondsLeft: timerSeconds ? secondsLeft : null,
      savedAt: Date.now(),
    });
  }, [persistable, result, questions, scope, difficulty, chosen, order, current, secondsLeft, timerSeconds, clientId]);

  /* Natija kelganda savol → javob kolodasi sessiyaga yoziladi (faqat o'rganish
     tugmasi ulangan joyda): /testlar dagi «O'rganish (oxirgi sinov)» uni o'qiydi. */
  const studyEnabled = !!onStudy && instant && scope !== "riddle";
  useEffect(() => {
    if (!studyEnabled || !result) return;
    saveQuizDeck(scope, quizToDeck(questions, result.reviews, lang));
  }, [studyEnabled, result, scope, questions, lang]);

  if (questions.length === 0) {
    return <p className="text-sm text-dust">{t.noQuestions}</p>;
  }

  if (result && isSealed) {
    // Halol nazorat: ball, tahlil, tavsiyalar yo'q — faqat «qabul qilindi»
    return <div className="space-y-5">{renderSealed?.(result)}</div>;
  }

  if (result) {
    const byId = new Map(questions.map((q) => [q.id, q]));
    const perfect = result.score === result.total;
    const closedCount = (result as ResultWithClosed).closedCount ?? 0;
    const wrongIds = result.reviews.filter((r) => !r.correct).map((r) => r.questionId);
    return (
      <div className="tt-rise space-y-5 max-sm:space-y-3">
        {/* M8.6: telefonda natija va asosiy tugmalar birinchi ekranga sig'adi — zichroq */}
        {/* Yangi ochilgan jihozlar */}
        {result.newlyUnlocked?.length > 0 && (
          <Panel corners className="tt-ember border-zar/60 p-5 text-center max-sm:p-3">
            <p className="font-display text-[10px] font-semibold uppercase tracking-[0.3em] text-zar/90">
              {t.unlockedTitle}
            </p>
            <p className="tt-gold-text mt-2 font-display text-xl font-bold uppercase">
              {result.newlyUnlocked.map((u) => byLang(lang, u.nameUz, u.nameRu, u.nameEn)).join(" · ")}
            </p>
            <Link
              href="/qurolxona"
              className="mt-3 inline-block font-display text-[11px] font-semibold uppercase tracking-[0.24em] text-zar transition-colors hover:text-zar-bright"
            >
              {t.equipInArmoury}
            </Link>
          </Panel>
        )}

        {/* Natija lavhasi — toshga o'yilgan hisob */}
        <Panel corners girih className="p-8 text-center max-sm:px-4 max-sm:py-5">
          <p className="font-display text-[10px] font-semibold uppercase tracking-[0.34em] text-zar/90">
            {t.resultTitle}
          </p>
          <p className="tt-gold-text mt-4 font-display text-6xl font-bold max-sm:mt-2 max-sm:text-5xl">
            {result.score}
            <span className="text-3xl text-zar/75 max-sm:text-2xl"> / {result.total}</span>
          </p>
          <p className="mt-4 font-quote text-lg italic text-parchment max-sm:mt-2 max-sm:text-base">
            {perfect ? t.perfect : result.score >= result.total / 2 ? t.good : t.retry}
          </p>
          {isReview && (
            <div className="mt-6 space-y-2">
              <p className="inline-flex items-center gap-2 rounded-sm border border-zar/50 bg-zar/12 px-5 py-2 font-display text-sm font-bold uppercase tracking-[0.16em] text-zar-bright">
                {t.reviewClosed(closedCount)}
                {result.xpEarned > 0 && (
                  <span className="inline-flex items-center gap-1.5">
                    <Star className="h-3.5 w-3.5" />+{result.xpEarned} XP
                  </span>
                )}
              </p>
              <p className="text-xs text-dust">{t.reviewRule}</p>
            </div>
          )}
          {!isReview && result.xpEarned > 0 && (
            <p className="tt-ember mt-6 inline-flex items-center gap-2 rounded-sm border border-zar/50 bg-zar/12 px-5 py-2 max-sm:mt-3 font-display text-sm font-bold uppercase tracking-[0.16em] text-zar-bright">
              <Star className="h-3.5 w-3.5" />
              {result.recordBeaten ? t.recordBeaten(result.xpEarned) : `+${result.xpEarned} XP`}
            </p>
          )}
          {/* Ketma-ket to'g'ri javoblar: 3 dan — nishon, 5 dan — XP bonusi */}
          {!isReview && result.bestStreak >= 3 && (
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              <Badge tone="feruza">{t.streakBadge(result.bestStreak)}</Badge>
              {result.streakBonusXp > 0 && (
                <span className="text-xs text-parchment/80">{t.streakBonus(result.streakBonusXp)}</span>
              )}
            </div>
          )}
          {/* Qalqon: berilganda ham, ishlatilganda ham sababi shu yerda tushuntiriladi */}
          {!isReview && (result.shieldUsed || result.shieldGranted) && (
            <p
              data-testid="shield-line"
              className="mt-4 inline-block rounded-sm border border-feruza/40 bg-feruza/10 px-4 py-2 text-sm font-semibold text-parchment"
            >
              {result.shieldUsed ? t.shieldKept : t.shieldGained}
            </p>
          )}
          {!isReview && !result.firstAttempt && !result.recordBeaten && (
            <p className="mt-6 max-sm:mt-3 inline-block rounded-sm border border-steel-2 bg-steel/60 px-4 py-2 font-display text-[10px] font-semibold uppercase tracking-[0.2em] text-dust">
              {scope !== "riddle" && result.bestBeforePct != null
                ? t.practiceHint(result.bestBeforePct)
                : t.practiceMode}
            </p>
          )}
        </Panel>

        {/* Xatolar bo'lsa — hoziroq takrorlash (XP siz); daftarda — «Yana» va chiqish */}
        {!isReview && onReviewNow && wrongIds.length > 0 && (
          <div className="flex justify-center">
            <Button
              variant="steel"
              size="md"
              className="min-h-[44px]"
              onClick={() => onReviewNow(wrongIds)}
            >
              {t.reviewNow}
            </Button>
          </div>
        )}
        {studyEnabled && (
          <div className="flex justify-center">
            <Button
              variant="steel"
              size="md"
              className="min-h-[44px]"
              onClick={() => {
                const deck = quizToDeck(questions, result.reviews, lang);
                saveQuizDeck(scope, deck);
                onStudy?.(deck);
              }}
            >
              {t.studyThese}
            </Button>
          </div>
        )}
        {isReview && (onReviewNow || onExit) && (
          <div className="flex flex-wrap justify-center gap-3">
            {onReviewNow && wrongIds.length > 0 && (
              <Button
                variant="zar"
                size="md"
                className="min-h-[44px]"
                onClick={() => onReviewNow(wrongIds)}
              >
                {t.reviewAgain}
              </Button>
            )}
            {onExit && (
              <Button variant="steel" size="md" className="min-h-[44px]" onClick={onExit}>
                {t.reviewBack}
              </Button>
            )}
          </div>
        )}

        {/* Keyingi qadam: qayta urinish, kartochkalar, ajdod bilan suhbat */}
        {!isReview && renderNext?.(result)}

        {/* Shaxsiy tavsiyalar (B07): joriy sinov havolasi chiqmaydi */}
        {!isReview && <NextSteps variant="result" limit={3} refreshKey={result} excludeHref={scopeHref(scope)} />}

        {/* Xatolar tahlili */}
        <div className="space-y-3">
          {result.reviews.map((r, i) => {
            const q = byId.get(r.questionId);
            if (!q) return null;
            return (
              <div
                key={r.questionId}
                className={`tt-reveal rounded-md border p-4 ${
                  r.correct
                    ? "border-feruza/45 bg-feruza/10"
                    : "border-qon/50 bg-qon/10"
                }`}
                style={{ animationDelay: `${i * 70}ms` }}
              >
                <p className="flex items-start gap-2.5 text-sm font-semibold text-marble">
                  <span
                    aria-hidden
                    className={`mt-0.5 shrink-0 ${r.correct ? "text-feruza-bright" : "text-[#e8a99f]"}`}
                  >
                    {r.correct ? "✔" : "✕"}
                  </span>
                  {quizQuestion(q, lang).question}
                </p>
                {r.chosenIndex === -1 && (
                  <p className="mt-2 inline-block rounded-sm border border-steel-2 bg-steel/70 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-dust">
                    {t.unanswered}
                  </p>
                )}
                {r.hintUsed && (
                  <p className="mt-2 inline-block rounded-sm border border-zar/30 bg-zar/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-zar/90">
                    {t.hintBadge}
                  </p>
                )}
                <p className="mt-2 text-sm text-dust">
                  {t.correctAnswer}{" "}
                  <b className="text-parchment">{quizQuestion(q, lang).options[r.correctIndex]}</b>
                </p>
                {quizExplanation(r, lang) && (
                  <p className="mt-1.5 text-sm italic leading-relaxed text-dust/85">
                    {quizExplanation(r, lang)}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  const q = questions[current];
  const shown = quizQuestion(q, lang);
  const answeredCount = chosen.filter((c) => c !== null).length;
  const unansweredCount = questions.length - answeredCount;
  // Nazoratda yuborish qaytarib bo'lmaydi — javobsiz savol bo'lmasa ham so'raladi
  const showConfirm = confirmFinish && (unansweredCount > 0 || isSealed);
  const timerRatio = timerSeconds ? secondsLeft / timerSeconds : 0;
  const urgent = secondsLeft <= 10;
  const review = reviews[current];
  const answered = instant && chosen[current] !== null;
  const hint = hints[current];

  /** «Maslahat»: javobdan oldin, bir marta; ochilgach savol XP da yarim hisoblanadi. */
  async function showHint() {
    if (hintLoading || answered || hint) return;
    const idx = current;
    setHintLoading(true);
    try {
      const h = await api<QuizHint>(`/api/quiz/hint/${questions[idx].id}`);
      // So'rov yo'lda ekan bola javob tanlab bo'lgan bo'lsa: javob «maslahatsiz» yuborilgan,
      // kech kelgan maslahat ko'rsatilmaydi va XP kamaytirilmaydi.
      if (askedRef.current.has(idx)) return;
      hintUsedRef.current[idx] = true;
      setHints((prev) => prev.map((x, i) => (i === idx ? h : x)));
    } catch (e) {
      // 404 — kartochkasiz savol; boshqa xato — aloqa: maslahat ishlatilgan hisoblanmaydi
      const missing = (e as { status?: number }).status === 404;
      setNoHint((prev) => prev.map((x, i) => (i === idx ? (missing ? "none" : "failed") : x)));
    } finally {
      setHintLoading(false);
    }
  }

  /** Javob tanlash: variantlar qulflanadi, tahlil effektda so'raladi; taymer to'xtaydi. */
  function pick(originalIndex: number) {
    if (answered) return;
    const next = [...chosen];
    next[current] = originalIndex;
    setChosen(next);
    if (instant && timerSeconds) setPaused(true);
  }

  function goNext() {
    setPaused(false);
    setCurrent((c) => Math.min(c + 1, questions.length - 1));
  }

  return (
    <div className="space-y-5">
      {/* Yuqori qator: qadamlar va qum soati. Telefonda (M8.2) yopishqoq — uzun savolda ham ko'rinadi */}
      <div className="flex items-center justify-between gap-4 max-md:sticky max-md:top-[var(--header-h,0px)] max-md:z-20 max-md:-my-1 max-md:transition-[top] max-md:duration-500 max-md:bg-obsidian/90 max-md:py-1 max-md:backdrop-blur-sm">
        <div className="flex items-center gap-1.5">
          {questions.map((_, i) => (
            <span
              key={i}
              className={`h-1 rounded-full transition-all duration-300 ${
                i === current
                  ? "w-7 bg-zar"
                  : reviews[i]
                    ? reviews[i]!.correct
                      ? "w-2.5 bg-feruza/70"
                      : "w-2.5 bg-qon/70"
                    : chosen[i] !== null
                      ? "w-2.5 bg-zar/45"
                      : "w-2.5 bg-steel-2"
              }`}
            />
          ))}
          <span className="ms-2.5 font-display text-[10px] font-semibold uppercase tracking-[0.2em] text-dust">
            {current + 1} / {questions.length}
          </span>
        </div>

        {timerSeconds ? (
          <div className="relative h-12 w-12 shrink-0">
            <svg viewBox="0 0 48 48" className="h-12 w-12 -rotate-90">
              <circle cx="24" cy="24" r="20" fill="none" stroke="#262f42" strokeWidth="3" />
              <circle
                cx="24"
                cy="24"
                r="20"
                fill="none"
                stroke={urgent ? "#9b2e22" : "#c8a247"}
                strokeWidth="3"
                strokeLinecap="round"
                strokeDasharray={2 * Math.PI * 20}
                strokeDashoffset={2 * Math.PI * 20 * (1 - timerRatio)}
                style={{ transition: "stroke-dashoffset 1s linear" }}
              />
            </svg>
            <span
              className={`absolute inset-0 flex items-center justify-center font-display text-xs font-bold ${
                urgent && !paused ? (lite ? "text-[#e8a99f]" : "animate-pulse text-[#e8a99f]") : "text-zar"
              }`}
            >
              {secondsLeft}
            </span>
          </div>
        ) : null}
      </div>
      {timerSeconds && paused ? (
        <p className="-mt-3 text-end text-[11px] text-dust" role="status">
          {t.timerPaused}
        </p>
      ) : null}

      {/* Savol va variantlar */}
      <div key={current} className="tt-reveal space-y-4">
        <p className="text-base font-semibold leading-relaxed text-marble sm:text-lg">
          {shown.question}
        </p>
        <div className="grid gap-2.5">
          {order[current].map((originalIndex, displayIndex) => {
            const opt = shown.options[originalIndex];
            const picked = chosen[current] === originalIndex;
            const showCorrect = !!review && review.correctIndex === originalIndex;
            const showWrong = !!review && picked && !review.correct;
            return (
              <motion.button
                key={originalIndex}
                whileTap={answered || lite ? undefined : { scale: 0.985 }}
                disabled={answered}
                onClick={() => pick(originalIndex)}
                className={`relative flex min-h-[44px] items-start gap-3 rounded-md border px-4 py-3.5 text-left text-sm transition-colors duration-200 ${
                  showCorrect
                    ? "border-feruza/60 bg-feruza/12 text-marble"
                    : showWrong
                      ? "border-qon/60 bg-qon/12 text-marble"
                      : picked
                        ? "border-zar/70 bg-zar/12 text-marble"
                        : answered
                          ? "border-steel-2 bg-steel/55 text-parchment opacity-70"
                          : "border-steel-2 bg-steel/55 text-parchment hover:border-zar/40"
                }`}
              >
                {picked && !review && <CornerFrame />}
                <span
                  className={`relative grid h-6 w-6 shrink-0 place-items-center rounded-sm border font-display text-[11px] font-bold ${
                    showCorrect
                      ? "border-feruza/60 bg-feruza/15 text-feruza-bright"
                      : showWrong
                        ? "border-qon/60 bg-qon/15 text-[#e8a99f]"
                        : picked
                          ? "border-zar/60 bg-zar/20 text-zar-bright"
                          : "border-steel-2 bg-obsidian/60 text-dust"
                  }`}
                >
                  {showCorrect ? "✔" : showWrong ? "✕" : String.fromCharCode(65 + displayIndex)}
                </span>
                <span className="relative leading-relaxed">{opt}</span>
              </motion.button>
            );
          })}
        </div>

        {/* Maslahat: javobdan oldin, QIYIN rejimda umuman yo'q */}
        {hintAllowed && !answered && !hint && !noHint[current] && (
          <Button
            variant="ghost"
            size="sm"
            className="min-h-[44px]"
            disabled={hintLoading}
            onClick={showHint}
          >
            {t.hint}
          </Button>
        )}
        {hintAllowed && noHint[current] && (
          <p className="text-xs text-dust" role="status">
            {noHint[current] === "none" ? t.noHint : t.hintFailed}
          </p>
        )}
        {hint && (
          <Panel tone="parchment" className="p-4">
            <p className="text-sm leading-relaxed text-[#2b2415]">
              {byLang(lang, hint.hintUz, hint.hintRu, hint.hintEn)}
            </p>
            <p className="mt-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5f4a12]">
              {t.hintCost}
            </p>
          </Panel>
        )}

        {review && (
          <QuestionFeedback
            review={review}
            shownOptions={shown.options}
            lang={lang}
            question={shown.question}
            onAskHero={onAskHero}
          />
        )}
      </div>

      {/* Navigatsiya: javoblar qayd etilgan — orqaga qaytish yo'q.
          Telefonda (M8.1) pastga yopishadi: izoh uzun bo'lsa ham «Keyingi» ko'rinib turadi */}
      <div
        className={`flex items-center gap-3 ${instant ? "justify-end" : "justify-between"} max-md:sticky max-md:bottom-[calc(var(--bottom-nav,0px)+0.5rem)] max-md:z-20 max-md:rounded-md max-md:border max-md:border-zar/25 max-md:bg-obsidian/95 max-md:p-2 max-md:shadow-[0_-10px_30px_-12px_rgba(0,0,0,0.9)] max-md:backdrop-blur-sm`}
      >
        {!instant && (
          <button
            disabled={current === 0}
            onClick={() => setCurrent((c) => c - 1)}
            className="min-h-[44px] font-display text-[11px] font-semibold uppercase tracking-[0.2em] text-dust transition-colors hover:text-marble disabled:opacity-35"
          >
            {t.prev}
          </button>
        )}
        {current < questions.length - 1 ? (
          <Button
            variant={answered ? "zar" : "steel"}
            size="sm"
            className="min-h-[44px]"
            onClick={goNext}
          >
            {t.next}
          </Button>
        ) : (
          <Button
            variant="zar"
            size="sm"
            className="min-h-[44px]"
            disabled={submitting || answeredCount === 0}
            onClick={() => (unansweredCount > 0 || isSealed ? setConfirmFinish(true) : submit(chosen))}
          >
            {submitting ? t.submitting : t.finish}
          </Button>
        )}
      </div>

      {/* Yuborish sinmadi (aloqa) — javoblar joyida, qayta yuborish mumkin */}
      {submitError && (
        <div role="alert">
          <Panel tone="hollow" className="tt-reveal space-y-4 p-5">
            <p className="text-sm text-[#e8a99f]">{t.submitFailed}</p>
            <Button
              variant="zar"
              size="sm"
              className="min-h-[44px]"
              disabled={submitting}
              onClick={() => submit(chosen)}
            >
              {submitting ? t.submitting : t.submitRetry}
            </Button>
          </Panel>
        </div>
      )}

      {/* Javobsiz savollar qolgan — yakunlashdan oldin ogohlantirish */}
      {showConfirm && (
        <div role="alert">
        <Panel tone="hollow" className="tt-reveal space-y-4 p-5">
          {unansweredCount > 0 && <p className="text-sm text-parchment">{t.unansweredLeft(unansweredCount)}</p>}
          {isSealed && <p className="text-sm font-semibold text-zar-bright">{t.sealedConfirm}</p>}
          <div className="flex flex-wrap gap-3">
            <Button
              variant="zar"
              size="sm"
              className="min-h-[44px]"
              disabled={submitting}
              onClick={() => submit(chosen)}
            >
              {submitting ? t.submitting : isSealed && unansweredCount === 0 ? t.sealedSend : t.finishAnyway}
            </Button>
            <Button
              variant="steel"
              size="sm"
              className="min-h-[44px]"
              onClick={() => {
                setConfirmFinish(false);
                const first = chosen.findIndex((c) => c === null);
                if (first >= 0) setCurrent(first);
              }}
            >
              {t.backToQuestions}
            </Button>
          </div>
        </Panel>
        </div>
      )}
    </div>
  );
}

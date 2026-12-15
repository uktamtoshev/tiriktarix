"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BotLevel, duelApi, DuelState, QueueState } from "@/lib/api";
import { NO_ERAS, NO_HEROES, useEras, useHeroes } from "@/lib/catalog";
import { eraEmoji } from "@/lib/eras";
import { useBackdropEra } from "@/lib/backdrop";
import { shuffled } from "@/lib/quiz";
import { nextAnswerStreak } from "@/lib/quizHints";
import { useLite } from "@/lib/lite";
import Badge from "@/components/ui/Badge";
import SectionTitle from "@/components/ui/SectionTitle";
import Panel from "@/components/ui/Panel";
import Button from "@/components/ui/Button";
import { useLang, useT } from "@/lib/lang";
import { useCountry } from "@/lib/country";
import { heroName } from "@/lib/heroes.ru";
import { eraName, quizQuestion } from "@/lib/content.ru";
import { matchesQuery } from "@/lib/search";
import WarriorFigure from "@/components/art/WarriorFigureLazy";

const TXT = {
  ru: {
    error: "Произошла ошибка",
    back: "Назад",
    overline: "Врата VII",
    title: "Дуэли",
    subtitle:
      "Двое игроков, одна минута. Соперник не видит твоих вопросов — виден только счёт. Тема у каждого своя.",
    ranked: "По рейтингу",
    play: "Играть",
    playHint:
      "Выбираешь тему и нажимаешь кнопку — сервер сам найдёт соперника, близкого тебе по силе. Победа поднимает рейтинг.",
    findOpponent: "Найти соперника",
    orWithFriend: "Или с другом — по коду",
    createRoom: "Открыть состязание",
    createRoomHint: "Получишь четырёхзначный код и скажешь его другу.",
    joinRoom: "Войти по коду",
    joinRoomHint: "Введёшь код, который назвал друг.",
    opponentRole: "Соперник",
    hostRole: "Приглашающий",
    player: "Игрок",
    duelCode: "Код состязания",
    yourName: "Твоё имя",
    yourTopic: "Твоя тема",
    topicHint: "Вопросы придут из этой темы. У соперника она может быть другой.",
    topicSearch: "Найти тему…",
    topicNone: "Такой темы нет",
    waiting: "Ожидание…",
    join: "Войти",
    getCode: "Получить код",
    searching: "Ищем соперника",
    yourRating: "Твой рейтинг",
    waitedAny: (sec: number) => `${sec} секунд · принимается любой соперник`,
    waitedWindow: (sec: number, tol: number) => `${sec} секунд · окно рейтинга ±${tol}`,
    searchHint:
      "Сначала ищется соперник, равный тебе по силе. Чем дольше ждёшь, тем шире круг — без соперника не останешься.",
    cancel: "Отмена",
    leaveDuel: "Выйти из состязания",
    seconds: (n: number) => `${n} секунд`,
    score: "счёт",
    waitingOpponent: "Ожидание…",
    opponentFound: "Соперник найден",
    opponentInfo: (rating: number | null, topic: string) => `Рейтинг ${rating} · тема ${topic}`,
    startsWhenReady: "Начнём, как только вы оба будете готовы…",
    friendJoinedHost:
      "Соперник присоединился. Как начнёшь, у вас обоих пойдёт отсчёт на одну минуту.",
    friendJoinedGuest: "Ты готов. Старт даёт хозяин комнаты.",
    tellCode: "Скажи этот код другу — он войдёт через «Войти по коду».",
    start: "Начать",
    waitingForOpponent: "Ждём соперника…",
    yourQuestion: "Твой вопрос",
    wrongHint: "За неверный ответ балл не даётся — вопрос просто меняется. Торопись!",
    streakBadge: (n: number) => (n >= 5 ? `🔥 ${n}!` : `${n} подряд!`),
    streakNote: "серия XP в дуэли не даёт",
    timeUp: "Время вышло",
    win: "Победа",
    loss: "Поражение",
    draw: "Ничья",
    rating: "Рейтинг",
    playAgain: "Ещё одно состязание",
    levelShort: "Ур.",
    advantage: "Преимущество: более высокий ранг и редкая экипировка",
    aiMode: "Тренировка",
    aiTitle: "Дуэль с Илвирсом",
    aiHint: "Илвирс всегда готов сразиться. Выбери сложность — результат не влияет на рейтинг.",
    aiStart: "Сразиться с Илвирсом",
    aiLevel: "Сложность",
    aiLevels: { OSON: "Лёгкий", ORTA: "Средний", QIYIN: "Сложный" } as Record<BotLevel, string>,
  },
  en: {
    error: "An error occurred",
    back: "Back",
    overline: "Gate VII",
    title: "Duels",
    subtitle:
      "Two players, one minute. Your opponent does not see your questions — only the score is visible. Each has their own topic.",
    ranked: "Ranked",
    play: "Play",
    playHint:
      "You pick a topic and press the button — the server finds an opponent close to you in strength. A win raises your rating.",
    findOpponent: "Find an opponent",
    orWithFriend: "Or with a friend — by code",
    createRoom: "Open a contest",
    createRoomHint: "You get a four-digit code and tell it to your friend.",
    joinRoom: "Join by code",
    joinRoomHint: "Enter the code your friend gave you.",
    opponentRole: "Opponent",
    hostRole: "Host",
    player: "Player",
    duelCode: "Contest code",
    yourName: "Your name",
    yourTopic: "Your topic",
    topicHint: "The questions come from this topic. Your opponent's may be different.",
    topicSearch: "Find a topic…",
    topicNone: "No such topic",
    waiting: "Waiting…",
    join: "Join",
    getCode: "Get a code",
    searching: "Looking for an opponent",
    yourRating: "Your rating",
    waitedAny: (sec: number) => `${sec} seconds · any opponent is accepted`,
    waitedWindow: (sec: number, tol: number) => `${sec} seconds · rating window ±${tol}`,
    searchHint:
      "First an opponent equal to you in strength is sought. The longer you wait, the wider the circle — you won't be left without an opponent.",
    cancel: "Cancel",
    leaveDuel: "Leave the contest",
    seconds: (n: number) => `${n} seconds`,
    score: "score",
    waitingOpponent: "Waiting…",
    opponentFound: "Opponent found",
    opponentInfo: (rating: number | null, topic: string) => `Rating ${rating} · topic ${topic}`,
    startsWhenReady: "We'll start as soon as you are both ready…",
    friendJoinedHost:
      "The opponent has joined. Once you start, a one-minute countdown begins for both of you.",
    friendJoinedGuest: "You are ready. The room's host gives the start.",
    tellCode: "Tell this code to your friend — they enter it through \"Join by code\".",
    start: "Start",
    waitingForOpponent: "Waiting for the opponent…",
    yourQuestion: "Your question",
    wrongHint: "A wrong answer gives no point — the question just changes. Hurry!",
    streakBadge: (n: number) => (n >= 5 ? `🔥 ${n}!` : `${n} in a row!`),
    streakNote: "a streak gives no XP in a duel",
    timeUp: "Time is up",
    win: "Victory",
    loss: "Defeat",
    draw: "Draw",
    rating: "Rating",
    playAgain: "Another contest",
    levelShort: "Lvl",
    advantage: "Advantage: a higher rank and rare gear",
    aiMode: "Practice",
    aiTitle: "A duel with Ilvirs",
    aiHint: "Ilvirs is always ready to fight. Pick a difficulty — the result does not affect your rating.",
    aiStart: "Fight Ilvirs",
    aiLevel: "Difficulty",
    aiLevels: { OSON: "Easy", ORTA: "Medium", QIYIN: "Hard" } as Record<BotLevel, string>,
  },
  uz: {
    error: "Xatolik yuz berdi",
    back: "Orqaga",
    overline: "Darvoza VII",
    title: "Bellashuv",
    subtitle:
      "Ikki o'yinchi, bir daqiqa. Raqibing savollaringni ko'rmaydi — faqat hisob ko'rinadi. Mavzu har kimda o'ziniki.",
    ranked: "Reyting bo'yicha",
    play: "O'ynash",
    playHint:
      "Mavzuni tanlaysan va tugmani bosasan — server senga kuching yaqin bo'lgan raqibni topadi. G'alaba reytingni ko'taradi.",
    findOpponent: "Raqib topish",
    orWithFriend: "Yoki do'sting bilan — kod orqali",
    createRoom: "Bellashuv ochish",
    createRoomHint: "To'rt xonali kod olasan va do'stingga aytasan.",
    joinRoom: "Kod bilan qo'shilish",
    joinRoomHint: "Do'sting aytgan kodni kiritasan.",
    opponentRole: "Raqib",
    hostRole: "Chaqiruvchi",
    player: "O'yinchi",
    duelCode: "Bellashuv kodi",
    yourName: "Isming",
    yourTopic: "Mavzung",
    topicHint: "Savollar shu mavzudan keladi. Raqibingniki boshqa bo'lishi mumkin.",
    topicSearch: "Mavzuni qidir…",
    topicNone: "Bunday mavzu yo'q",
    waiting: "Kutilmoqda…",
    join: "Qo'shilish",
    getCode: "Kod olish",
    searching: "Raqib qidirilmoqda",
    yourRating: "Sening reytinging",
    waitedAny: (sec: number) => `${sec} soniya · har qanday raqib qabul qilinadi`,
    waitedWindow: (sec: number, tol: number) => `${sec} soniya · ±${tol} reyting oynasi`,
    searchHint:
      "Avval kuching teng bo'lgan raqib qidiriladi. Kutish uzaygani sayin doira kengayadi — shunda ham raqibsiz qolmaysan.",
    cancel: "Bekor qilish",
    leaveDuel: "Bellashuvdan chiqish",
    seconds: (n: number) => `${n} soniya`,
    score: "hisob",
    waitingOpponent: "Kutilmoqda…",
    opponentFound: "Raqib topildi",
    opponentInfo: (rating: number | null, topic: string) => `Reytingi ${rating} · mavzusi ${topic}`,
    startsWhenReady: "Ikkalangiz tayyor bo'lishingiz bilan boshlanadi…",
    friendJoinedHost:
      "Raqibing qo'shildi. Boshlaganingda ikkalangizda ham bir daqiqa hisoblana boshlaydi.",
    friendJoinedGuest: "Sen tayyorsan. Startni xona egasi beradi.",
    tellCode: "Bu kodni do'stingga ayt — u «Kod bilan qo'shilish» orqali kiradi.",
    start: "Boshlash",
    waitingForOpponent: "Raqib kutilmoqda…",
    yourQuestion: "Sening savoling",
    wrongHint: "Xato javobda ball qo'shilmaydi — savol shunchaki almashadi. Shoshil!",
    streakBadge: (n: number) => (n >= 5 ? `🔥 ${n}!` : `${n} ketma-ket!`),
    streakNote: "seriya bellashuvda XP bermaydi",
    timeUp: "Vaqt tugadi",
    win: "G'alaba",
    loss: "Mag'lubiyat",
    draw: "Durang",
    rating: "Reyting",
    playAgain: "Yana bellashuv",
    levelShort: "Dar.",
    advantage: "Ustunlik: yuqori daraja va nodir jihoz",
    aiMode: "Mashq",
    aiTitle: "Ilvirs bilan jang",
    aiHint: "Ilvirs doim shay. Qiyinlikni tanla — natija reytingga ta'sir qilmaydi.",
    aiStart: "Ilvirs bilan bellash",
    aiLevel: "Qiyinlik",
    aiLevels: { OSON: "Oson", ORTA: "O'rta", QIYIN: "Qiyin" } as Record<BotLevel, string>,
  },
  uk: {
    error: "Сталася помилка",
    back: "Назад",
    overline: "Брама VII",
    title: "Дуелі",
    subtitle:
      "Двоє гравців, одна хвилина. Суперник не бачить твоїх питань — видно лише рахунок. Тема в кожного своя.",
    ranked: "За рейтингом",
    play: "Грати",
    playHint:
      "Обираєш тему й натискаєш кнопку — сервер сам знайде суперника, близького тобі за силою. Перемога піднімає рейтинг.",
    findOpponent: "Знайти суперника",
    orWithFriend: "Або з другом — за кодом",
    createRoom: "Відкрити дуель",
    createRoomHint: "Отримаєш чотиризначний код і скажеш його другові.",
    joinRoom: "Увійти за кодом",
    joinRoomHint: "Уведеш код, який назвав друг.",
    opponentRole: "Суперник",
    hostRole: "Запрошувач",
    player: "Гравець",
    duelCode: "Код дуелі",
    yourName: "Твоє ім'я",
    yourTopic: "Твоя тема",
    topicHint: "Питання прийдуть із цієї теми. У суперника вона може бути іншою.",
    topicSearch: "Знайти тему…",
    topicNone: "Такої теми немає",
    waiting: "Очікування…",
    join: "Увійти",
    getCode: "Отримати код",
    searching: "Шукаємо суперника",
    yourRating: "Твій рейтинг",
    waitedAny: (sec: number) => `${sec} секунд · приймається будь-який суперник`,
    waitedWindow: (sec: number, tol: number) => `${sec} секунд · вікно рейтингу ±${tol}`,
    searchHint:
      "Спершу шукається суперник, рівний тобі за силою. Що довше чекаєш, то ширше коло — без суперника не залишишся.",
    cancel: "Скасувати",
    leaveDuel: "Вийти з дуелі",
    seconds: (n: number) => `${n} секунд`,
    score: "рахунок",
    waitingOpponent: "Очікування…",
    opponentFound: "Суперника знайдено",
    opponentInfo: (rating: number | null, topic: string) => `Рейтинг ${rating} · тема ${topic}`,
    startsWhenReady: "Почнемо, щойно ви обидва будете готові…",
    friendJoinedHost:
      "Суперник приєднався. Щойно почнеш, у вас обох піде відлік на одну хвилину.",
    friendJoinedGuest: "Ти готовий. Старт дає господар кімнати.",
    tellCode: "Скажи цей код другові — він увійде через «Увійти за кодом».",
    start: "Почати",
    waitingForOpponent: "Чекаємо суперника…",
    yourQuestion: "Твоє питання",
    wrongHint: "За неправильну відповідь бал не дається — питання просто змінюється. Поспішай!",
    streakBadge: (n: number) => (n >= 5 ? `🔥 ${n}!` : `${n} поспіль!`),
    streakNote: "серія XP у дуелі не дає",
    timeUp: "Час вийшов",
    win: "Перемога",
    loss: "Поразка",
    draw: "Нічия",
    rating: "Рейтинг",
    playAgain: "Ще одна дуель",
    levelShort: "Рів.",
    advantage: "Перевага: вищий ранг і рідкісна екіпіровка",
    aiMode: "Тренування",
    aiTitle: "Дуель з Ілвірсом",
    aiHint: "Ілвірс завжди готовий до бою. Обери складність — результат не впливає на рейтинг.",
    aiStart: "Битися з Ілвірсом",
    aiLevel: "Складність",
    aiLevels: { OSON: "Легкий", ORTA: "Середній", QIYIN: "Складний" } as Record<BotLevel, string>,
  },
};


/**
 * Bellashuv — ikki o'yinchining bir daqiqalik bahsi.
 *
 * ASOSIY QOIDA. Raqib sening savolingni ko'rmaydi, sen ham uniki: savollar
 * serverda turadi va bu sahifaga faqat SENING joriy savoling keladi. Umumiy
 * bo'lgan yagona narsa — hisob va qolgan vaqt.
 *
 * IKKI YO'L.
 *   «O'ynash» — server reytingi yaqin raqibni o'zi topadi va o'yin ikkalasi
 *   ekranga kelishi bilan boshlanadi. Natija reytingga yoziladi.
 *   «Do'st bilan» — kod orqali: xona ochiladi, kod aytiladi. Reytingsiz.
 */

type Step = "mode" | "quick" | "searching" | "create" | "join" | "ai" | "room";

/** Mavzu tanlovi: davr yoki ajdod. `scope` serverdagi format bilan bir xil. */
type Topic = { scope: string; label: string; emoji: string };

const POLL_MS = 1000;

/** Ustunlik chizig'idagi «mening» ulushim (%) — hisob nolda bo'lsa teng bo'linadi. */
function powerShare(mine: number, other: number): number {
  const total = mine + other;
  return total === 0 ? 50 : (mine / total) * 100;
}

export default function DuelPage() {
  const t = useT(TXT);
  const { lang } = useLang();
  const lite = useLite();
  const { country } = useCountry();
  const [step, setStep] = useState<Step>("mode");
  // Ajdodlar va davrlar umumiy keshdan (lib/catalog.tsx)
  const heroes = useHeroes(country).data ?? NO_HEROES;
  const eras = useEras(country).data ?? NO_ERAS;
  const [nickname, setNickname] = useState("");
  const [topic, setTopic] = useState<Topic | null>(null);
  // Mavzu chiplarini toraytiruvchi qidiruv (≈130 ta chip)
  const [topicQuery, setTopicQuery] = useState("");
  // Fon: davr bo'yicha bellashuvda o'sha davr manzarasi (lib/backdrop.tsx)
  useBackdropEra(topic?.scope.startsWith("era:") ? topic.scope.slice(4) : null);
  const [codeInput, setCodeInput] = useState("");
  const [botLevel, setBotLevel] = useState<BotLevel>("ORTA");
  const [duel, setDuel] = useState<DuelState | null>(null);
  const [queue, setQueue] = useState<QueueState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [picked, setPicked] = useState<number | null>(null);
  /** Kim hozir zarba urdi — jangchi animatsiyasini shu tomonga qo'shamiz. */
  const [hitSide, setHitSide] = useState<"me" | "opponent" | null>(null);

  /**
   * Ketma-ket to'g'ri javoblar (faqat ko'rinish uchun — serverda XP yo'q). Duel kodiga
   * bog'langan: yangi bellashuvda eski seriya ko'rinmaydi.
   */
  const [streakState, setStreakState] = useState<{ code: string; n: number }>({ code: "", n: 0 });

  /** Javob yuborilayotgan payt kelgan poll javobi eskirgan bo'lishi mumkin. */
  const answering = useRef(false);
  /** Hisob oshganini payqash uchun — poll orasida qaysi tomon ball olganini bilamiz. */
  const prevScores = useRef({ me: 0, opponent: 0 });

  // Hisob oshganda — jangda zarba: shu tomon jangchisi "hujum" animatsiyasini,
  // raqibi esa "silkinish"ni ko'rsatadi. Bir soniyalik pollingga mos, chunki
  // hisob faqat server javobi bilan o'zgaradi.
  useEffect(() => {
    if (!duel) return;
    const meScore = duel.me.score;
    const oppScore = duel.opponent?.score ?? 0;
    if (meScore > prevScores.current.me) {
      setHitSide("me");
    } else if (oppScore > prevScores.current.opponent) {
      setHitSide("opponent");
    }
    prevScores.current = { me: meScore, opponent: oppScore };
  }, [duel]);

  useEffect(() => {
    if (!hitSide) return;
    const id = setTimeout(() => setHitSide(null), 650);
    return () => clearTimeout(id);
  }, [hitSide]);

  const topics: Topic[] = useMemo(
    () => [
      ...eras.map((e) => ({
        scope: `era:${e.code}`,
        label: eraName(e, lang),
        emoji: eraEmoji(e.code),
      })),
      ...heroes.map((h) => ({
        scope: `hero:${h.slug}`,
        label: heroName(h, lang),
        emoji: h.portraitEmoji,
      })),
    ],
    [eras, heroes, lang],
  );

  const labelOf = useCallback(
    (scope: string) => topics.find((item) => item.scope === scope)?.label ?? scope,
    [topics],
  );

  // Navbat: raqib topilishini kutamiz. Oyna kutish bilan kengayadi — shuning
  // uchun har so'rovda server yana juftlashga urinadi.
  useEffect(() => {
    if (step !== "searching") return;
    const id = setInterval(async () => {
      try {
        const q = await duelApi.queueState();
        setQueue(q);
        if (q.phase === "MATCHED" && q.code) {
          setDuel(await duelApi.state(q.code));
          setStep("room");
        }
      } catch {
        // tarmoq uzilsa — keyingi urinishda tiklanadi
      }
    }, POLL_MS);
    return () => clearInterval(id);
  }, [step]);

  // O'yin: hisob va qolgan vaqt shundan keladi
  useEffect(() => {
    if (!duel || duel.phase === "FINISHED") return;
    const code = duel.code;
    const id = setInterval(() => {
      if (answering.current) return;
      duelApi
        .state(code)
        .then((fresh) => {
          if (!answering.current) setDuel(fresh);
        })
        .catch(() => undefined);
    }, POLL_MS);
    return () => clearInterval(id);
  }, [duel]);

  async function run(action: () => Promise<DuelState>) {
    setBusy(true);
    setError(null);
    try {
      setDuel(await action());
      setStep("room");
    } catch (e) {
      setError(e instanceof Error ? e.message : t.error);
    } finally {
      setBusy(false);
    }
  }

  async function startSearch() {
    if (!topic) return;
    setBusy(true);
    setError(null);
    try {
      const q = await duelApi.enqueue(nickname, topic.scope);
      setQueue(q);
      if (q.phase === "MATCHED" && q.code) {
        setDuel(await duelApi.state(q.code));
        setStep("room");
      } else {
        setStep("searching");
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : t.error);
    } finally {
      setBusy(false);
    }
  }

  async function choose(displayIndex: number, originalIndex: number) {
    if (!duel?.question || answering.current) return;
    answering.current = true;
    setPicked(displayIndex);
    const code = duel.code;
    const scoreBefore = duel.me.score;
    try {
      const fresh = await duelApi.answer(code, duel.question.id, originalIndex);
      // Ball oshdi — to'g'ri javob, seriya davom etadi; aks holda uziladi
      setStreakState((prev) => ({
        code,
        n: nextAnswerStreak(scoreBefore, fresh.me.score, prev.code === code ? prev.n : 0),
      }));
      setDuel(fresh);
    } catch {
      // tarmoq uzilsa — keyingi poll holatni tiklaydi
    } finally {
      setPicked(null);
      answering.current = false;
    }
  }

  function reset() {
    if (duel) duelApi.leave(duel.code).catch(() => undefined);
    duelApi.dequeue().catch(() => undefined);
    setDuel(null);
    setQueue(null);
    setTopic(null);
    setCodeInput("");
    setTopicQuery("");
    setError(null);
    setStep("mode");
  }

  const streak = duel && streakState.code === duel.code ? streakState.n : 0;

  const backButton = (onClick: () => void, label: string = t.back) => (
    <button
      onClick={onClick}
      className="inline-flex min-h-[44px] items-center gap-2 font-display text-[11px] font-semibold uppercase tracking-[0.24em] text-dust transition-colors hover:text-zar"
    >
      <span aria-hidden>←</span> {label}
    </button>
  );

  // ============================ 1-bosqich: rejim ============================

  if (step === "mode") {
    return (
      <div className="space-y-10">
        <SectionTitle
          overline={t.overline}
          title={t.title}
          subtitle={t.subtitle}
        />

        {/* Asosiy yo'l: bir tugma — server raqibni o'zi topadi */}
        <Panel corners girih className="p-8 text-center sm:p-10">
          <p className="font-display text-[11px] font-semibold uppercase tracking-[0.3em] text-zar/90">
            {t.ranked}
          </p>
          <h2 className="mt-3 font-display text-2xl font-bold uppercase tracking-[0.05em] text-marble sm:text-3xl">
            {t.play}
          </h2>
          <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-dust">{t.playHint}</p>
          <div className="mt-7">
            <Button variant="zar" size="lg" onClick={() => setStep("quick")}>
              {t.findOpponent}
            </Button>
          </div>
        </Panel>

        {/* Mashq: Ilvirs bilan — raqib kutilmaydi, reyting o'zgarmaydi */}
        <Panel corners className="p-7 text-center sm:p-8">
          <p className="font-display text-[11px] font-semibold uppercase tracking-[0.3em] text-feruza-bright/90">
            {t.aiMode}
          </p>
          <h2 className="mt-3 font-display text-xl font-bold uppercase tracking-[0.05em] text-marble sm:text-2xl">
            🐆 {t.aiTitle}
          </h2>
          <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-dust">{t.aiHint}</p>
          <div className="mt-6">
            <Button variant="steel" onClick={() => setStep("ai")}>
              {t.aiStart}
            </Button>
          </div>
        </Panel>

        {/* Ikkinchi yo'l: tanish bilan, kod orqali */}
        <div>
          <p className="mb-4 text-center font-display text-[11px] font-semibold uppercase tracking-[0.3em] text-dust">
            {t.orWithFriend}
          </p>
          <div className="grid gap-5 sm:grid-cols-2">
            <button onClick={() => setStep("create")} className="text-left">
              <Panel corners className="h-full p-6 transition-colors hover:border-zar/50">
                <h3 className="font-display text-base font-bold uppercase tracking-[0.05em] text-marble">
                  {t.createRoom}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-dust">{t.createRoomHint}</p>
              </Panel>
            </button>
            <button onClick={() => setStep("join")} className="text-left">
              <Panel corners className="h-full p-6 transition-colors hover:border-zar/50">
                <h3 className="font-display text-base font-bold uppercase tracking-[0.05em] text-marble">
                  {t.joinRoom}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-dust">{t.joinRoomHint}</p>
              </Panel>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ======================= 2-bosqich: ism, kod, mavzu =======================

  if (step === "quick" || step === "create" || step === "join" || step === "ai") {
    const joining = step === "join";
    const quick = step === "quick";
    const ai = step === "ai";
    const ready = topic !== null && (!joining || codeInput.trim().length === 4);
    // scope (era:temuriylar / hero:amir-temur) — ruscha interfeysda ham lotincha qidirish imkonini beradi
    const shownTopics = topics.filter((item) => matchesQuery([item.label, item.scope.slice(item.scope.indexOf(":") + 1)], topicQuery));
    return (
      <div className="space-y-8">
        {backButton(() => {
          setStep("mode");
          setTopicQuery("");
          setError(null);
        })}

        <SectionTitle
          align="left"
          overline={ai ? t.aiMode : quick ? t.ranked : joining ? t.opponentRole : t.hostRole}
          title={ai ? t.aiTitle : quick ? t.findOpponent : joining ? t.joinRoom : t.createRoom}
        />

        <Panel corners className="space-y-6 p-6 sm:p-7">
          {joining && (
            <label className="block">
              <span className="font-display text-[11px] font-semibold uppercase tracking-[0.24em] text-zar/90">
                {t.duelCode}
              </span>
              <input
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value.replace(/\D/g, "").slice(0, 4))}
                inputMode="numeric"
                placeholder="0000"
                aria-label={t.duelCode}
                className="mt-2 w-full rounded-md border border-steel-2 bg-tun/60 px-4 py-3 text-center font-display text-2xl tracking-[0.5em] text-marble outline-none focus:border-zar/60"
              />
            </label>
          )}

          <label className="block">
            <span className="font-display text-[11px] font-semibold uppercase tracking-[0.24em] text-zar/90">
              {t.yourName}
            </span>
            <input
              value={nickname}
              onChange={(e) => setNickname(e.target.value.slice(0, 24))}
              placeholder={quick ? t.player : joining ? t.opponentRole : t.hostRole}
              aria-label={t.yourName}
              className="mt-2 w-full rounded-md border border-steel-2 bg-tun/60 px-4 py-3 text-sm text-marble outline-none focus:border-zar/60"
            />
          </label>

          <div>
            <span className="font-display text-[11px] font-semibold uppercase tracking-[0.24em] text-zar/90">
              {t.yourTopic}
            </span>
            <p className="mt-1 text-xs text-dust">{t.topicHint}</p>
            {/* text-base — iOS fokusda zoom qilmasligi uchun (≥16px) */}
            <input
              type="search"
              value={topicQuery}
              onChange={(e) => setTopicQuery(e.target.value)}
              placeholder={t.topicSearch}
              aria-label={t.topicSearch}
              autoComplete="off"
              className="mt-3 min-h-[44px] w-full rounded-md border border-steel-2 bg-tun/60 px-4 py-2.5 text-base text-marble outline-none placeholder:text-dust/60 focus:border-zar/60 sm:text-sm"
            />
            <div className="tt-no-scrollbar mt-3 max-h-64 overflow-y-auto pr-1">
              {shownTopics.length === 0 && <p className="text-xs text-dust">{t.topicNone}</p>}
              <div className="flex flex-wrap gap-2">
                {shownTopics.map((item) => (
                  <button
                    key={item.scope}
                    onClick={() => setTopic(item)}
                    aria-pressed={topic?.scope === item.scope}
                    className={`rounded-md border px-3 py-2 text-xs transition-colors ${
                      topic?.scope === item.scope
                        ? "border-zar/70 bg-zar/15 text-marble"
                        : "border-steel-2 text-dust hover:border-zar/40 hover:text-marble"
                    }`}
                  >
                    {item.emoji} {item.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {ai && (
            <div>
              <span className="font-display text-[11px] font-semibold uppercase tracking-[0.24em] text-zar/90">
                {t.aiLevel}
              </span>
              <div className="mt-3 flex flex-wrap gap-2">
                {(["OSON", "ORTA", "QIYIN"] as const).map((level) => (
                  <button
                    key={level}
                    onClick={() => setBotLevel(level)}
                    aria-pressed={botLevel === level}
                    className={`rounded-md border px-4 py-2 text-sm transition-colors ${
                      botLevel === level
                        ? "border-zar/70 bg-zar/15 text-marble"
                        : "border-steel-2 text-dust hover:border-zar/40 hover:text-marble"
                    }`}
                  >
                    {t.aiLevels[level]}
                  </button>
                ))}
              </div>
            </div>
          )}

          {error && <p className="text-sm text-[#e0a094]">{error}</p>}

          <Button
            variant="zar"
            disabled={!ready || busy}
            onClick={() =>
              quick
                ? startSearch()
                : run(() =>
                    ai
                      ? duelApi.bot(nickname, topic!.scope, botLevel)
                      : joining
                        ? duelApi.join(codeInput.trim(), nickname, topic!.scope)
                        : duelApi.create(nickname, topic!.scope),
                  )
            }
          >
            {busy ? t.waiting : ai ? t.aiStart : quick ? t.findOpponent : joining ? t.join : t.getCode}
          </Button>
        </Panel>
      </div>
    );
  }

  // ========================= 3-bosqich: raqib qidiruvi =========================

  if (step === "searching") {
    return (
      <div className="space-y-8">
        <SectionTitle align="left" overline={t.ranked} title={t.searching} />
        <Panel corners girih className="p-9 text-center sm:p-12">
          <p className="font-display text-[11px] font-semibold uppercase tracking-[0.3em] text-zar/90">
            {t.yourRating}
          </p>
          <p className="mt-3 font-display text-5xl font-bold tracking-[0.06em] text-marble sm:text-6xl">
            {queue?.rating ?? "—"}
          </p>

          {/* Qidiruv oynasi kengayib borishini ko'rsatamiz — kutish bekorga emas */}
          <div className="mx-auto mt-8 max-w-sm">
            <div className="h-1.5 overflow-hidden rounded-full bg-steel-2">
              <div
                className="h-full animate-pulse bg-[linear-gradient(90deg,#4fc7c2,#c8a247)] transition-[width] duration-1000 ease-linear"
                style={{ width: `${Math.min(100, ((queue?.waitedSeconds ?? 0) / 45) * 100)}%` }}
              />
            </div>
            <p className="mt-3 text-xs text-dust">
              {queue
                ? queue.waitedSeconds >= 45
                  ? t.waitedAny(queue.waitedSeconds)
                  : t.waitedWindow(queue.waitedSeconds, queue.toleranceNow)
                : "…"}
            </p>
          </div>

          <p className="mx-auto mt-6 max-w-md text-sm leading-relaxed text-dust">{t.searchHint}</p>

          <div className="mt-8">
            <Button
              variant="steel"
              onClick={() => {
                duelApi.dequeue().catch(() => undefined);
                setQueue(null);
                setTopicQuery("");
                setStep("mode");
              }}
            >
              {t.cancel}
            </Button>
          </div>
        </Panel>
      </div>
    );
  }

  // ============================ 4-bosqich: xona ============================

  if (!duel) return null;

  const waitingForOpponent = duel.phase === "WAITING";

  return (
    <div className="space-y-6">
      {backButton(reset, t.leaveDuel)}

      {/* Jang maydoni: ikki jangchi, ustunlik chizig'i va vaqt tasmasi */}
      {/* Telefonda raund paytida (M8 / 360×740): figuralarsiz ixcham tablo — savol va
          to'rtala javob aylantirmasdan bitta ekranga sig'adi */}
      <Panel corners girih className={`relative overflow-hidden p-5 sm:p-6 ${duel.phase === "RUNNING" ? "max-sm:p-3" : ""}`}>
        <div className="flex items-start justify-between gap-2 sm:gap-4">
          <Fighter
            name={duel.me.nickname}
            rating={duel.me.rating}
            topic={labelOf(duel.me.scope)}
            rankLevel={duel.me.rankLevel}
            rareEquipped={duel.me.rareEquipped}
            gender={duel.me.gender}
            archetype={duel.me.archetype}
            equipped={duel.me.equipped}
            score={duel.me.score}
            hit={hitSide === "me"}
            advantage={
              duel.opponent != null &&
              duel.me.rankLevel + duel.me.rareEquipped >
                duel.opponent.rankLevel + duel.opponent.rareEquipped
            }
            advantageLabel={t.advantage}
            levelLabel={t.levelShort}
            mine
            compact={duel.phase === "RUNNING"}
          />
          <Fighter
            name={duel.opponent?.nickname ?? t.waitingOpponent}
            rating={duel.opponent?.rating ?? null}
            topic={duel.opponent ? labelOf(duel.opponent.scope) : "—"}
            rankLevel={duel.opponent?.rankLevel ?? null}
            rareEquipped={duel.opponent?.rareEquipped ?? 0}
            gender={duel.opponent?.gender ?? null}
            archetype={duel.opponent?.archetype ?? null}
            equipped={duel.opponent?.equipped ?? {}}
            score={duel.opponent?.score ?? 0}
            hit={hitSide === "opponent"}
            advantage={
              duel.opponent != null &&
              duel.opponent.rankLevel + duel.opponent.rareEquipped >
                duel.me.rankLevel + duel.me.rareEquipped
            }
            advantageLabel={t.advantage}
            levelLabel={t.levelShort}
            compact={duel.phase === "RUNNING"}
          />
        </div>

        {/* Ustunlik chizig'i: ikki tomon hisobi ulushiga qarab o'rtadan siljiydi */}
        <div className={`mt-4 ${duel.phase === "RUNNING" ? "max-sm:mt-2" : ""}`}>
          <div className="flex items-center justify-center gap-3">
            <span className="relative font-display text-2xl font-bold tracking-[0.04em] text-zar sm:text-3xl">
              {duel.me.score}
              {/* Telefonda raund paytida figura yashirin — «+1» hisob ustida chiqadi */}
              {duel.phase === "RUNNING" && hitSide === "me" && (
                <span
                  key={duel.me.score}
                  aria-hidden
                  className="tt-dmg-float pointer-events-none absolute -top-3 left-1/2 text-base text-zar-bright sm:hidden"
                >
                  +1
                </span>
              )}
            </span>
            <span aria-hidden className="text-base text-dust sm:text-lg">
              ⚔️
            </span>
            <span className="relative font-display text-2xl font-bold tracking-[0.04em] text-feruza-bright sm:text-3xl">
              {duel.opponent?.score ?? 0}
              {duel.phase === "RUNNING" && hitSide === "opponent" && (
                <span
                  key={duel.opponent?.score ?? 0}
                  aria-hidden
                  className="tt-dmg-float pointer-events-none absolute -top-3 left-1/2 text-base text-feruza-bright sm:hidden"
                >
                  +1
                </span>
              )}
            </span>
          </div>
          <div className="relative mt-2 h-2.5 overflow-hidden rounded-full bg-steel-2">
            <div
              className="absolute inset-y-0 left-0 bg-[linear-gradient(90deg,#c8a247,#f3d98b)] transition-[width] duration-500 ease-out"
              style={{ width: `${powerShare(duel.me.score, duel.opponent?.score ?? 0)}%` }}
            />
            <div
              className="absolute inset-y-0 right-0 bg-[linear-gradient(270deg,#4fc7c2,#2f8f8a)] transition-[width] duration-500 ease-out"
              style={{ width: `${100 - powerShare(duel.me.score, duel.opponent?.score ?? 0)}%` }}
            />
          </div>
          <p className="mt-1.5 text-center font-display text-[10px] uppercase tracking-[0.3em] text-dust">
            {duel.phase === "RUNNING" ? t.seconds(duel.secondsLeft) : t.score}
          </p>
        </div>

        {duel.phase === "RUNNING" && (
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-steel-2">
            <div
              className="h-full bg-[linear-gradient(90deg,#f3d98b,#c8a247)] transition-[width] duration-1000 ease-linear"
              style={{ width: `${(duel.secondsLeft / 60) * 100}%` }}
            />
          </div>
        )}
      </Panel>

      {waitingForOpponent && duel.ranked && (
        <Panel corners girih className="p-9 text-center sm:p-11">
          <p className="font-display text-[11px] font-semibold uppercase tracking-[0.3em] text-zar/90">
            {t.opponentFound}
          </p>
          <h2 className="mt-3 font-display text-2xl font-bold uppercase tracking-[0.05em] text-marble">
            {duel.opponent?.nickname}
          </h2>
          <p className="mt-3 text-sm text-dust">
            {t.opponentInfo(
              duel.opponent?.rating ?? null,
              duel.opponent ? labelOf(duel.opponent.scope) : "—",
            )}
          </p>
          <p className="mt-5 text-sm text-dust">{t.startsWhenReady}</p>
        </Panel>
      )}

      {waitingForOpponent && !duel.ranked && (
        <Panel corners girih className="p-7 text-center sm:p-9">
          <p className="font-display text-[11px] font-semibold uppercase tracking-[0.3em] text-zar/90">
            {t.duelCode}
          </p>
          <p className="mt-3 font-display text-5xl font-bold tracking-[0.35em] text-marble sm:text-6xl">
            {duel.code}
          </p>
          <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-dust">
            {duel.opponent
              ? duel.host
                ? t.friendJoinedHost
                : t.friendJoinedGuest
              : t.tellCode}
          </p>
          {duel.host && (
            <div className="mt-6">
              <Button
                variant="zar"
                disabled={!duel.opponent || busy}
                onClick={() => run(() => duelApi.start(duel.code))}
              >
                {duel.opponent ? t.start : t.waitingForOpponent}
              </Button>
            </div>
          )}
        </Panel>
      )}

      {duel.phase === "RUNNING" && duel.question && (
        <Panel corners girih className="p-6 max-sm:p-4 sm:p-8">
          {streak >= 3 && (
            <div className="mb-3 flex flex-wrap items-center gap-2" aria-live="polite">
              {/* key — har yangi javobda nishon qayta "ko'tariladi" (lite rejimda animatsiyasiz) */}
              <span key={streak} className={lite ? "" : "tt-rise"}>
                <Badge tone="feruza">{t.streakBadge(streak)}</Badge>
              </span>
              <span className="text-[11px] text-dust">{t.streakNote}</span>
            </div>
          )}
          <p className="font-display text-[10px] font-semibold uppercase tracking-[0.3em] text-zar/90">
            {t.yourQuestion}
          </p>
          <h2 className="mt-3 text-lg leading-relaxed text-marble max-sm:mt-2 max-sm:leading-snug sm:text-xl">
            {quizQuestion(duel.question, lang).question}
          </h2>
          <Options
            question={{ id: duel.question.id, options: quizQuestion(duel.question, lang).options }}
            picked={picked}
            onPick={choose}
          />
          <p className="mt-5 text-center text-xs text-dust">{t.wrongHint}</p>
        </Panel>
      )}

      {duel.phase === "FINISHED" && (
        <Panel corners girih className="p-8 text-center sm:p-10">
          <p className="font-display text-[11px] font-semibold uppercase tracking-[0.3em] text-zar/90">
            {t.timeUp}
          </p>

          <div className="mx-auto mt-5 flex max-w-xs items-end justify-center gap-6 sm:max-w-sm">
            <div
              className={`transition-[filter,opacity] duration-700 ${
                duel.outcome === "LOSS"
                  ? "opacity-40 grayscale"
                  : duel.outcome === "WIN"
                    ? "drop-shadow-[0_0_20px_rgba(200,162,71,0.65)]"
                    : ""
              }`}
            >
              <WarriorFigure gender={duel.me.gender} archetype={duel.me.archetype} equipped={duel.me.equipped} size={92} />
            </div>
            {duel.opponent && (
              <div className="scale-x-[-1]">
                <div
                  className={`transition-[filter,opacity] duration-700 ${
                    duel.outcome === "WIN"
                      ? "opacity-40 grayscale"
                      : duel.outcome === "LOSS"
                        ? "drop-shadow-[0_0_20px_rgba(79,199,194,0.65)]"
                        : ""
                  }`}
                >
                  <WarriorFigure
                    gender={duel.opponent.gender}
                    archetype={duel.opponent.archetype}
                    equipped={duel.opponent.equipped}
                    size={92}
                  />
                </div>
              </div>
            )}
          </div>

          <h2
            className={`mt-4 font-display text-3xl font-bold uppercase tracking-[0.06em] sm:text-4xl ${
              duel.outcome === "WIN"
                ? "text-zar"
                : duel.outcome === "LOSS"
                  ? "text-[#e0a094]"
                  : "text-marble"
            }`}
          >
            {duel.outcome === "WIN" ? t.win : duel.outcome === "LOSS" ? t.loss : t.draw}
          </h2>
          <p className="mt-4 text-sm text-dust">
            {duel.me.nickname} {duel.me.score} : {duel.opponent?.score ?? 0}{" "}
            {duel.opponent?.nickname ?? "—"}
          </p>

          {duel.ranked && duel.ratingDelta !== null && (
            <div className="mx-auto mt-6 max-w-xs rounded-md border border-steel-2 px-5 py-4">
              <p className="font-display text-[10px] uppercase tracking-[0.3em] text-dust">{t.rating}</p>
              <p className="mt-2 font-display text-2xl font-bold text-marble">
                {duel.me.rating + duel.ratingDelta}{" "}
                <span className={duel.ratingDelta >= 0 ? "text-zar" : "text-[#e0a094]"}>
                  ({duel.ratingDelta >= 0 ? "+" : ""}
                  {duel.ratingDelta})
                </span>
              </p>
            </div>
          )}

          <div className="mt-7">
            <Button variant="steel" onClick={reset}>
              {t.playAgain}
            </Button>
          </div>
        </Panel>
      )}
    </div>
  );
}

/**
 * Jang maydonidagi bir jangchi: siluet + ism, reyting, mavzu, daraja va
 * nodir jihozlar. `hit` — shu tomon hozir zarba urganda (to'g'ri javob)
 * qisqa hujum animatsiyasi va uchib chiquvchi «+1» belgisini ko'rsatadi.
 * Raqib siluyeti oynadek aks ettiriladi — ikkalasi bir-biriga qarab turadi.
 */
function Fighter({
  name,
  rating,
  topic,
  rankLevel,
  rareEquipped = 0,
  gender,
  archetype,
  equipped,
  score,
  hit = false,
  advantage = false,
  advantageLabel,
  levelLabel,
  mine = false,
  compact = false,
}: {
  name: string;
  rating: number | null;
  topic: string;
  rankLevel: number | null;
  rareEquipped?: number;
  gender: "MALE" | "FEMALE" | null;
  archetype: string | null;
  equipped: Partial<Record<"HEAD" | "BODY" | "WEAPON" | "SHIELD" | "ACCESSORY", string>>;
  score: number;
  hit?: boolean;
  advantage?: boolean;
  advantageLabel: string;
  levelLabel: string;
  mine?: boolean;
  /** Raund paytida telefonda: figura va qo'shimcha qatorlar yashiriladi. */
  compact?: boolean;
}) {
  const phoneHidden = compact ? "max-sm:hidden" : "";
  const badge = advantage && (
    <span title={advantageLabel} aria-label={advantageLabel}>
      ⚔️
    </span>
  );
  return (
    <div className="flex min-w-0 flex-1 flex-col items-center gap-1 text-center">
      <div className={`relative ${hit ? "tt-lunge" : ""} ${phoneHidden}`}>
        <div className={mine ? "" : "scale-x-[-1]"}>
          <WarriorFigure gender={gender} archetype={archetype} equipped={equipped} size={76} />
        </div>
        {hit && (
          <span
            key={score}
            aria-hidden
            className="tt-dmg-float pointer-events-none absolute left-1/2 top-2 font-display text-lg font-bold text-zar-bright"
          >
            +1
          </span>
        )}
      </div>
      <p
        className={`flex items-center gap-1.5 truncate font-display text-[11px] font-semibold uppercase tracking-[0.2em] ${
          mine ? "text-zar" : "text-feruza-bright"
        }`}
      >
        {badge}
        <span className="max-w-[6.5rem] truncate sm:max-w-[9rem]">{name}</span>
      </p>
      <p className={`truncate text-[11px] text-dust ${phoneHidden}`}>
        {rating !== null && <span className="text-marble">{rating}</span>}
        {rating !== null && " · "}
        {topic}
      </p>
      {rankLevel !== null && (
        <p className={`truncate text-[10px] text-dust/70 ${phoneHidden}`}>
          {levelLabel} {rankLevel}
          {rareEquipped > 0 ? ` · 💎×${rareEquipped}` : ""}
        </p>
      )}
    </div>
  );
}

/**
 * Javob tugmalari. Variantlar ekranda aralashtiriladi, ammo serverga DOIM asl
 * indeks yuboriladi — `lib/quiz.ts` dagi qoida bilan bir xil.
 */
function Options({
  question,
  picked,
  onPick,
}: {
  question: { id: number; options: string[] };
  picked: number | null;
  onPick: (displayIndex: number, originalIndex: number) => void;
}) {
  // Har yangi savolda tartib qaytadan aralashadi
  const order = useMemo(
    () => shuffled(question.options.map((_, i) => i)),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- savol almashgandagina qayta aralashadi
    [question.id],
  );

  return (
    /* Telefonda (M8.3) 2×2: to'rtala javob bosh barmoq zonasida, aylantirmasdan */
    <div className="mt-6 grid grid-cols-2 gap-2.5 max-sm:mt-4 sm:gap-3">
      {order.map((originalIndex, displayIndex) => (
        <button
          key={originalIndex}
          onClick={() => onPick(displayIndex, originalIndex)}
          disabled={picked !== null}
          className={`min-h-[72px] rounded-md border px-3 py-3 text-left text-sm leading-snug transition-colors sm:min-h-[56px] sm:px-4 ${
            picked === displayIndex
              ? "border-zar/70 bg-zar/15 text-marble"
              : "border-steel-2 text-dust hover:border-zar/50 hover:text-marble disabled:opacity-60"
          }`}
        >
          {question.options[originalIndex]}
        </button>
      ))}
    </div>
  );
}

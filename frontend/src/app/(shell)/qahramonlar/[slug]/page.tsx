"use client";

import Link from "next/link";
import { use, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { heroYears } from "@/lib/eras";
import { useBackdropEraId } from "@/lib/backdrop";
import { api, API_URL, ChatAnswer, FactCard, getClientId, Hero, ProbeResult, QuizQuestion, tellMascot } from "@/lib/api";
import { rememberLast } from "@/lib/lastActivity";
import { clearTranscript, loadTranscript, saveTranscript, StoredMessage } from "@/lib/chatHistory";
import QuizRunner from "@/components/QuizRunner";
import QuizNextSteps from "@/components/QuizNextSteps";
import ProbeCard from "@/components/ProbeCard";
import Panel from "@/components/ui/Panel";
import SectionTitle from "@/components/ui/SectionTitle";
import Badge from "@/components/ui/Badge";
import Button, { ButtonLink } from "@/components/ui/Button";
import HeroMedallion, { MedallionAccent, portraitAlt, PortraitCaption } from "@/components/ui/HeroMedallion";
import FactDetail from "@/components/ui/FactDetail";
import { CornerFrame, Star } from "@/components/ui/Ornament";
import { useLang, useT } from "@/lib/lang";
import { NO_ERAS, useEras } from "@/lib/catalog";
import { useCountry } from "@/lib/country";
import { useMediaQuery } from "@/lib/viewport";
import BottomSheet from "@/components/ui/BottomSheet";
import { heroCard, heroSummary, portraitCaption } from "@/lib/heroes.ru";
import { factCard } from "@/lib/content.ru";

/*
  DIQQAT. Bu yerdagi yozuvlar interfeysga tegishli va tarjima qilinadi, LEKIN
  ovoz yo'llari — TTS va STT — DOIM o'zbekcha qoladi: `rec.lang = "uz-UZ"`,
  brauzer ovozi tanlovi (uz → tr → az → ru) va serverning `/api/voice/*`
  chaqiruvlari til tanlagichga bog'liq emas.

  Ajdodning javobi «RU» da ruscha KO'RSATILADI (V335) — lekin bu tarjima
  emas, bazadagi o'sha kartochkaning metodist tasdiqlagan ruscha fakti
  (`answerRu`); bo'lmasa o'zbekcha asl qoladi. Ovoz esa baribir `text`
  (o'zbekcha) dan o'qiladi — ajdod o'zbekcha gapiradi. Salomlashuv uchun
  bazada ruscha ustun yo'q, u ajdodning ruscha nomi va unvonidan tuziladi.
*/
/** Takliflar yig'ilgan holda nechta ko'rinadi. */
const SUGGESTIONS_FOLDED = 8;
/** Savol maydonining uzunlik chegarasi (input.maxLength bilan bir xil). */
const CHAT_MAX_LENGTH = 500;
/** Shu uzunlikdan boshlab hisoblagich ko'rinadi. */
const CHAT_COUNTER_FROM = 400;

const TXT = {
  ru: {
    browserVoice:
      "Предок сейчас говорит голосом браузера — когда его собственный голос будет готов, он сменится.",
    connectionLost: "Извините, связь прервалась. Попробуйте ещё раз.",
    clear: "Очистить беседу",
    restored: "Беседа восстановлена",
    loading: "Загрузка…",
    notFound: "Такой предок не найден",
    notFoundHint: "Ссылка могла устареть или имя написано с ошибкой.",
    quizFailed: "Вопросы не пришли. Попробуй чуть позже.",
    backToHall: "Зал предков",
    microQuiz: "Мини-тест",
    microQuizTitle: "Мини-тест — что ты запомнил из беседы?",
    microQuizShort: "Мини-тест",
    microQuizOpen: "Открыть мини-тест",
    microQuizHint: "У тебя есть одна минута.",
    microLesson: "Микро-урок",
    microLessonHint: "3 минуты: карточки и вопросы",
    probe: "Проверь меня",
    probeHint: "Предок спросит о том, что вы обсуждали",
    quizLocked: (n: number) => `Ответь ещё на ${n} ${n === 1 ? "вопрос" : "вопроса"}, чтобы открыть мини-тест`,
    chatXp: (n: number) => `+${n} XP за беседу`,
    suggestionsTitle: "О чём можно спросить",
    moreTopics: (n: number) => `Ещё ${n} тем…`,
    fewerTopics: "Свернуть",
    transcribing: "Голос превращается в текст…",
    askPlaceholder: (name: string) => `Напиши вопрос для «${name}»…`,
    stopRecording: "Остановить запись",
    askByVoice: "Задать вопрос голосом",
    send: "Отправить",
    sendAria: "Отправить",
    askAria: "Вопрос предку",
    heroDetails: "Подробнее ▾",
    heroCollapse: "Свернуть ▴",
    safety:
      "Не пиши свои личные данные (имя, адрес, телефон). Предок отвечает только на основе проверенных исторических фактов.",
    bioOverline: "Биография",
    chatTab: "Беседа",
    sectionsAria: "Разделы страницы",
    noFacts: "Для этого предка карточки фактов пока не собраны.",
    bioNote:
      "Биография собирается только из проверенных карточек фактов — под каждым абзацем указано, откуда он взят.",
    stopVoice: "Остановить озвучку",
    readAloud: "Прочитать вслух",
    stop: "Стоп",
    listen: "Слушать",
    greeting: (h: Hero) =>
      `Здравствуй, друг мой! Я — ${h.nameRu ?? h.nameUz}.${h.titleRu ? ` ${h.titleRu}.` : ""} Спроси меня о моей жизни, делах и времени!`,
  },
  en: {
    sectionsAria: "Page sections",
    chatTab: "Chat",
    microQuizOpen: "Open the mini-quiz",
    microQuizShort: "Mini-quiz",
    browserVoice:
      "The ancestor is speaking with the browser's voice for now — when their own voice is ready, it will change.",
    connectionLost: "Sorry, the connection dropped. Please try again.",
    clear: "Clear the chat",
    restored: "The chat is restored",
    loading: "Loading…",
    notFound: "No such ancestor found",
    notFoundHint: "The link may be outdated or the name is misspelled.",
    quizFailed: "The questions did not arrive. Try a little later.",
    backToHall: "Hall of ancestors",
    microQuiz: "Mini-quiz",
    microQuizTitle: "Mini-quiz — what did you remember from the chat?",
    microQuizHint: "You have one minute.",
    microLesson: "Micro-lesson",
    microLessonHint: "3 minutes: cards and questions",
    probe: "Test me",
    probeHint: "The ancestor will ask about what you discussed",
    quizLocked: (n: number) => `Ask ${n} more ${n === 1 ? "question" : "questions"} to unlock the mini-quiz`,
    chatXp: (n: number) => `+${n} XP for the chat`,
    suggestionsTitle: "What you can ask about",
    moreTopics: (n: number) => `${n} more topics…`,
    fewerTopics: "Collapse",
    transcribing: "Turning your voice into text…",
    askPlaceholder: (name: string) => `Write a question for "${name}"…`,
    stopRecording: "Stop recording",
    askByVoice: "Ask by voice",
    send: "Send",
    sendAria: "Send",
    askAria: "Question for the ancestor",
    heroDetails: "More ▾",
    heroCollapse: "Collapse ▴",
    safety:
      "Do not write your personal data (name, address, phone). The ancestor answers only on the basis of verified historical facts.",
    bioOverline: "Biography",
    noFacts: "Fact cards for this ancestor have not been collected yet.",
    bioNote:
      "The biography is built only from verified fact cards — under each paragraph it says where it comes from.",
    stopVoice: "Stop the voice",
    readAloud: "Read aloud",
    stop: "Stop",
    listen: "Listen",
    greeting: (h: Hero) =>
      h.greetingEn?.trim() ||
      `Hello, my friend! I am ${h.nameEn || h.nameUz}. Ask me about my life, my deeds and my time!`,
  },
  uz: {
    browserVoice:
      "Ajdod hozir brauzer ovozi bilan gapiryapti — o'z ovozi tayyor bo'lganda almashadi.",
    connectionLost: "Kechirasiz, aloqa uzildi. Yana urinib ko'ring.",
    clear: "Suhbatni tozalash",
    restored: "Suhbat tiklandi",
    loading: "Yuklanmoqda…",
    notFound: "Bunday ajdod topilmadi",
    notFoundHint: "Havola eskirgan yoki ism noto'g'ri yozilgan bo'lishi mumkin.",
    quizFailed: "Savollar kelmadi. Birozdan keyin yana urinib ko'r.",
    backToHall: "Ajdodlar zali",
    microQuiz: "Mikro-sinov",
    microQuizTitle: "Mikro-sinov — suhbatdan nimani esladingiz?",
    microQuizShort: "Mikro-sinov",
    microQuizOpen: "Mikro-sinovni ochish",
    microQuizHint: "Bir daqiqa vaqting bor.",
    microLesson: "Mikro-dars",
    microLessonHint: "3 daqiqa: kartalar va savollar",
    probe: "Meni sinab ko'r",
    probeHint: "Ajdod suhbatda aytganidan so'raydi",
    quizLocked: (n: number) => `Mikro-sinov ochilishi uchun yana ${n} ta savolga javob ber`,
    chatXp: (n: number) => `Suhbat uchun +${n} XP`,
    suggestionsTitle: "Nima haqida so'rash mumkin",
    moreTopics: (n: number) => `Yana ${n} ta mavzu…`,
    fewerTopics: "Yig'ish",
    transcribing: "Ovoz matnga aylantirilmoqda…",
    askPlaceholder: (name: string) => `${name}ga savol yozing…`,
    stopRecording: "Yozishni to'xtatish",
    askByVoice: "Savolni ovoz bilan berish",
    send: "Yuborish",
    sendAria: "Yuborish",
    askAria: "Ajdodga savol",
    heroDetails: "Batafsil ▾",
    heroCollapse: "Yig'ish ▴",
    safety:
      "Shaxsiy ma'lumotlaringizni (ism, manzil, telefon) yozmang. Ajdod faqat tasdiqlangan tarixiy faktlar asosida javob beradi.",
    bioOverline: "Tarjimai hol",
    chatTab: "Suhbat",
    sectionsAria: "Sahifa bo'limlari",
    noFacts: "Bu ajdod uchun hali fakt kartochkalari yig'ilmagan.",
    bioNote:
      "Tarjimai hol faqat tasdiqlangan fakt kartochkalaridan yig'iladi — har bir xatboshining ostida u qayerdan olingani turadi.",
    stopVoice: "Ovozni to'xtatish",
    readAloud: "Ovoz chiqarib o'qish",
    stop: "To'xtatish",
    listen: "Tinglash",
    greeting: (h: Hero) => h.greetingUz,
  },
  uk: {
    browserVoice:
      "Предок зараз говорить голосом браузера — коли його власний голос буде готовий, він зміниться.",
    connectionLost: "Вибачте, зв'язок урвався. Спробуйте ще раз.",
    clear: "Очистити бесіду",
    restored: "Бесіду відновлено",
    loading: "Завантаження…",
    notFound: "Такого предка не знайдено",
    notFoundHint: "Посилання могло застаріти або ім'я написано з помилкою.",
    quizFailed: "Питання не надійшли. Спробуй трохи пізніше.",
    backToHall: "Зала предків",
    microQuiz: "Міні-тест",
    microQuizTitle: "Міні-тест — що ти запам'ятав із бесіди?",
    microQuizShort: "Міні-тест",
    microQuizOpen: "Відкрити міні-тест",
    microQuizHint: "У тебе є одна хвилина.",
    microLesson: "Мікро-урок",
    microLessonHint: "3 хвилини: картки та питання",
    probe: "Перевір мене",
    probeHint: "Предок запитає про те, що ви обговорювали",
    quizLocked: (n: number) => `Дай відповідь ще на ${n} питання, щоб відкрити міні-тест`,
    chatXp: (n: number) => `+${n} XP за бесіду`,
    suggestionsTitle: "Про що можна запитати",
    moreTopics: (n: number) => `Ще ${n} тем…`,
    fewerTopics: "Згорнути",
    transcribing: "Голос перетворюється на текст…",
    askPlaceholder: (name: string) => `Напиши питання для «${name}»…`,
    stopRecording: "Зупинити запис",
    askByVoice: "Поставити питання голосом",
    send: "Надіслати",
    sendAria: "Надіслати",
    askAria: "Питання предку",
    heroDetails: "Докладніше ▾",
    heroCollapse: "Згорнути ▴",
    safety:
      "Не пиши свої особисті дані (ім'я, адресу, телефон). Предок відповідає лише на основі перевірених історичних фактів.",
    bioOverline: "Біографія",
    chatTab: "Бесіда",
    sectionsAria: "Розділи сторінки",
    noFacts: "Для цього предка картки фактів поки не зібрано.",
    bioNote:
      "Біографія збирається лише з перевірених карток фактів — під кожним абзацом указано, звідки він узятий.",
    stopVoice: "Зупинити озвучення",
    readAloud: "Прочитати вголос",
    stop: "Стоп",
    listen: "Слухати",
    greeting: (h: Hero) =>
      `Вітаю, друже! Я — ${h.nameRu ?? h.nameUz}.${h.titleRu ? ` ${h.titleRu}.` : ""} Запитай мене про моє життя, справи та час!`,
  },
};

type Message = {
  /** «probe» — «Meni sinab ko'r» kartochkasi: lentada turadi, suhbat tarixiga saqlanmaydi. */
  role: "user" | "hero" | "probe";
  /** Asl matn — ovoz shundan o'qiladi. */
  text: string;
  /** Ruscha matn (bazadagi ruscha fakt yoki rad javobi); yo'q bo'lsa `text` ko'rsatiladi. */
  textRu?: string | null;
  /** Inglizcha javob (LLM tarjimasi yoki qat'iy rad javobi); yo'q bo'lsa `text` ko'rsatiladi. */
  textEn?: string | null;
  /** Salomlashuv — matni tilga qarab render paytida tuziladi (`t.greeting`). */
  greeting?: boolean;
  source?: string | null;
  /** NONE — oddiy javob; NO_FACT/OFF_TOPIC — rad javobi, toshga o'yilgandek chiziladi. */
  refusal?: ChatAnswer["refusalType"];
  /** Aloqa uzilishi kabi vaqtinchalik xabar — suhbat tarixiga saqlanmaydi. */
  transient?: boolean;
};

/**
 * Brauzer nutq tanish moslamasi — TypeScript da standart tiplari yo'q
 * (Chrome/Safari kengaytmasi), shuning uchun kerakli qismini o'zimiz e'lon
 * qilamiz. Yangi npm bog'liqligi qo'shilmaydi.
 */
type SpeechRecognitionEventLike = {
  results: ArrayLike<ArrayLike<{ transcript: string }>>;
};

type SpeechRecognitionLike = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  start: () => void;
  stop: () => void;
};

const ACCENT_TEXT: Record<MedallionAccent, string> = {
  zar: "text-zar",
  feruza: "text-feruza-bright",
  nil: "text-[#9fb8e0]",
  qon: "text-[#e0a094]",
};

/**
 * Portret ostidagi qisqacha ma'lumot (V90). Matn bazada, komponentda emas —
 * uni metodist tahrirlaydi. Yozuv buzuq bo'lsa karta shunchaki chizilmaydi:
 * bitta ajdodning noto'g'ri JSON i butun sahifani yiqitmasligi kerak.
 */
type HeroSummary = { rows: { label: string; value: string }[]; source?: string };

function parseSummary(raw: string | null): HeroSummary | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as HeroSummary;
    return Array.isArray(parsed?.rows) && parsed.rows.length > 0 ? parsed : null;
  } catch {
    return null;
  }
}

/** «Meni sinab ko'r» da javob berilgan savollar soni — faqat shu tab uchun (sessionStorage). */
const PROBE_COUNT_KEY = (slug: string) => `tirik-sinov:${slug}`;

function loadProbeCount(slug: string): number {
  try {
    const n = Number(window.sessionStorage.getItem(PROBE_COUNT_KEY(slug)));
    return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
  } catch {
    return 0;
  }
}

function saveProbeCount(slug: string, n: number): void {
  try {
    if (n > 0) window.sessionStorage.setItem(PROBE_COUNT_KEY(slug), String(n));
    else window.sessionStorage.removeItem(PROBE_COUNT_KEY(slug));
  } catch {
    // Storage yopiq — son faqat shu sahifa ochiq turguncha saqlanadi
  }
}

/**
 * «Meni sinab ko'r» tugmasi tagidagi izoh: tooltip (title) sensorli ekranda va ekran
 * o'quvchida ishlamaydi, shuning uchun matn ko'rinib turadi (yoki, joy tor bo'lsa, faqat
 * aria-describedby orqali o'qiladi). Mikro-sinov hali yopiq bo'lsa, nima kerakligi yoziladi.
 */
function ProbeHint({
  id,
  hint,
  locked,
  srOnly = false,
}: {
  id: string;
  hint: string;
  locked: string | null;
  srOnly?: boolean;
}) {
  return (
    <p id={id} className={srOnly ? "sr-only" : "text-center text-[11px] leading-snug text-parchment/85"}>
      {hint}
      {locked ? ` · ${locked}` : ""}
    </p>
  );
}

export default function HeroChatPage({ params }: { params: Promise<{ slug: string }> }) {
  const t = useT(TXT);
  const { lang } = useLang();
  const { slug } = use(params);
  const [hero, setHero] = useState<Hero | null>(null);
  /* Ajdod topilmasa (eski havola, noto'g'ri slug) — «Yuklanmoqda…» abadiy turmasin */
  const [notFound, setNotFound] = useState(false);
  // Fon: ajdodning davri manzarasi (lib/backdrop.tsx)
  useBackdropEraId(hero?.eraId ?? null);
  /** Tarjimai hol bo'limi shu kartochkalardan yig'iladi — boshqa manba yo'q. */
  const [facts, setFacts] = useState<FactCard[]>([]);
  /** Taklif mavzulari ikki tilda — tugma tanlangan tilda ko'rsatiladi va shu matnni yuboradi. */
  const [suggestions, setSuggestions] = useState<{ uz: string; ru: string | null; en: string | null }[]>([]);
  /*
    Takliflar: avval 8 tasi, «yana» bosilsa — hammasi. Ilgari faqat 6 tasi
    ko'rinardi va bola qolgan 10–20 mavzu borligini bilmasdi.
  */
  const [allSuggestions, setAllSuggestions] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  /* Suhbat sessionStorage dan tiklandimi — yuqorida tinch yozuv chiqadi */
  const [restored, setRestored] = useState(false);
  /* Qaysi ajdodning suhbati hozir `messages` da: ajdod almashganda eski
     xabarlar yangi ajdodning kaliti ostiga yozilib ketmasin */
  const loadedSlugRef = useRef<string | null>(null);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [quiz, setQuiz] = useState<QuizQuestion[] | null>(null);
  /* M7.5: telefonda mikro-sinov pastki varaqda — chat maydoni bilan to'qnashmaydi */
  const phone = useMediaQuery("(max-width: 767px)");
  const [quizSheet, setQuizSheet] = useState(false);
  /* «Meni sinab ko'r» (B19): javob berilgan savollar soni va ochiq (javobsiz) savol bor-yo'qligi.
     Soni sessionStorage da — sahifa yangilansa «Mikro-sinov» yo'qolmasin. */
  const [probes, setProbes] = useState(0);
  const [probeOpen, setProbeOpen] = useState(false);
  /* Har yangi urinishda oshadi: QuizRunner kaliti o'zgarib, holati tozalansin */
  const [quizAttempt, setQuizAttempt] = useState(0);
  // Davrlar — «keyingi qadam» blokidagi «shu davr» havolasi uchun; yiqilsa blok shunchaki davrsiz qoladi
  // Davrlar umumiy keshdan (lib/catalog.tsx): ajdodlar orasida o'tganda qayta so'ralmaydi
  const { country } = useCountry();
  const eras = useEras(country).data ?? NO_ERAS;
  /* Telefonda ajdod kartasi bir qatorga yig'iladi (medalyon + ism + yillar);
     bosilganda to'liq karta ochiladi. lg+ da karta doim ochiq. */
  const [heroCardOpen, setHeroCardOpen] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const chatInputRef = useRef<HTMLInputElement>(null);

  // ===== Ajdod ovozi (TTS/STT) — server qaysi ajdodlarga ruxsat berganini aytadi =====
  const [voice, setVoice] = useState({ tts: false, stt: false });
  const [speakingIdx, setSpeakingIdx] = useState<number | null>(null);
  const [recording, setRecording] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const browserTextRef = useRef("");

  // Medalyon rangi bazadan (V102). Ajdod hali yuklanmagan bo'lsa — standart «zar».
  const accent: MedallionAccent = hero?.accent ?? "zar";

  useEffect(() => {
    loadedSlugRef.current = null;
    api<Hero>(`/api/heroes/${slug}`)
      .then((h) => {
        setHero(h);
        setNotFound(false);
        // Salomlashuv doim birinchi; saqlangan suhbat bo'lsa — uning ustiga tiklanadi
        const greeting: Message = { role: "hero", text: h.greetingUz, greeting: true };
        const saved = loadTranscript(slug);
        if (saved && saved.length > 1) {
          setMessages(saved[0].greeting ? saved : [greeting, ...saved]);
          setRestored(true);
        } else {
          setMessages([greeting]);
          setRestored(false);
        }
        loadedSlugRef.current = slug;
        setProbes(loadProbeCount(slug));
        setProbeOpen(false);
        // Bosh sahifadagi «Davom etish» kartasi shu ajdodga qaytaradi
        rememberLast({
          kind: "hero",
          href: `/qahramonlar/${slug}`,
          labelUz: h.nameUz,
          labelRu: h.nameRu ?? null,
        });
      })
      .catch(() => setNotFound(true));
    api<FactCard[]>(`/api/library/factcards?heroSlug=${slug}`)
      .then((cards) => {
        setFacts(cards);
        setSuggestions(cards.map((c) => ({ uz: c.topicUz, ru: c.topicRu ?? null, en: c.topicEn ?? null })));
      })
      .catch(() => {
        setFacts([]);
        setSuggestions([]);
      });
    // Ajdod ro'yxatda bo'lsa yetarli: server ovozi ishlamasa ham, brauzer
    // o'qiydi va tinglaydi — bola uchun jimlik buzilgan mahsulotdek ko'rinadi.
    api<{ tts: boolean; stt: boolean; heroes: string[] }>(`/api/voice/status?hero=${slug}`)
      .then((s) => {
        // «*» — hamma ajdodlar uchun ovoz yoqilgan
        const enabled = s.heroes.includes("*") || s.heroes.includes(slug);
        const canListen =
          typeof window !== "undefined" &&
          ("SpeechRecognition" in window || "webkitSpeechRecognition" in window);
        // s.tts — aynan shu ajdodning jinsi uchun ovoz ulanganmi (V321):
        // erkak ovozi ulanmaguncha erkak ajdodlarda «Eshitish» chiqmaydi
        setVoice({ tts: enabled && s.tts, stt: enabled && (s.stt || canListen) });
      })
      .catch(() => setVoice({ tts: false, stt: false }));
  }, [slug]);

  // Sahifadan chiqishda ovoz to'xtaydi
  useEffect(() => {
    return () => {
      audioRef.current?.pause();
      window.speechSynthesis?.cancel();
      recorderRef.current?.stop();
    };
  }, []);

  const voiceDownNotified = useRef(false);

  /**
   * Brauzerning o'z ovozi — zaxira yo'l.
   *
   * Server TTS si ishlamay qolsa (tunnel uxlab qolgan, kalit almashgan),
   * ajdod baribir gapirishi kerak: bola uchun jimlik — buzilgan mahsulot.
   * O'zbekcha ovoz odatda tizimda bo'lmaydi, shuning uchun eng yaqin
   * talaffuzli ovoz tanlanadi: uz → tr → az → ru → birinchi mavjud.
   */
  function speakWithBrowser(text: string, idx: number): boolean {
    if (typeof window === "undefined" || !window.speechSynthesis) return false;
    const synth = window.speechSynthesis;
    synth.cancel();

    const start = () => {
      const utter = new SpeechSynthesisUtterance(text);
      const voices = synth.getVoices();
      const pick = (prefix: string) => voices.find((v) => v.lang.toLowerCase().startsWith(prefix));
      const chosen = pick("uz") ?? pick("tr") ?? pick("az") ?? pick("ru") ?? voices[0];
      if (chosen) {
        utter.voice = chosen;
        utter.lang = chosen.lang;
      }
      // Sohibqiron ohangi: sekinroq va pastroq — bola matnni ulgurib eshitadi
      utter.rate = 0.92;
      utter.pitch = 0.9;
      utter.onend = () => setSpeakingIdx((cur) => (cur === idx ? null : cur));
      utter.onerror = () => setSpeakingIdx((cur) => (cur === idx ? null : cur));
      synth.speak(utter);
    };

    // Chrome ovozlar ro'yxatini keyinroq yuklaydi: bo'sh bo'lsa, `voiceschanged`
    // ni kutamiz, aks holda ovoz tanlanmay qoladi.
    if (synth.getVoices().length === 0) {
      synth.addEventListener("voiceschanged", start, { once: true });
      // Hodisa kelmasa ham jim qolmaymiz — standart ovoz bilan o'qiymiz
      window.setTimeout(() => {
        if (!synth.speaking && !synth.pending) start();
      }, 300);
    } else {
      start();
    }
    return true;
  }

  /** Ajdod javobini ovoz chiqarib o'qish. Qayta bosish — to'xtatish. */
  async function speak(text: string, idx: number) {
    const stopAll = () => {
      audioRef.current?.pause();
      window.speechSynthesis?.cancel();
    };
    if (speakingIdx === idx) {
      stopAll();
      setSpeakingIdx(null);
      return;
    }
    stopAll();
    setSpeakingIdx(idx);
    try {
      const res = await fetch(`${API_URL}/api/voice/tts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ heroSlug: slug, text }),
      });
      if (!res.ok) throw new Error(String(res.status));
      const url = URL.createObjectURL(await res.blob());
      const audio = new Audio(url);
      audioRef.current = audio;
      audio.onended = () => {
        setSpeakingIdx((cur) => (cur === idx ? null : cur));
        URL.revokeObjectURL(url);
      };
      audio.onpause = () => setSpeakingIdx((cur) => (cur === idx ? null : cur));
      await audio.play();
    } catch {
      // Server ovozi yo'q — brauzer ovozi bilan gapiramiz
      if (speakWithBrowser(text, idx)) {
        if (!voiceDownNotified.current) {
          voiceDownNotified.current = true;
          tellMascot("happy", t.browserVoice);
        }
        return;
      }
      setSpeakingIdx(null);
    }
  }

  /**
   * Savolni ovoz bilan berish: bir bosishda yozish, ikkinchisida to'xtatish.
   *
   * Ikki yo'l BIR VAQTDA ishlaydi: audio serverdagi STT ga yuboriladi va
   * shu bilan birga brauzerning o'z tanish moslamasi tinglaydi. Natija
   * serverdan kelsa — o'sha olinadi (u o'zbek tiliga sozlangan), kelmasa
   * brauzer matni ishlatiladi. Shunda bola qayta gapirishga majbur bo'lmaydi.
   */
  async function toggleRecording() {
    if (recording) {
      recorderRef.current?.stop();
      recognitionRef.current?.stop();
      return;
    }
    // Brauzer tanish moslamasi (Chrome/Safari) — zaxira matn shu yerda yig'iladi
    browserTextRef.current = "";
    const SR = (window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    });
    const Recognition = SR.SpeechRecognition ?? SR.webkitSpeechRecognition;
    if (Recognition) {
      try {
        const rec = new Recognition();
        rec.lang = "uz-UZ";
        rec.interimResults = false;
        rec.continuous = true;
        rec.onresult = (e: SpeechRecognitionEventLike) => {
          let out = "";
          for (let i = 0; i < e.results.length; i++) out += e.results[i][0].transcript + " ";
          browserTextRef.current = out.trim();
        };
        rec.start();
        recognitionRef.current = rec;
      } catch {
        recognitionRef.current = null;
      }
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      recorderRef.current = recorder;
      chunksRef.current = [];
      recorder.ondataavailable = (e) => chunksRef.current.push(e.data);
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        recognitionRef.current?.stop();
        setRecording(false);
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "audio/webm" });
        if (blob.size === 0) return;
        setTranscribing(true);
        try {
          const form = new FormData();
          form.append("audio", blob, "savol.webm");
          const res = await fetch(`${API_URL}/api/voice/stt?heroSlug=${slug}`, {
            method: "POST",
            body: form,
          });
          if (!res.ok) throw new Error(String(res.status));
          const data = (await res.json()) as { text: string };
          if (data.text) {
            setInput(data.text);
            return;
          }
          throw new Error("bo'sh");
        } catch {
          // Server javob bermadi — brauzer tanigan matnni qo'yamiz
          const fallback = browserTextRef.current.trim();
          if (fallback) setInput(fallback);
        } finally {
          setTranscribing(false);
        }
      };
      recorder.start();
      setRecording(true);
    } catch {
      recognitionRef.current?.stop();
      setRecording(false);
    }
  }

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages, quiz]);

  /* Sahifa suhbat rejimida: globals.css telefonda maskotni kiritish maydoni
     ustiga ko'taradi va kichraytiradi — «Yuborish» tugmasini yopmasin. */
  useEffect(() => {
    document.documentElement.setAttribute("data-chat", "");
    return () => document.documentElement.removeAttribute("data-chat");
  }, []);

  /* Kompyuterda maydon darrov fokus oladi. Telefonda emas: klaviatura o'zi
     ochilib, ekranning yarmini yopib qo'yadi (istisno — `?focus=1`). */
  const heroReady = hero !== null;
  useEffect(() => {
    if (!heroReady) return;
    const wide =
      typeof window.matchMedia === "function" && window.matchMedia("(min-width: 1024px)").matches;
    const forced = new URLSearchParams(window.location.search).get("focus") === "1";
    if (wide || forced) chatInputRef.current?.focus({ preventScroll: true });
  }, [heroReady]);

  /* O'qituvchi topshirig'i (QUIZ_HERO) «?mini=1» bilan olib keladi: mini-test darrov
     boshlanadi (aks holda «Mini-test» tugmasi 2 ta javobdan keyingina chiqadi va bola
     testni topolmaydi). Manzildan o'qiladi, bir marta. */
  const miniHandled = useRef(false);
  useEffect(() => {
    if (!heroReady || miniHandled.current) return;
    miniHandled.current = true;
    if (new URLSearchParams(window.location.search).get("mini") === "1") {
      Promise.resolve().then(() => startQuiz());
    }
    // startQuiz har chizishda yangi — bir martalik ishga tushirish uchun kerak emas
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [heroReady]);

  /* Testdagi «Ajdoddan so'rash» (B22) «?savol=...» bilan olib keladi: savol kiritish
     maydoniga tushadi, LEKIN avtomatik yuborilmaydi — bola o'zgartirib yoki shundayligicha
     yuboradi. Manzildan bir marta o'qiladi. */
  const askHandled = useRef(false);
  useEffect(() => {
    if (!heroReady || askHandled.current) return;
    askHandled.current = true;
    const asked = new URLSearchParams(window.location.search).get("savol");
    if (asked && asked.trim()) {
      Promise.resolve().then(() => {
        setInput(asked.slice(0, CHAT_MAX_LENGTH));
        chatInputRef.current?.focus({ preventScroll: false });
      });
    }
  }, [heroReady]);

  /** Mini-testdan «Ajdoddan so'rash»: shu sahifada savolni maydonga qo'yadi (yubormaydi). */
  function prefillQuestion(question: string) {
    setInput(question.slice(0, CHAT_MAX_LENGTH));
    const el = chatInputRef.current;
    el?.scrollIntoView({ behavior: "smooth", block: "center" });
    el?.focus({ preventScroll: true });
  }

  // Suhbat o'zgarganda saqlanadi (yuklanish tugamaguncha — yo'q)
  useEffect(() => {
    if (loadedSlugRef.current !== slug) return;
    // «Meni sinab ko'r» kartochkalari tarixga yozilmaydi (ularning holati serverda)
    const chat = messages.filter((m) => m.role !== "probe") as StoredMessage[];
    if (chat.length > 1) saveTranscript(slug, chat);
  }, [slug, messages]);

  /** «Suhbatni tozalash»: tarix va mini-sinov boshidan boshlanadi. */
  function clearChat() {
    audioRef.current?.pause();
    window.speechSynthesis?.cancel();
    setSpeakingIdx(null);
    clearTranscript(slug);
    setRestored(false);
    setQuiz(null);
    setProbes(0);
    setProbeOpen(false);
    saveProbeCount(slug, 0);
    setMessages((m) => m.filter((x) => x.greeting).slice(0, 1));
  }

  async function send(question: string) {
    const text = question.trim();
    if (!text || sending) return;
    setInput("");
    setSending(true);
    // Ajdod javobining kelgusi o'rni — avto-o'qish uchun (yuborish ketma-ket,
    // shuning uchun uzunlikni oldindan bilish xavfsiz)
    const heroIndex = messages.length + 1;
    setMessages((m) => [...m, { role: "user", text }]);
    try {
      const answer = await api<ChatAnswer>(`/api/chat/${slug}`, {
        method: "POST",
        body: JSON.stringify({ clientId: getClientId(), question: text, lang }),
      });
      setMessages((m) => [
        ...m,
        {
          role: "hero",
          text: answer.answerUz,
          textRu: answer.answerRu,
          textEn: answer.answerEn,
          source: answer.source,
          refusal: answer.refusalType,
        },
      ]);
      // Suhbat uchun XP (kuniga ajdod bilan bir marta): hisob va seriya yangilansin
      if (answer.xpEarned > 0) {
        window.dispatchEvent(new Event("tirik-xp"));
        tellMascot("happy", t.chatXp(answer.xpEarned));
      }
      // Ajdod javobni O'ZI o'qib beradi (bola allaqachon sahifa bilan
      // ishlagani uchun brauzer avto-ovozga ruxsat beradi)
      if (voice.tts) {
        speak(answer.answerUz, heroIndex);
      }
    } catch {
      setMessages((m) => [
        ...m,
        { role: "hero", text: t.connectionLost, transient: true },
      ]);
    } finally {
      setSending(false);
    }
  }

  /** «Meni sinab ko'r»: lentaga yangi tekshiruv kartochkasi qo'shiladi (savolni kartochkaning o'zi so'raydi). */
  function openProbe() {
    if (probeOpen) return;
    setProbeOpen(true);
    setMessages((m) => [...m, { role: "probe", text: "" }]);
  }

  function probeDone(r: ProbeResult) {
    setProbeOpen(false);
    setProbes(r.answered);
    saveProbeCount(slug, r.answered);
  }

  async function startQuiz() {
    // Telefonda varaq darhol ochiladi (ichida «Yuklanmoqda…») — bosish javobsiz qolmasin
    setQuizSheet(true);
    try {
      // clientId bilan: savollar suhbatda muhokama qilingan kartochkalardan tuziladi (B19)
      const questions = await api<QuizQuestion[]>(
        `/api/quiz/hero/${slug}?clientId=${encodeURIComponent(getClientId())}`,
      );
      setQuiz(questions);
      setQuizAttempt((n) => n + 1);
    } catch {
      setQuizSheet(false);
      tellMascot("sad", t.quizFailed);
    }
  }

  if (!hero && notFound) {
    return (
      <Panel tone="hollow" className="space-y-4 p-8 text-center">
        <h1 className="font-display text-xl font-bold uppercase tracking-[0.08em] text-marble">
          {t.notFound}
        </h1>
        <p className="text-sm text-dust">{t.notFoundHint}</p>
        <ButtonLink href="/qahramonlar" variant="zar" size="sm" className="min-h-[44px]">
          <span aria-hidden>←</span> {t.backToHall}
        </ButtonLink>
      </Panel>
    );
  }

  if (!hero) {
    return (
      <p className="py-20 text-center font-display text-sm uppercase tracking-[0.3em] text-dust">
        {t.loading}
      </p>
    );
  }

  // Ajdod kamida bitta FAKTIK (kartochkadan) javob bergan — shundan keyin so'rash mumkin
  const hasFactReply = messages.some((m) => m.role === "hero" && m.source);
  /* Mikro-sinov ichi: kompyuterda chat ostida, telefonda pastki varaqda (M7.5) */
  const quizBody = quiz && hero ? (
              <>
                <p className="mt-1.5 text-xs text-dust">{t.microQuizHint}</p>
                <div className="mt-4">
                  <QuizRunner
                    key={quizAttempt}
                    questions={quiz}
                    scope={`hero:${slug}`}
                    difficulty="MEDIUM"
                    timerSeconds={60}
                    onAskHero={(q) => {
                      setQuizSheet(false);
                      prefillQuestion(q);
                    }}
                    renderNext={(r) => {
                      const era = eras.find((e) => e.id === hero.eraId);
                      return (
                        <QuizNextSteps
                          score={r.score}
                          total={r.total}
                          heroSlug={slug}
                          heroNameUz={hero.nameUz}
                          heroNameRu={hero.nameRu}
                          eraCode={era?.code}
                          eraNameUz={era?.nameUz}
                          eraNameRu={era?.nameRu}
                          onRetry={startQuiz}
                          otherHref="/testlar"
                          onTalk={() => {
                            // Bola allaqachon shu ajdodning sahifasida — chat maydoniga o'tkazamiz
                            setQuizSheet(false);
                            const el = chatInputRef.current;
                            if (!el) return;
                            el.scrollIntoView({ behavior: "smooth", block: "center" });
                            el.focus({ preventScroll: true });
                          }}
                        />
                      );
                    }}
                  />
                </div>
              </>
  ) : null;

  const showProbeButton = hasFactReply && !probeOpen && !quiz;
  const showQuizButton = probes >= 2 && !quiz;
  /** Mikro-sinov hali yopiq: nechta savol qolgani (probeni ko'rsatish mumkin bo'lganda). */
  const quizLockedText = !quiz && probes < 2 ? t.quizLocked(2 - probes) : null;
  // To'liq bo'yli kadr bazadan (V102); yo'q bo'lsa — medalyondagi yaqin kadr.
  const fullPortrait = hero.portraitUrl ? (hero.portraitFullUrl ?? hero.portraitUrl) : null;
  const years = heroYears(hero.birthYear, hero.deathYear, lang);
  const summary = parseSummary(heroSummary(hero, lang));
  const card = heroCard(hero, lang);

  return (
    <div className="space-y-6">
      <Link
        href="/qahramonlar"
        className="inline-flex min-h-[44px] items-center gap-2 font-display text-[11px] font-semibold uppercase tracking-[0.24em] text-dust transition-colors hover:text-zar"
      >
        <span aria-hidden>←</span> {t.backToHall}
      </Link>

      {/* Mikro-dars: ajdod kartochkalari va savollari, ~3 daqiqa. Doim ochiq
          (Mikro-sinov esa suhbatdan keyin chiqadi). */}
      <div className="flex flex-wrap items-center gap-3">
        <ButtonLink
          href={`/mikro-dars/hero/${encodeURIComponent(slug)}`}
          variant="steel"
          size="sm"
          className="min-h-[44px]"
        >
          {t.microLesson}
        </ButtonLink>
        <span className="text-xs text-dust">{t.microLessonHint}</span>
      </div>

      {/* Telefonda (M7.4) bo'limlar orasida sakrash: suhbat va tarjimai hol */}
      <nav aria-label={t.sectionsAria} className="flex gap-2 lg:hidden">
        <a href="#suhbat" className="flex min-h-11 flex-1 items-center justify-center rounded-sm border border-zar/50 bg-zar/12 font-display text-[11px] font-semibold uppercase tracking-[0.16em] text-zar-bright">
          {t.chatTab}
        </a>
        <a href="#tarjimai-hol" className="flex min-h-11 flex-1 items-center justify-center rounded-sm border border-steel-2 bg-steel/50 font-display text-[11px] font-semibold uppercase tracking-[0.16em] text-dust">
          {t.bioOverline}
        </a>
      </nav>

      {/*
        Joylashuv telefonda: [ixcham ajdod qatori] → [karta, ochilsa] → [suhbat].
        Tartib CSS `order` bilan beriladi (DOM o'zgarmaydi); lg+ da avvalgidek:
        chapda karta, o'ngda suhbat.
      */}
      <div className="grid gap-4 lg:grid-cols-[22rem_1fr] lg:items-start lg:gap-6">
        {/* Telefon: ajdod bir qatorga yig'ilgan — bosilsa to'liq karta ochiladi */}
        <div className="order-1 flex min-w-0 items-center gap-2 lg:hidden">
          <button
            type="button"
            onClick={() => setHeroCardOpen((v) => !v)}
            aria-expanded={heroCardOpen}
            aria-controls="ajdod-karta"
            className="tt-steel-surface flex min-h-[64px] min-w-0 flex-1 items-center gap-3 rounded-md border border-zar/25 py-1 pl-1 pr-3 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zar"
          >
            <HeroMedallion
              emoji={hero.portraitEmoji}
              portraitUrl={hero.portraitUrl}
              alt=""
              size="sm"
              accent={accent}
              className="shrink-0"
            />
            <span className="min-w-0 flex-1">
              <span className="block truncate font-display text-sm font-bold uppercase tracking-[0.08em] text-marble">
                {card.name}
              </span>
              {years && (
                <span className="block truncate font-display text-[11px] font-semibold uppercase tracking-[0.2em] text-zar/90">
                  {years}
                </span>
              )}
            </span>
            <span className="shrink-0 text-[11px] font-semibold uppercase tracking-[0.1em] text-zar">
              {heroCardOpen ? t.heroCollapse : t.heroDetails}
            </span>
          </button>
          {(showProbeButton || showQuizButton) && (
            <div className="flex shrink-0 flex-col gap-1.5">
              {showProbeButton && (
                <>
                  <Button
                    onClick={openProbe}
                    variant="steel"
                    size="sm"
                    aria-describedby="probe-hint-m"
                    className="min-h-[44px]"
                  >
                    {t.probe}
                  </Button>
                  <ProbeHint id="probe-hint-m" hint={t.probeHint} locked={quizLockedText} srOnly />
                </>
              )}
              {showQuizButton && (
                <Button onClick={startQuiz} variant="zar" size="sm" className="min-h-[44px]">
                  {t.microQuiz}
                </Button>
              )}
            </div>
          )}
        </div>

        {/*
          ===================== Ajdod kartasi (chap ustun) =====================
          Suhbatda ajdodning O'ZI o'tiradi: katta, to'liq tasvir — bola kim bilan
          gaplashayotganini ko'rib turadi. Tasvirning ustiga hech narsa
          yozilmaydi; yashagan yillari esa tasvir OSTIDA, alohida yo'lakchada
          turadi — bola suhbatdoshi qaysi davrdan ekanini darrov ko'rsin.
          Ism va tasvir manbasi avvalgidek pastdagi «Tarjimai hol» bo'limida.
        */}
        {/* Karta yopishqoq: suhbat pastga ketganda ham ajdod ko'rinib turadi.
            Qisqacha ma'lumot bilan u ekrandan baland bo'lib qolishi mumkin —
            shuning uchun kartaning O'ZI aylanadi, aks holda oxirgi qatorlar
            (vafoti, manba) kesilib qolardi. */}
        <div
          id="ajdod-karta"
          className={`order-2 lg:order-1 lg:block ${heroCardOpen ? "block" : "hidden"}`}
        >
        <Panel
          corners
          className="tt-no-scrollbar overflow-hidden p-0 lg:sticky lg:top-24 lg:max-h-[calc(100dvh-8rem)] lg:overflow-y-auto"
        >
          {fullPortrait ? (
            <div className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element -- to'liq bo'yli kadr, next/image kadrni kesadi */}
              <img
                src={fullPortrait}
                alt={portraitAlt(card.name, hero.portraitKind, lang)}
                className="block w-full"
              />
              {/* Pastdan yumshoq soya — tugma tasvir ustida o'qiladi */}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-[linear-gradient(to_top,rgba(10,13,19,0.9),transparent)]" />
              {(showProbeButton || showQuizButton) && (
                <div className="tt-rise absolute inset-x-4 bottom-4 flex flex-col gap-2">
                  {showProbeButton && (
                    <>
                      <Button
                        onClick={openProbe}
                        variant="steel"
                        size="sm"
                        aria-describedby="probe-hint-a"
                        className="min-h-[44px] w-full"
                      >
                        {t.probe}
                      </Button>
                      <ProbeHint id="probe-hint-a" hint={t.probeHint} locked={quizLockedText} />
                    </>
                  )}
                  {showQuizButton && (
                    <Button onClick={startQuiz} variant="zar" size="sm" className="min-h-[44px] w-full">
                      {t.microQuiz}
                    </Button>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="p-7 text-center">
              <HeroMedallion
                emoji={hero.portraitEmoji}
                portraitUrl={hero.portraitUrl}
                alt={portraitAlt(card.name, hero.portraitKind, lang)}
                size="md"
                accent={accent}
              />
              {(showProbeButton || showQuizButton) && (
                <div className="tt-rise mt-6 flex flex-col gap-2">
                  {showProbeButton && (
                    <>
                      <Button
                        onClick={openProbe}
                        variant="steel"
                        size="sm"
                        aria-describedby="probe-hint-b"
                        className="min-h-[44px] w-full"
                      >
                        {t.probe}
                      </Button>
                      <ProbeHint id="probe-hint-b" hint={t.probeHint} locked={quizLockedText} />
                    </>
                  )}
                  {showQuizButton && (
                    <Button onClick={startQuiz} variant="zar" size="sm" className="min-h-[44px] w-full">
                      {t.microQuiz}
                    </Button>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Yashagan yillari. Afsonaviy ajdodlarda yil noma'lum — o'shanda
              heroYears() null qaytaradi va yo'lakcha umuman chizilmaydi. */}
          {years && (
            <p className="border-t border-steel-2 px-4 py-3 text-center font-display text-[11px] font-semibold uppercase tracking-[0.24em] text-zar/90">
              {years}
            </p>
          )}

          {/* Qisqacha ma'lumot — kim bo'lgan va nima qilgan. Matn bazadan
              (heroes.summary_uz), shuning uchun to'ldirilmagan ajdodda karta
              yo'q. Manba pastda: tekshirib bo'ladigan bo'lib qolsin. */}
          {summary && (
            <div className="border-t border-steel-2 px-4 py-4">
              <dl className="space-y-3">
                {summary.rows.map((row) => (
                  <div key={row.label}>
                    <dt className="font-display text-[10px] font-semibold uppercase tracking-[0.2em] text-zar/75">
                      {row.label}
                    </dt>
                    <dd className="mt-1 text-[13px] leading-relaxed text-dust">{row.value}</dd>
                  </div>
                ))}
              </dl>
              {summary.source && (
                <p className="mt-4 border-t border-steel-2 pt-3 text-[11px] leading-relaxed text-dust/75">
                  {summary.source}
                </p>
              )}
            </div>
          )}
        </Panel>
        </div>

        {/* ======================= Suhbat o'ramasi (o'ng) ======================= */}
        {/* min-w-0: gorizontal chiplar qatori grid ustunini sahifadan kengaytirib yubormasin */}
        <div id="suhbat" className="order-3 min-w-0 scroll-mt-24 space-y-4 lg:order-2">
          {/* Xabarlar pastdan yuqoriga to'planadi — suhbat o'ramasi kabi.
              Telefonda panel o'zi aylanadi (max-h), shunda kiritish maydoni
              ko'rish zonasida qoladi; `[&>div]:mt-auto` — mazmunni pastga
              suradi va to'lib ketsa tepada «yo'qolmaydi» (justify-end buni qilardi). */}
          {/* Telefonda (M7.1) panel o'zi aylanmaydi: ichma-ich aylanish yo'q, sahifa
              yagona lenta, kiritish maydoni esa pastda yopishib turadi */}
          <Panel className="flex min-h-[30dvh] flex-col p-5 sm:p-6 lg:min-h-[52vh] [&>div]:mt-auto">
            <div className="flex flex-col gap-4">
            {messages.length > 1 && (
              <div className="mb-4 flex items-center justify-between gap-3">
                {restored ? (
                  <p
                    role="status"
                    className="flex-1 text-center text-[10px] uppercase tracking-[0.2em] text-dust/70"
                  >
                    {t.restored}
                  </p>
                ) : (
                  <span className="flex-1" />
                )}
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={clearChat}
                  disabled={sending}
                  className="min-h-[44px] shrink-0"
                >
                  {t.clear}
                </Button>
              </div>
            )}
            {messages.map((m, i) =>
              m.role === "probe" ? (
                <ProbeCard
                  key={i}
                  slug={slug}
                  heroName={card.name}
                  accent={accent}
                  onDone={probeDone}
                  onAgain={openProbe}
                  onFail={() => setProbeOpen(false)}
                />
              ) : (
              <Message
                key={i}
                message={m}
                text={m.greeting && hero ? t.greeting(hero) : (lang === "ru" && m.textRu) || (lang === "en" && m.textEn) || m.text}
                accent={accent}
                speaking={speakingIdx === i}
                onSpeak={voice.tts && m.role === "hero" ? () => speak(m.text, i) : undefined}
              />
              ),
            )}

            {sending && (
              <div className="tt-reveal flex justify-start">
                <div className="flex items-center gap-1.5 rounded-md border border-zar/25 bg-steel/70 px-4 py-3">
                  <span className="typing-dot" />
                  <span className="typing-dot" />
                  <span className="typing-dot" />
                </div>
              </div>
            )}

            {quiz && !phone && (
              <div className="tt-rise mt-2 rounded-md border border-zar/35 bg-obsidian/60 p-5">
                <h2 className="flex items-center gap-2 font-display text-sm font-bold uppercase tracking-[0.16em] text-marble">
                  <Star className="h-3.5 w-3.5 text-zar" />
                  {t.microQuizTitle}
                </h2>
                {quizBody}
              </div>
            )}
            {quiz && phone && !quizSheet && (
              <div className="mt-2 flex justify-center">
                <Button variant="zar" size="md" className="min-h-[44px]" onClick={() => setQuizSheet(true)}>
                  {t.microQuizOpen}
                </Button>
              </div>
            )}
            {/* Oxirgi xabar yopishqoq maydon va pastki panel ortida qolmasin */}
            <div ref={bottomRef} style={{ scrollMarginBottom: "calc(var(--bottom-nav, 0px) + 9.5rem)" }} />
            </div>
          </Panel>

          {/* Varaq ichida pastki panel va sayt sarlavhasi yo'q: QuizRunner ning yopishqoq
              qatorlari varaqning o'z cheti bo'yicha yopishadi */}
          <BottomSheet open={phone && quizSheet} onClose={() => setQuizSheet(false)} title={t.microQuizShort}>
            <div style={{ "--bottom-nav": "0px", "--header-h": "0px" } as React.CSSProperties}>
              {quizBody ?? <p className="py-10 text-center text-sm text-dust">{t.loading}</p>}
            </div>
          </BottomSheet>

          {suggestions.length > 0 && (
            <div>
              <p className="mb-2.5 font-display text-[10px] font-semibold uppercase tracking-[0.28em] text-zar/90">
                {t.suggestionsTitle}
              </p>
              {/* Telefonda bir qator — yonga suriladi (balandlik tejaladi); sm+ da avvalgidek o'raladi */}
              <div className="tt-no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
                {(allSuggestions ? suggestions : suggestions.slice(0, SUGGESTIONS_FOLDED)).map((s, i) => {
                  const label = (lang === "ru" && s.ru) || (lang === "en" && s.en) || s.uz;
                  return (
                    <motion.button
                      key={s.uz}
                      whileHover={{ y: -2 }}
                      whileTap={{ scale: 0.97 }}
                      onClick={() => send(label)}
                      className="tt-reveal shrink-0 whitespace-nowrap rounded-sm border border-steel-2 bg-steel/60 px-3.5 py-2 text-xs max-sm:min-h-[44px] sm:shrink sm:whitespace-normal font-medium text-dust transition-colors hover:border-zar/50 hover:text-marble"
                      style={{ animationDelay: `${i * 60}ms` }}
                    >
                      {label}
                    </motion.button>
                  );
                })}
                {suggestions.length > SUGGESTIONS_FOLDED && (
                  <button
                    type="button"
                    onClick={() => setAllSuggestions((v) => !v)}
                    aria-expanded={allSuggestions}
                    className="shrink-0 whitespace-nowrap rounded-sm border border-dashed border-zar/40 px-3.5 py-2 text-xs font-medium max-sm:min-h-[44px] sm:whitespace-normal text-zar/90 transition-colors hover:border-zar/70 hover:text-zar-bright"
                  >
                    {allSuggestions ? t.fewerTopics : t.moreTopics(suggestions.length - SUGGESTIONS_FOLDED)}
                  </button>
                )}
              </div>
            </div>
          )}

          {/*
            Kiritish maydoni telefonda ekran pastiga yopishadi (sticky) va
            xavfsiz maydonni (iPhone ostidagi jest chizig'i) hisobga oladi.
            Panel ICHIDA emas: u overflow-hidden — sticky o'sha yerda ishlamaydi.
          */}
          <div
            className="tt-chat-input sticky bottom-[var(--bottom-nav,0px)] z-20 -mx-4 bg-obsidian/95 px-4 pt-2 backdrop-blur-sm sm:-mx-6 sm:px-6 lg:static lg:mx-0 lg:bg-transparent lg:px-0 lg:pt-0 lg:backdrop-blur-none"
            style={{ paddingBottom: "calc(0.5rem + var(--composer-safe, env(safe-area-inset-bottom)))" }}
          >
            <form
              onSubmit={(e) => {
                e.preventDefault();
                send(input);
              }}
              className="flex gap-2.5"
            >
              <input
                ref={chatInputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={
                  transcribing ? t.transcribing : t.askPlaceholder(card.name)
                }
                aria-label={t.askAria}
                enterKeyHint="send"
                inputMode="text"
                autoComplete="off"
                maxLength={CHAT_MAX_LENGTH}
                className="min-w-0 flex-1 rounded-md border border-zar/25 bg-steel/70 px-4 py-3.5 text-parchment placeholder:text-dust/80 outline-none transition-colors focus:border-zar/70 sm:px-5"
              />
              {voice.stt && (
                <button
                  type="button"
                  onClick={toggleRecording}
                  disabled={transcribing}
                  aria-label={recording ? t.stopRecording : t.askByVoice}
                  aria-pressed={recording}
                  className={`grid min-h-[48px] w-12 shrink-0 place-items-center rounded-md border transition-colors ${
                    recording
                      ? "animate-pulse border-qon/70 bg-qon/15 text-[#e8a99f]"
                      : transcribing
                        ? "border-steel-2 bg-steel/50 text-dust/60"
                        : "border-zar/40 bg-steel/70 text-zar hover:border-zar hover:text-zar-bright"
                  }`}
                >
                  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.6">
                    <rect x="9" y="3.5" width="6" height="11" rx="3" />
                    <path d="M5.5 11.5 a6.5 6.5 0 0 0 13 0 M12 18 v2.5 M9 20.5 h6" strokeLinecap="round" />
                  </svg>
                </button>
              )}
              {/* Telefonda — faqat strelka (360px ga sig'sin); sm+ da matn */}
              <Button
                type="submit"
                variant="zar"
                size="md"
                aria-label={t.sendAria}
                disabled={sending || !input.trim()}
                className="min-h-[48px] min-w-[48px] shrink-0 max-sm:px-3"
              >
                <span className="hidden sm:inline">{t.send}</span>
                <svg
                  viewBox="0 0 24 24"
                  className="h-5 w-5 sm:hidden"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden
                >
                  <path d="M4 12 h15 M13 6 l6 6 -6 6" />
                </svg>
              </Button>
            </form>

            {input.length >= CHAT_COUNTER_FROM && (
              <p className="mt-1 text-right text-[11px] text-dust/80">
                <span aria-live="polite">
                  {input.length}/{CHAT_MAX_LENGTH}
                </span>
              </p>
            )}

            {/* Bolalar xavfsizligi eslatmasi — kiritish maydonining yonida turadi */}
            <p className="mt-1.5 text-[10px] leading-snug text-dust/70 sm:text-[11px] sm:leading-relaxed">
              {t.safety}
            </p>
          </div>
        </div>
      </div>

      {/* ======================= Tarjimai hol ======================= */}
      <section id="tarjimai-hol" className="scroll-mt-24 space-y-5 pt-6">
        <SectionTitle
          overline={t.bioOverline}
          title={card.name}
          subtitle={card.bio}
        />
        {/* Yillar va tasvir manbasi — suhbat panelidan shu yerga ko'chdi:
            halollik qoidasi saqlanadi, suhbatda esa faqat ajdodning o'zi */}
        <div className="space-y-2 text-center">
          {years && <Badge tone="dust">{years}</Badge>}
          <PortraitCaption
            kind={hero.portraitKind}
            caption={portraitCaption(hero, lang)}
          />
        </div>

        {facts.length > 0 ? (
          <div className="grid gap-5 sm:grid-cols-2">
            {facts.map((c) => (
              <article key={c.id} className="tt-parchment-surface p-5 sm:p-6">
                {/* Matn tilga qarab tanlanadi; ruschasi bo'sh bo'lsa — asl o'zbekcha */}
                <h3 className="font-display text-base font-bold uppercase leading-snug tracking-[0.05em] text-[#3a2f14]">
                  {factCard(c, lang).topic}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[#2b2415]">{factCard(c, lang).fact}</p>
                {/* Batafsil matn bo'lsa — shu yerda ochiladi (manba ham ichida) */}
                {factCard(c, lang).detail ? (
                  <div className="mt-3 border-t border-[#7a5f1c]/30 pt-1">
                    <FactDetail detailUz={factCard(c, lang).detail!} source={c.source} />
                  </div>
                ) : (
                  /* Manba — bu yerda QOLADI: tarjimai hol tekshirib bo'ladigan
                     bo'lishi kerak, aks holda u shunchaki matnga aylanadi. */
                  <p className="mt-4 border-t border-[#7a5f1c]/30 pt-3 text-xs text-[#5c4a1e]">
                    {c.source}
                  </p>
                )}
              </article>
            ))}
          </div>
        ) : (
          <Panel tone="hollow" className="p-6 text-center">
            <p className="text-sm text-dust">{t.noFacts}</p>
          </Panel>
        )}

        <p className="text-[11px] leading-relaxed text-dust/80">{t.bioNote}</p>
      </section>
    </div>
  );
}

/** Ovoz tugmasi — ajdod javobini o'qib beradi (ovoz yoqilgan ajdodlarda). */
function SpeakButton({ speaking, onSpeak, dark }: { speaking: boolean; onSpeak: () => void; dark?: boolean }) {
  const t = useT(TXT);
  return (
    <button
      type="button"
      onClick={onSpeak}
      aria-label={speaking ? t.stopVoice : t.readAloud}
      aria-pressed={speaking}
      className={`mt-2.5 inline-flex items-center gap-1.5 rounded-sm border px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] transition-colors ${
        speaking
          ? "border-zar bg-zar/20 text-zar-bright"
          : dark
            ? "border-zar/40 text-zar hover:border-zar hover:text-zar-bright"
            : "border-[#7a5f1c]/45 text-[#5c4a1e] hover:border-[#7a5f1c] hover:text-[#3a2f14]"
      }`}
    >
      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.7">
        <path d="M4 9.5 h3.5 L12 5.5 v13 L7.5 14.5 H4 Z" strokeLinejoin="round" />
        {speaking ? (
          <path d="M16 9 v6 M19 7.5 v9" strokeLinecap="round" />
        ) : (
          <path d="M15.5 9.5 a3.6 3.6 0 0 1 0 5 M17.8 7.5 a7 7 0 0 1 0 9" strokeLinecap="round" />
        )}
      </svg>
      {speaking ? t.stop : t.listen}
    </button>
  );
}

/** Bitta xabar: ajdod javobi — pergamentda, rad javobi — toshga o'yilgan yozuvdek. */
function Message({
  message,
  text,
  accent,
  speaking = false,
  onSpeak,
}: {
  message: Message;
  /** Ko'rsatiladigan matn — tanlangan tilda (ovoz esa `message.text` dan). */
  text: string;
  accent: MedallionAccent;
  speaking?: boolean;
  onSpeak?: () => void;
}) {
  if (message.role === "user") {
    return (
      <div className="tt-reveal flex justify-end">
        <div className="max-w-[85%] rounded-md rounded-br-sm border border-zar/30 bg-[linear-gradient(160deg,#262f42,#161c28)] px-4 py-3 text-sm leading-relaxed text-parchment">
          {text}
        </div>
      </div>
    );
  }

  // Rad javobi — tarix sukut saqlaganda yoki savol mavzudan tashqarida
  if (message.refusal && message.refusal !== "NONE") {
    return (
      <div className="tt-reveal flex justify-start">
        <div className="relative max-w-[88%] rounded-md border border-dashed border-zar/40 bg-obsidian/50 px-5 py-4 text-center">
          <CornerFrame />
          <p className="font-quote text-lg italic leading-relaxed text-zar/85">{text}</p>
          {onSpeak && <SpeakButton speaking={speaking} onSpeak={onSpeak} dark />}
        </div>
      </div>
    );
  }

  return (
    <div className="tt-reveal flex justify-start">
      <div className="tt-parchment-surface max-w-[88%] rounded-bl-sm px-5 py-4">
        <p className="text-sm leading-relaxed">{text}</p>
        {onSpeak && <SpeakButton speaking={speaking} onSpeak={onSpeak} />}
        {message.source && (
          <p className="mt-3 flex items-start gap-2 border-t border-[#7a5f1c]/30 pt-2.5 text-xs text-[#5c4a1e]">
            {/* Surg'uch muhr — manba belgisi */}
            <span aria-hidden className={ACCENT_TEXT[accent]}>
              <svg viewBox="0 0 24 24" className="mt-px h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.4">
                <circle cx="12" cy="12" r="9" />
                <path d="M12 5.5 L13.8 10 L18 12 L13.8 14 L12 18.5 L10.2 14 L6 12 L10.2 10 Z" strokeOpacity="0.7" />
              </svg>
            </span>
            <span>{message.source}</span>
          </p>
        )}
      </div>
    </div>
  );
}

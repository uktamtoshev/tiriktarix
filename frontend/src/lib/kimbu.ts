/**
 * «Kim bu?» — kun jumbog'i (B47): bir kunda butun mamlakat uchun bitta ajdod.
 *
 * Bu yerda React yo'q: API chaqiruvi, asr va sana yozuvi, ulashish matni (ajdod
 * nomisiz — spoyler bo'lmasin), Telegram havolasi va tizer uchun localStorage keshi.
 * O'yin qoidasining o'zi serverda (KimBuService) — javob tugaguncha mijozga kelmaydi.
 */
import { authApi, getClientId, UnlockedItem } from "@/lib/api";
import { Lang, pick, ruPlural, Texts } from "@/lib/lang";

export type KimBuStatus = "PLAYING" | "SOLVED" | "FAILED";

/** Medalyon — portretsiz (aks holda 4-maslahat ma'nosiz). */
export type KimBuOption = {
  slug: string;
  nameUz: string;
  nameRu: string | null;
  portraitEmoji: string | null;
  accent: string | null;
};

/** Ochilgan maslahatlar: open = 1..4; hali ochilmagan maydonlar null. century < 0 — miloddan avvalgi. */
export type KimBuHints = {
  open: number;
  eraCode: string | null;
  eraNameUz: string | null;
  eraNameRu: string | null;
  century: number | null;
  titleUz: string | null;
  titleRu: string | null;
  portraitUrl: string | null;
};

/** solvedPct — bugun 5 tadan kam bola tugatgan bo'lsa null. */
export type KimBuStats = { finished: number; solved: number; solvedPct: number | null };

/** GET /api/kimbu/today va POST /api/kimbu/guess javobi (KimBu.DayState ning oynasi). */
export type KimBuDay = {
  date: string;
  maxAttempts: number;
  options: KimBuOption[];
  hints: KimBuHints;
  /** Bugungi noto'g'ri tanlovlar (slug). */
  wrong: string[];
  status: KimBuStatus;
  /** O'yin davomida — xatolar soni; tugaganda — sarflangan urinishlar. */
  attemptsUsed: number;
  /** Faqat tugaganda. */
  answerSlug: string | null;
  /** Faqat tugaganda. */
  stats: KimBuStats | null;
  /** Faqat aynan shu POST o'yinni tugatganda. */
  xpEarned: number | null;
  totalXp: number | null;
  newlyUnlocked: UnlockedItem[];
};

export const KIMBU_MAX = 4;

export const kimbuApi = {
  today(): Promise<KimBuDay> {
    return authApi<KimBuDay>(`/api/kimbu/today?clientId=${encodeURIComponent(getClientId())}`);
  },
  guess(date: string, slug: string): Promise<KimBuDay> {
    return authApi<KimBuDay>("/api/kimbu/guess", {
      method: "POST",
      body: JSON.stringify({ clientId: getClientId(), date, slug }),
    });
  },
};

/** Tugaganmi (natija ekrani ko'rsatiladi). */
export function isFinished(day: Pick<KimBuDay, "status">): boolean {
  return day.status === "SOLVED" || day.status === "FAILED";
}

const ROMAN: [number, string][] = [
  [10, "X"],
  [9, "IX"],
  [5, "V"],
  [4, "IV"],
  [1, "I"],
];

/** Rim raqami (1..30 — asrlar uchun yetarli; boshqasi oddiy son bo'lib qoladi). */
export function toRoman(n: number): string {
  if (!Number.isInteger(n) || n < 1 || n > 39) return String(n);
  let rest = n;
  let out = "";
  for (const [value, sign] of ROMAN) {
    while (rest >= value) {
      out += sign;
      rest -= value;
    }
  }
  return out;
}

/** 1st, 2nd, 3rd, 4th … 11th, 12th, 13th, 21st. */
function ordinalEn(n: number): string {
  const v = n % 100;
  if (v >= 11 && v <= 13) return `${n}th`;
  return `${n}${["th", "st", "nd", "rd"][n % 10] ?? "th"}`;
}

/** Asr: uz «XIV asr» / «mil. avv. IV asr», ru «XIV век» / «IV век до н. э.». */
export function centuryLabel(century: number, lang: Lang): string {
  const roman = toRoman(Math.abs(century));
  if (lang === "ru") return century < 0 ? `${roman} век до н. э.` : `${roman} век`;
  if (lang === "en") return century < 0 ? `${ordinalEn(Math.abs(century))} century BC` : `${ordinalEn(century)} century`;
  return century < 0 ? `mil. avv. ${roman} asr` : `${roman} asr`;
}

/** «2026-12-10» → «10.12.2026» (boshqa shakl — o'zgarishsiz). */
export function formatDay(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  return m ? `${m[3]}.${m[2]}.${m[1]}` : iso;
}

/** Bugungi sana Toshkent vaqtida («2026-12-10») — tizer keshini darhol o'qish uchun. */
export function tashkentToday(now: Date = new Date()): string {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Tashkent",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(now);
  } catch {
    // Toshkent UTC+5, yozgi vaqt yo'q
    return new Date(now.getTime() + 5 * 3600_000).toISOString().slice(0, 10);
  }
}

/** Kvadratchalar qatori: SOLVED — 🟥 × (urinish−1) + 🟩, ⬜ bilan 4 gacha; FAILED — 🟥🟥🟥🟥. */
export function shareGrid(status: KimBuStatus, attemptsUsed: number): string {
  if (status === "FAILED") return "🟥".repeat(KIMBU_MAX);
  const used = Math.min(Math.max(attemptsUsed, 1), KIMBU_MAX);
  return "🟥".repeat(used - 1) + "🟩" + "⬜".repeat(KIMBU_MAX - used);
}

export type KimBuText = {
  overline: string;
  title: string;
  subtitle: string;
  attempt: (n: number) => string;
  hintsTitle: string;
  hintEra: string;
  hintCentury: string;
  hintTitle: string;
  hintPortrait: string;
  hintLocked: (n: number) => string;
  pick: string;
  answer: (name: string) => string;
  sending: string;
  wrong: (name: string) => string;
  chosen: string;
  solved: (name: string) => string;
  failed: (name: string) => string;
  attempts: (n: number) => string;
  attemptsFailed: string;
  pct: (n: number) => string;
  first: string;
  album: string;
  openAlbum: string;
  shareTg: string;
  copy: string;
  copied: string;
  talk: (name: string) => string;
  tomorrow: string;
  stale: string;
  refresh: string;
  none: string;
  /** Qurilma hisobga bog'langan, bola esa chiqib ketgan (403) — kirish taklifi sarlavhasi. */
  signInTitle: string;
  mosaicAlt: string;
  optionsLabel: string;
  teaserTitle: string;
  teaserText: string;
  teaserGo: string;
  teaserContinue: (n: number) => string;
  teaserDone: (n: number) => string;
  teaserFailed: string;
  teaserResult: string;
  mascotWin: string;
  mascotLose: string;
  shareLine: (n: number) => string;
  shareAsk: string;
};

export const KIMBU_TXT: Texts<KimBuText> = {
  uz: {
    overline: "Kun jumbog'i",
    title: "Kim bu?",
    subtitle: "Bitta ajdod — butun mamlakat uchun. 4 ta urinish, har xatodan keyin yangi maslahat.",
    attempt: (n) => `Urinish ${n}/4`,
    hintsTitle: "Maslahatlar",
    hintEra: "Davr",
    hintCentury: "Tug'ilgan",
    hintTitle: "Unvoni",
    hintPortrait: "Portret",
    hintLocked: (n) => `${n}-maslahat — xatodan keyin ochiladi`,
    pick: "Ajdodni tanla",
    answer: (name) => `Javob: ${name}`,
    sending: "Tekshirilmoqda…",
    wrong: (name) => `${name} — noto'g'ri`,
    chosen: "tanlandi",
    solved: (name) => `Topding! Bu — ${name}`,
    failed: (name) => `Bu safar topilmadi. Bu — ${name}`,
    attempts: (n) => `${n}/4 urinish`,
    attemptsFailed: "✗/4 urinish",
    pct: (n) => `Bugun ${n}% topdi`,
    first: "Sen bugungi birinchilardansan!",
    album: "📖 Karta albomingda!",
    openAlbum: "Albomni ochish",
    shareTg: "Telegramda ulashish",
    copy: "Nusxa olish",
    copied: "Nusxalandi ✓",
    talk: (name) => `${name} bilan gaplashish`,
    tomorrow: "Yangi jumboq ertaga 00:00 da (Toshkent vaqti)",
    stale: "Jumboq yangilandi",
    refresh: "Yangilash",
    none: "Bugun jumboq tayyor emas — ertaga qayt",
    signInTitle: "«Kim bu?» jumbog'ini o'ynash uchun hisobingga kir",
    mosaicAlt: "Ajdod portreti (xira)",
    optionsLabel: "Ajdodlar",
    teaserTitle: "🕵️ Kim bu? · Kun jumbog'i",
    teaserText: "Bugungi ajdodni 4 urinishda top",
    teaserGo: "Topishga urinish",
    teaserContinue: (n) => `Davom ettir · urinish ${n}/4`,
    teaserDone: (n) => `✓ Bugun: ${n}/4 urinish`,
    teaserFailed: "Bugun topilmadi — ertaga yangi ajdod",
    teaserResult: "Natija va ulashish",
    mascotWin: "Barakalla, kun jumbog'i yechildi!",
    mascotLose: "Ertaga yangi ajdod kutadi!",
    shareLine: (n) => `Bugun ${n}% topdi.`,
    shareAsk: "Sen-chi?",
  },
  ru: {
    overline: "Загадка дня",
    title: "Kim bu?",
    subtitle: "Один предок — для всей страны. 4 попытки, после каждой ошибки — новая подсказка.",
    attempt: (n) => `Попытка ${n}/4`,
    hintsTitle: "Подсказки",
    hintEra: "Эпоха",
    hintCentury: "Век рождения",
    hintTitle: "Титул",
    hintPortrait: "Портрет",
    hintLocked: (n) => `Подсказка ${n} — откроется после ошибки`,
    pick: "Выбери предка",
    answer: (name) => `Ответ: ${name}`,
    sending: "Проверяем…",
    wrong: (name) => `${name} — неверно`,
    chosen: "выбран",
    solved: (name) => `Верно! Это ${name}`,
    failed: (name) => `В этот раз не вышло. Это ${name}`,
    attempts: (n) => `${n}/4 ${ruPlural(n, "попытка", "попытки", "попыток")}`,
    attemptsFailed: "✗/4 попытки",
    pct: (n) => `Сегодня угадали ${n}%`,
    first: "Ты среди первых сегодня!",
    album: "📖 Карточка — в твоём альбоме!",
    openAlbum: "Открыть альбом",
    shareTg: "Поделиться в Telegram",
    copy: "Скопировать",
    copied: "Скопировано ✓",
    talk: () => "Поговорить с предком",
    tomorrow: "Новая загадка завтра в 00:00 (по Ташкенту)",
    stale: "Загадка обновилась",
    refresh: "Обновить",
    none: "Сегодня загадки нет — загляни завтра",
    signInTitle: "Войди в аккаунт, чтобы играть в «Kim bu?»",
    mosaicAlt: "Портрет предка (размыт)",
    optionsLabel: "Предки",
    teaserTitle: "🕵️ Kim bu? · Загадка дня",
    teaserText: "Угадай сегодняшнего предка за 4 попытки",
    teaserGo: "Попробовать угадать",
    teaserContinue: (n) => `Продолжить · попытка ${n}/4`,
    teaserDone: (n) => `✓ Сегодня: ${n}/4 ${ruPlural(n, "попытка", "попытки", "попыток")}`,
    teaserFailed: "Сегодня не вышло — завтра новый предок",
    teaserResult: "Итог и поделиться",
    mascotWin: "Молодец, загадка дня решена!",
    mascotLose: "Завтра ждёт новый предок!",
    shareLine: (n) => `Сегодня угадали ${n}%.`,
    shareAsk: "А ты?",
  },
  en: {
    overline: "Riddle of the day",
    title: "Kim bu?",
    subtitle: "One ancestor — for the whole country. 4 attempts, a new hint after each mistake.",
    attempt: (n) => `Attempt ${n}/4`,
    hintsTitle: "Hints",
    hintEra: "Era",
    hintCentury: "Century of birth",
    hintTitle: "Title",
    hintPortrait: "Portrait",
    hintLocked: (n) => `Hint ${n} — unlocks after a mistake`,
    pick: "Pick an ancestor",
    answer: (name) => `Answer: ${name}`,
    sending: "Checking…",
    wrong: (name) => `${name} — wrong`,
    chosen: "chosen",
    solved: (name) => `Correct! It is ${name}`,
    failed: (name) => `Not this time. It was ${name}`,
    attempts: (n) => `${n}/4 ${n === 1 ? "attempt" : "attempts"}`,
    attemptsFailed: "✗/4 attempts",
    pct: (n) => `${n}% guessed it today`,
    first: "You are among the first today!",
    album: "📖 The card is in your album!",
    openAlbum: "Open the album",
    shareTg: "Share on Telegram",
    copy: "Copy",
    copied: "Copied ✓",
    talk: () => "Talk to the ancestor",
    tomorrow: "A new riddle tomorrow at 00:00 (Tashkent time)",
    stale: "The riddle has been updated",
    refresh: "Refresh",
    none: "No riddle today — come back tomorrow",
    signInTitle: "Sign in to play \"Kim bu?\"",
    mosaicAlt: "Portrait of the ancestor (blurred)",
    optionsLabel: "Ancestors",
    teaserTitle: "🕵️ Kim bu? · Riddle of the day",
    teaserText: "Guess today's ancestor in 4 attempts",
    teaserGo: "Try to guess",
    teaserContinue: (n) => `Continue · attempt ${n}/4`,
    teaserDone: (n) => `✓ Today: ${n}/4 ${n === 1 ? "attempt" : "attempts"}`,
    teaserFailed: "No luck today — a new ancestor tomorrow",
    teaserResult: "Result and share",
    mascotWin: "Well done, the riddle of the day is solved!",
    mascotLose: "A new ancestor awaits tomorrow!",
    shareLine: (n) => `${n}% guessed it today.`,
    shareAsk: "And you?",
  },
  uk: {
    overline: "Загадка дня",
    title: "Kim bu?",
    subtitle: "Один предок — для всієї країни. 4 спроби, після кожної помилки — нова підказка.",
    attempt: (n) => `Спроба ${n}/4`,
    hintsTitle: "Підказки",
    hintEra: "Епоха",
    hintCentury: "Століття народження",
    hintTitle: "Титул",
    hintPortrait: "Портрет",
    hintLocked: (n) => `Підказка ${n} — відкриється після помилки`,
    pick: "Обери предка",
    answer: (name) => `Відповідь: ${name}`,
    sending: "Перевіряємо…",
    wrong: (name) => `${name} — неправильно`,
    chosen: "обрано",
    solved: (name) => `Так! Це ${name}`,
    failed: (name) => `Цього разу не вийшло. Це ${name}`,
    attempts: (n) => `${n}/4 спроби`,
    attemptsFailed: "✗/4 спроби",
    pct: (n) => `Сьогодні вгадали ${n}%`,
    first: "Ти серед перших сьогодні!",
    album: "📖 Картка — у твоєму альбомі!",
    openAlbum: "Відкрити альбом",
    shareTg: "Поділитися в Telegram",
    copy: "Скопіювати",
    copied: "Скопійовано ✓",
    talk: () => "Поговорити з предком",
    tomorrow: "Нова загадка завтра о 00:00 (за Ташкентом)",
    stale: "Загадка оновилася",
    refresh: "Оновити",
    none: "Сьогодні загадки немає — зазирни завтра",
    signInTitle: "Увійди в акаунт, щоб грати в «Kim bu?»",
    mosaicAlt: "Портрет предка (розмитий)",
    optionsLabel: "Предки",
    teaserTitle: "🕵️ Kim bu? · Загадка дня",
    teaserText: "Вгадай сьогоднішнього предка за 4 спроби",
    teaserGo: "Спробувати вгадати",
    teaserContinue: (n) => `Продовжити · спроба ${n}/4`,
    teaserDone: (n) => `✓ Сьогодні: ${n}/4 спроби`,
    teaserFailed: "Сьогодні не вийшло — завтра новий предок",
    teaserResult: "Підсумок і поділитися",
    mascotWin: "Молодець, загадку дня розв'язано!",
    mascotLose: "Завтра чекає новий предок!",
    shareLine: (n) => `Сьогодні вгадали ${n}%.`,
    shareAsk: "А ти?",
  },
};

/**
 * Ulashish matni. Ajdod nomi va slug i ataylab YO'Q — boshqalar uchun spoyler bo'lmasin.
 * uz: «Kim bu? · 10.12.2026\n🟥🟥🟩⬜ 3/4 urinish\nBugun 41% topdi. Sen-chi?».
 */
export function shareText(
  day: Pick<KimBuDay, "date" | "status" | "attemptsUsed" | "stats">,
  lang: Lang,
): string {
  const t = pick(KIMBU_TXT, lang);
  const grid = shareGrid(day.status, day.attemptsUsed);
  const score = day.status === "FAILED" ? t.attemptsFailed : t.attempts(day.attemptsUsed);
  const pct = day.stats?.solvedPct;
  const last = pct === null || pct === undefined ? t.shareAsk : `${t.shareLine(pct)} ${t.shareAsk}`;
  return `${t.title} · ${formatDay(day.date)}\n${grid} ${score}\n${last}`;
}

/** Telegram «ulashish» havolasi (oddiy havola — skript yoki hisob kerak emas). */
export function telegramShareUrl(pageUrl: string, text: string): string {
  return `https://t.me/share/url?url=${encodeURIComponent(pageUrl)}&text=${encodeURIComponent(text)}`;
}

// ===== Tizer uchun kesh: o'ynab bo'lgan bola bosh sahifada natijani darhol ko'rsin =====

export type KimBuCache = { status: KimBuStatus; attemptsUsed: number; answerSlug: string | null };

function cacheKey(clientId: string, date: string): string {
  return `tirik-kimbu:${clientId}:${date}`;
}

export function readKimbuCache(clientId: string, date: string): KimBuCache | null {
  try {
    const raw = localStorage.getItem(cacheKey(clientId, date));
    if (!raw) return null;
    const v = JSON.parse(raw) as Partial<KimBuCache> | null;
    if (!v || (v.status !== "SOLVED" && v.status !== "FAILED" && v.status !== "PLAYING")) return null;
    if (typeof v.attemptsUsed !== "number") return null;
    return {
      status: v.status,
      attemptsUsed: v.attemptsUsed,
      answerSlug: typeof v.answerSlug === "string" ? v.answerSlug : null,
    };
  } catch {
    return null;
  }
}

export function saveKimbuCache(clientId: string, date: string, value: KimBuCache): void {
  try {
    localStorage.setItem(cacheKey(clientId, date), JSON.stringify(value));
  } catch {
    // to'lgan yoki taqiqlangan xotira — tizer shunchaki tarmoqdan o'qiydi
  }
}

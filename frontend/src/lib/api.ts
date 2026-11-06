// Tirik tarix backend API mijozi.

import { clearAllQuizzes } from "@/lib/quizStorage";
import { clearAllTranscripts } from "@/lib/chatHistory";
import { clearInviteCode } from "@/lib/classInvite";

// Docker sborkasida NEXT_PUBLIC_API_URL berilmaydi, shuning uchun standart
// qiymat — ishlab chiqarish manzili: aks holda brauzer har bir foydalanuvchi
// kompyuteridagi localhost:8080 ga urinib ko'rardi. Lokal ishlash uchun
// `.env.development` faylida localhost yozilgan — uni `next dev` o'zi o'qiydi.
export const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "https://api.tiriktarix.uz";

export type Era = {
  id: number;
  code: string;
  nameUz: string;
  ordinal: number;
  yearFrom: number | null;
  yearTo: number | null;
  descriptionUz: string;
  biographyUz: string | null;
  biographySources: string | null;
  biographyVerified: boolean;
  /** Ruscha matn (V102). null — interfeys o'zbekcha aslini ko'rsatadi. */
  nameRu: string | null;
  descriptionRu: string | null;
};

export type Hero = {
  /*
    Ro'yxat (/api/heroes) YENGIL keladi: tarjimai hol, uning manbalari,
    qisqacha ma'lumot va ruscha matn faqat bitta ajdod so'rovida
    (/api/heroes/{slug}) bor. Shuning uchun o'sha maydonlar ixtiyoriy —
    ro'yxatdan olingan ajdodda ular undefined.
  */
  id: number;
  slug: string;
  nameUz: string;
  titleUz: string;
  birthYear: number | null;
  deathYear: number | null;
  /** Ajdod mansub davr (eras.id). Oraliq davr shaxslarida null bo'lishi mumkin. */
  eraId: number | null;
  bioUz: string;
  greetingUz: string;
  portraitEmoji: string;
  /** Haqiqiy tasvir (bo'lsa). O'rta asr ajdodlarida fotosurat bo'lmaydi. */
  portraitUrl: string | null;
  portraitKind: "PHOTO" | "MINIATURE" | "ARTWORK" | null;
  portraitCaptionUz: string | null;
  portraitSource: string | null;
  /**
   * Portret ostidagi qisqacha ma'lumot (V90). JSON qatori:
   * {"rows": [{"label", "value"}], "source"}. null — karta chizilmaydi.
   */
  summaryUz?: string | null;
  /** Tarjimai hol matni (V36). `## sarlavha` bloklariga bo'lingan. */
  biographyUz?: string | null;
  /** Manbalar JSON qatori: [{n, title, url, note}]. */
  biographySources?: string | null;
  /** Metodist tekshiruvidan o'tganmi. */
  biographyVerified?: boolean;
  /**
   * Suhbat panelidagi to'liq bo'yli kadr (V102). `portraitUrl` — medalyondagi
   * yaqin kadr, bu esa boshqa fayl. null — medalyon tasviri ishlatiladi.
   */
  portraitFullUrl?: string | null;
  /** Medalyon rangi (V102). null — «zar». */
  accent: "zar" | "feruza" | "nil" | "qon" | null;
  /** Ruscha matn (V102). null — interfeys o'zbekcha aslini ko'rsatadi. */
  nameRu?: string | null;
  titleRu?: string | null;
  bioRu?: string | null;
  portraitCaptionRu?: string | null;
  /** Buyuklik darajasi (V311): S — timsollar, A — yirik siymolar, B — tanish, C — qolganlar. */
  fameTier: "S" | "A" | "B" | "C";
  /** Daraja ichidagi tartib (0–100), kattasi yuqorida. */
  fameScore: number;
};

export type HistoricalEvent = {
  id: number;
  eraId: number;
  titleUz: string;
  yearFrom: number;
  yearTo: number | null;
  locationUz: string | null;
  descriptionUz: string;
  /** Ruscha matn (V102). null — interfeys o'zbekcha aslini ko'rsatadi. */
  titleRu: string | null;
  descriptionRu: string | null;
  locationRu: string | null;
};

export type FactCard = {
  id: number;
  heroId: number | null;
  eraId: number | null;
  topicUz: string;
  /** Tayyor savol (flesh-karta uchun). Eski yozuvlarda bo'lmasligi mumkin. */
  questionUz: string | null;
  factUz: string;
  /**
   * «Batafsil» matni. Butun kutubxona ro'yxatida YUBORILMAYDI (og'ir) —
   * `hasDetail` bor-yo'qligini aytadi, matn esa bosilganda
   * `/api/library/factcards/{id}` dan keladi. Qahramon yoki davr bo'yicha
   * kichik to'plamda darhol to'la.
   */
  detailUz: string | null;
  hasDetail: boolean;
  source: string;
  // Ruscha matn (V108, V335 da qaytdi). null — o'zbekcha asl ko'rsatiladi.
  topicRu?: string | null;
  questionRu?: string | null;
  factRu?: string | null;
  detailRu?: string | null;
};

export type QuizQuestion = {
  id: number;
  questionUz: string;
  options: string[];
  // ===== Ruscha matn (V108). Variantlar tartibi asl massiv bilan bir xil. =====
  questionRu: string | null;
  optionsRu: string[] | null;
};

/** Test qiyinligi: OSON — taymersiz, O'RTA — 2 daqiqa, QIYIN — 1 daqiqa. */
export type QuizDifficulty = "EASY" | "MEDIUM" | "HARD";

// ============================== Bellashuv (duel) ==============================

/**
 * Bellashuvdagi bir tomon. Raqib haqida BOR-YO'G'I shu ma'lumot keladi —
 * uning savoli hech qachon bu yerga tushmaydi.
 */
export type DuelSide = {
  nickname: string;
  scope: string;
  score: number;
  /** O'yin boshlanishidagi reyting. */
  rating: number;
  /** XP dan hisoblangan daraja — bellashuvda ustunlik beradi (teng hisobda g'alaba). */
  rankLevel: number;
  /** Kiyilgan NODIR (RARE) jihozlar soni — ustunlikka qo'shiladi. */
  rareEquipped: number;
  /** Arenada jangchi siluetini chizish uchun. */
  gender: Gender | null;
  archetype: string | null;
  equipped: Partial<Record<EquipSlot, string>>;
};

/** `question` — DOIM so'rovchining o'z savoli (raqibniki emas). */
export type DuelState = {
  code: string;
  phase: "WAITING" | "RUNNING" | "FINISHED";
  secondsLeft: number;
  me: DuelSide;
  opponent: DuelSide | null;
  question: QuizQuestion | null;
  /** Xona egasimi — startni faqat u beradi (kod bilan o'yinda). */
  host: boolean;
  /** Navbat orqali topilgan o'yinmi: start avtomatik, reyting hisoblanadi. */
  ranked: boolean;
  outcome: "WIN" | "LOSS" | "DRAW" | null;
  /** O'yin tugagach — reyting o'zgarishi (manfiy bo'lishi mumkin). */
  ratingDelta: number | null;
};

/** Ilvirs (AI) darajasi: javob tezligi va aniqligi shundan belgilanadi. */
export type BotLevel = "OSON" | "ORTA" | "QIYIN";

/** Navbat holati: raqib qidirilmoqda yoki topildi. */
export type QueueState = {
  phase: "SEARCHING" | "MATCHED";
  rating: number;
  waitedSeconds: number;
  /** Hozirgi qidiruv oynasi: shu qadar reyting farqi qabul qilinadi. */
  toleranceNow: number;
  /** Topilganda — bellashuv kodi. */
  code: string | null;
};

export type AnswerReview = {
  questionId: number;
  chosenIndex: number;
  correctIndex: number;
  correct: boolean;
  explanationUz: string | null;
  explanationRu: string | null;
};

export type SubmitResult = {
  score: number;
  total: number;
  xpEarned: number;
  totalXp: number;
  streakDays: number;
  /** false — qayta urinish (mashq): natija bor, XP yo'q. */
  firstAttempt: boolean;
  reviews: AnswerReview[];
  /** Aynan shu XP qo'shilishi tufayli ochilgan jihozlar. */
  newlyUnlocked: UnlockedItem[];
};

// ===== Kinozal: ko'rish hisobi (+30 XP) va film testi =====

export type FilmWatchState = {
  filmId: number;
  /** To'liq (halol) ko'rilgan vaqt. null — hali tugatilmagan. */
  completedAt: string | null;
  watchXpAwarded: boolean;
  quizXpAwarded: boolean;
};

export type WatchResult = {
  completed: boolean;
  firstTime: boolean;
  xpEarned: number;
  totalXp: number;
  streakDays: number;
  newlyUnlocked: UnlockedItem[];
};

export type Profile = {
  clientId: string;
  xp: number;
  level: number;
  streakDays: number;
  rankUz: string;
  rankEmoji: string;
  xpIntoLevel: number;
  xpForNext: number;
  activeToday: boolean;
  /** Ruscha unvon (V107). Bo'sh bo'lsa server o'zbekcha aslini qaytaradi. */
  rankRu: string;
  /** Maskot kodi (V324), tanlanmagan bo'lsa null. */
  mascot: string | null;
  /** Kecha faol edi, bugun hali yo'q — seriya bugun kechgacha saqlanadi. */
  streakAtRisk: boolean;
};

/** Unvonlar zinapoyasining pog'onasi (V107) — `/api/ranks`. */
export type Rank = {
  minLevel: number;
  nameUz: string;
  nameRu: string | null;
  emoji: string;
};

/** Maskot Ilvirsga xabar yuborish: kayfiyat + gap. */
export type MascotMood = "happy" | "sad" | "celebrate";

export function tellMascot(mood: MascotMood, message: string) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent("tirik-mascot", { detail: { mood, message } })
  );
}

export type Achievement = {
  code: string;
  titleUz: string;
  descriptionUz: string;
  emoji: string;
  earned: boolean;
  progress: number;
  target: number;
  /** Ruscha matn (V107). null — interfeys o'zbekcha aslini ko'rsatadi. */
  titleRu: string | null;
  descriptionRu: string | null;
};

export type ProfileStats = {
  profile: Profile;
  totalQuizzes: number;
  perfectQuizzes: number;
  totalCorrect: number;
  totalQuestions: number;
  conversations: number;
  heroesTalked: number;
  achievements: Achievement[];
};

// ===================== Katalog kartalaridagi progress =====================

/** Davr bo'yicha eng yaxshi natija (ulush bo'yicha) va urinishlar soni. */
export type EraProgress = {
  best: number;
  total: number;
  difficulty: QuizDifficulty;
  attempts: number;
};

/** Ajdod bo'yicha: suhbat bo'lganmi va mini-testdagi eng yaxshi natija (test bo'lmasa — null). */
export type HeroProgress = {
  talked: boolean;
  quizBest: number | null;
  quizTotal: number | null;
  attempts: number;
};

/** GET /api/profile/{clientId}/progress-summary — kalitlar: davr kodi va ajdod slug i. */
export type ProgressSummary = {
  eras: Record<string, EraProgress>;
  heroes: Record<string, HeroProgress>;
  /** To'liq ko'rilgan filmlar id si. */
  films: number[];
};

/** Hisobga bog'langan profilni faqat egasi o'qiydi — token bo'lsa yuboriladi (authApi). */
export function fetchProgressSummary(): Promise<ProgressSummary> {
  return authApi<ProgressSummary>(`/api/profile/${getClientId()}/progress-summary`);
}

// ===================== «Bugun» bloki: kunlik topshiriqlar =====================

/** Topshiriq turi. Server ro'yxatni o'zi tuzadi — yangi tur qo'shilsa UI yiqilmasligi kerak. */
export type DailyQuestKind = "QUIZ" | "CHAT" | "RIDDLE" | "FILM";

export type DailyQuest = {
  kind: DailyQuestKind;
  target: number;
  progress: number;
  done: boolean;
  /** Topshiriqni bajarish sahifasi, masalan «/testlar» yoki «/#topishmoq». */
  href: string;
};

/** GET /api/profile/{clientId}/daily — bugungi (Toshkent) to'plam va sandiq holati. */
export type DailyState = {
  day: string;
  quests: DailyQuest[];
  allDone: boolean;
  chestOpened: boolean;
  chestXp: number;
  streakDays: number;
  activeToday: boolean;
};

/** POST /api/profile/{clientId}/daily/chest. */
export type ChestResult = {
  opened: boolean;
  alreadyOpened: boolean;
  xpEarned: number;
  totalXp: number;
  streakDays: number;
  newlyUnlocked: UnlockedItem[];
};

export function fetchDaily(): Promise<DailyState> {
  return authApi<DailyState>(`/api/profile/${getClientId()}/daily`);
}

/** Uchala topshiriq bajarilgach sandiqni ochadi (kuniga bir marta). */
export function openChest(): Promise<ChestResult> {
  return authApi<ChestResult>(`/api/profile/${getClientId()}/daily/chest`, { method: "POST" });
}

// ============================== Reyting jadvali ==============================

/** ALL — jami XP, MONTH/WEEK — shu oraliqda yig'ilgani. */
export type LeaderboardPeriod = "ALL" | "MONTH" | "WEEK";

export type LeaderboardRow = {
  rank: number;
  clientId: string;
  /** Ro'yxatdan o'tmaganlarda — «Mehmon-XXXX». */
  displayName: string;
  rankEmoji: string;
  rankUz: string;
  /** Ruscha unvon (V334). Bo'sh bo'lsa interfeys o'zbekcha aslini ko'rsatadi. */
  rankRu?: string | null;
  level: number;
  /** Tanlangan davr uchun XP. */
  xp: number;
  streakDays: number;
  /** So'rovchining o'z qatorimi. */
  me: boolean;
};

export type LeaderboardPage = {
  period: LeaderboardPeriod;
  rows: LeaderboardRow[];
  page: number;
  size: number;
  total: number;
  hasMore: boolean;
  /** Joriy o'yinchi sahifaga tushmasa — shu yerda keladi (pastda mahkamlash uchun). */
  me: LeaderboardRow | null;
};

export function fetchLeaderboard(
  period: LeaderboardPeriod,
  page: number,
  size = 50,
): Promise<LeaderboardPage> {
  const params = new URLSearchParams({
    period,
    page: String(page),
    size: String(size),
    clientId: getClientId(),
  });
  return api<LeaderboardPage>(`/api/leaderboard?${params}`);
}

export type ChatAnswer = {
  answerUz: string;
  /**
   * Ruscha javob (V335): kartochkaning ruscha fakti yoki ruscha rad javobi.
   * null — ruscha matn yo'q, interfeys o'zbekchasini ko'rsatadi. Ovoz har
   * doim `answerUz` dan o'qiladi — ajdod ovozi o'zbekcha.
   */
  answerRu: string | null;
  refusalType: "NONE" | "NO_FACT" | "OFF_TOPIC";
  source: string | null;
};

// MVPda ro'yxatdan o'tish yo'q — brauzer anonim UUID orqali taniladi.
export function getClientId(): string {
  if (typeof window === "undefined") return "server";
  let id = localStorage.getItem("tirik-tarix-client-id");
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem("tirik-tarix-client-id", id);
  }
  return id;
}

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
  });
  if (!res.ok) {
    throw new Error(`API xatosi: ${res.status}`);
  }
  return res.json();
}

/**
 * Bellashuv chaqiruvlari.
 *
 * NEGA ALOHIDA. Bu yerda serverning O'Z xabari kerak: «Bunday kodli bellashuv
 * topilmadi», «Bu bellashuvda joy band» — bolaga aynan shu matn ko'rsatiladi,
 * quruq «API xatosi: 404» emas. Umumiy `api()` esa faqat kodni qaytaradi.
 */
async function duelCall<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}/api/duel${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
  });
  if (!res.ok) {
    let message = `API xatosi: ${res.status}`;
    try {
      const body = await res.json();
      if (body?.message) message = body.message;
    } catch {
      // javob JSON emas — standart xabar qoladi
    }
    throw new Error(message);
  }
  if (res.status === 200 && res.headers.get("content-length") === "0") {
    return undefined as T;
  }
  return res.json();
}

export const duelApi = {
  /** «O'ynash» — navbatga tushish. Raqibni server reyting bo'yicha topadi. */
  enqueue: (nickname: string, scope: string) =>
    duelCall<QueueState>("/queue", {
      method: "POST",
      body: JSON.stringify({ clientId: getClientId(), nickname, scope }),
    }),

  queueState: () =>
    duelCall<QueueState>(`/queue?clientId=${encodeURIComponent(getClientId())}`),

  dequeue: () =>
    duelCall<void>(`/queue?clientId=${encodeURIComponent(getClientId())}`, { method: "DELETE" }),

  /** Xona ochish — javobdagi `code` raqibga aytiladi. */
  create: (nickname: string, scope: string) =>
    duelCall<DuelState>("", {
      method: "POST",
      body: JSON.stringify({ clientId: getClientId(), nickname, scope }),
    }),

  /** Ilvirs (AI) bilan mashq jangi: darhol boshlanadi, reytingga yozilmaydi. */
  bot: (nickname: string, scope: string, level: BotLevel) =>
    duelCall<DuelState>("/bot", {
      method: "POST",
      body: JSON.stringify({ clientId: getClientId(), nickname, scope, level }),
    }),

  /** Kod bo'yicha qo'shilish. Mavzu — o'z tanlovi. */
  join: (code: string, nickname: string, scope: string) =>
    duelCall<DuelState>(`/${code}/join`, {
      method: "POST",
      body: JSON.stringify({ clientId: getClientId(), nickname, scope }),
    }),

  start: (code: string) =>
    duelCall<DuelState>(`/${code}/start`, {
      method: "POST",
      body: JSON.stringify({ clientId: getClientId() }),
    }),

  state: (code: string) =>
    duelCall<DuelState>(`/${code}?clientId=${encodeURIComponent(getClientId())}`),

  answer: (code: string, questionId: number, chosenIndex: number) =>
    duelCall<DuelState>(`/${code}/answer`, {
      method: "POST",
      body: JSON.stringify({ clientId: getClientId(), questionId, chosenIndex }),
    }),

  leave: (code: string) =>
    duelCall<void>(`/${code}?clientId=${encodeURIComponent(getClientId())}`, { method: "DELETE" }),
};

/**
 * Zamon xaritasining qatlami (M3 — xarita).
 * Geometriya viewBox "0 0 1000 700" mo'ljalida: TERRITORY/ROUTE — SVG path `d`,
 * CITY — "x,y". Chegaralar sxematik, shuning uchun `verified` bayrog'i muhim.
 */
export type MapFeature = {
  id: number;
  kind: "TERRITORY" | "CITY" | "ROUTE";
  nameUz: string;
  geometry: string;
  descriptionUz: string | null;
  source: string;
  verified: boolean;
  /** Ruscha matn (V102). null — interfeys o'zbekcha aslini ko'rsatadi. */
  nameRu: string | null;
  descriptionRu: string | null;
};

/**
 * M2. Kinozal birligi.
 * `status` ishlab chiqarish bosqichini bildiradi: PLANNED → SCRIPT → IN_REVIEW →
 * PUBLISHED. `videoUrl` faqat PUBLISHED holatida to'ldiriladi.
 */
export type Film = {
  id: number;
  eraId: number | null;
  heroId: number | null;
  titleUz: string;
  kind: "SHORT" | "DOC" | "FEATURE";
  durationMinutes: number | null;
  synopsisUz: string;
  posterEmoji: string | null;
  status: "PLANNED" | "SCRIPT" | "IN_REVIEW" | "PUBLISHED";
  videoUrl: string | null;
  source: string;
  verified: boolean;
  /** Ruscha matn (V102). null — interfeys o'zbekcha aslini ko'rsatadi. */
  titleRu: string | null;
  synopsisRu: string | null;
};

// ===================== Akkaunt va qahramon jihozlari =====================

const TOKEN_KEY = "tirik-tarix-token";

export type Gender = "MALE" | "FEMALE";

export type AuthProfile = {
  clientId: string;
  displayName: string | null;
  xp: number;
  streakDays: number;
  level: number;
  rankUz: string;
  rankEmoji: string;
  xpIntoLevel: number;
  xpForNext: number;
  avatarGender: Gender | null;
  avatarArchetype: string | null;
  /** Maskot kodi (V324), tanlanmagan bo'lsa null. */
  mascot: string | null;
  /** Ruscha unvon (V107). */
  rankRu: string;
};

/** Hisob roli: o'quvchi, o'qituvchi (V320) yoki boshqaruv paneli egasi. */
export type Role = "USER" | "TEACHER" | "ADMIN";

export type AuthResponse = {
  token: string | null;
  clientId: string;
  username: string | null;
  profile: AuthProfile;
  role: Role;
};

// ============================ Sinflar (V320) ============================

/** O'quvchi ko'radigan o'z sinfi. */
export type MyClass = { id: number; code: string; nameUz: string; schoolUz: string | null };

/** Qo'shilishdan oldingi qisqa ko'rinish: bola kodni adashtirmasin (GET /api/classroom/preview/{code}). */
export type ClassPreview = { code: string; nameUz: string; schoolUz: string | null; pupils: number };

/** O'qituvchi ro'yxatidagi sinf. `activeWeek` — oxirgi 7 kunda faol bolalar. */
export type TeacherClass = MyClass & { pupils: number; activeWeek: number };

export type ClassPupil = {
  profileId: number;
  displayName: string;
  firstName: string | null;
  lastName: string | null;
  xp: number;
  level: number;
  rankUz: string;
  /** Unvon ruscha (V335); null — o'zbekchasi ko'rsatiladi. */
  rankRu?: string | null;
  streakDays: number;
  /** ISO sana yoki null — hali hech qachon faol bo'lmagan. */
  lastActiveDate: string | null;
  quizzesTotal: number;
  quizzesWeek: number;
  heroesTalked: number;
  chatsWeek: number;
  chatsTotal: number;
  /** Davr ichida sinovlardan olingan XP — reyting jadvali shunga qaraydi. */
  xpWeek: number;
  xpMonth: number;
  /** To'g'ri javoblar ulushi, 0–100; test yechmagan bolada null. */
  avgScorePct: number | null;
  perfectQuizzes: number;
  filmsCompleted: number;
  achievementsEarned: number;
  achievementsTotal: number;
  /** Bolaning qahramoni — sinf kartochkalarida chiziladi. */
  avatar: {
    gender: Gender | null;
    archetype: string | null;
    equipped: Partial<Record<EquipSlot, string>>;
    /** Maskot kodi (V324) — kartochkada qahramon o'rniga shu chiziladi. */
    mascot: string | null;
  } | null;
};

export type WeekActivity = { weeksAgo: number; quizzes: number; chats: number; xp: number };

/** Sinf bo'yicha mavzu natijasi — eng zaifi ro'yxatda birinchi. */
export type TopicStat = { scope: string; label: string; labelRu?: string | null; attempts: number; pupils: number; avgScorePct: number };

export type HeroTalk = { slug: string | null; nameUz: string; nameRu?: string | null; conversations: number; last: string | null };

export type ClassReport = {
  classroom: TeacherClass;
  pupils: ClassPupil[];
  weeks: WeekActivity[];
  topics: TopicStat[];
  heroes: HeroTalk[];
};

export type EquipSlot = "HEAD" | "BODY" | "WEAPON" | "SHIELD" | "ACCESSORY";

/**
 * Jihoz ochilish sharti. Uchtasi profil ko'rsatkichlaridan, beshtasi bajarilgan
 * topshiriqlardan — lekin ikkalasi ham serverda qayta hisoblanadi, saqlanmaydi.
 */
export type UnlockType =
  | "LEVEL"
  | "TOTAL_XP"
  | "STREAK"
  | "QUIZ_PERFECT"
  | "ERA_TEST_SCORE"
  | "HERO_QUIZ_SCORE"
  | "RIDDLE_COUNT"
  | "TALK_HEROES";

/** Vitrinadagi belgi. Ochilish shartiga ta'sir qilmaydi. */
export type Rarity = "COMMON" | "RARE";

export type AvatarItem = {
  code: string;
  nameUz: string;
  slot: EquipSlot;
  descriptionUz: string;
  unlockType: UnlockType;
  unlockValue: number;
  /** Shartning manzili: davr kodi yoki qahramon slug'i. */
  unlockRef: string | null;
  /** Topshiriq so'z bilan: «Temuriylar davri testini 9+ ball bilan yech». */
  requirementUz: string;
  unlocked: boolean;
  progress: number;
  target: number;
  /** Ruscha matn (V102). null — interfeys o'zbekcha aslini ko'rsatadi. */
  nameRu: string | null;
  descriptionRu: string | null;
  /** COMMON yoki RARE (V308). */
  rarity: Rarity;
};

export type AvatarState = {
  gender: Gender | null;
  archetype: string | null;
  equipped: Partial<Record<EquipSlot, string>>;
  items: AvatarItem[];
  /** Maskot kodi (V324), tanlanmagan bo'lsa null. */
  mascot: string | null;
};

/** Sinov natijasida ochilgan jihoz. */
export type UnlockedItem = { code: string; nameUz: string; nameRu?: string | null; slot: EquipSlot };

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY);
}

/**
 * Kirish/ro'yxatdan o'tgandan keyin sessiyani saqlaydi.
 * clientId ham yozib qo'yiladi — shu sabab boshqa qurilmadan kirganda
 * eski progress (XP, seriya) o'z-o'zidan tiklanadi.
 */
export function saveSession(token: string, clientId: string, role: Role = "USER") {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem("tirik-tarix-client-id", clientId);
  localStorage.setItem(ROLE_KEY, role);
}

const ROLE_KEY = "tirik-tarix-role";

/**
 * Sessiya roli — interfeys o'qituvchi kabinetiga havolani shunga qarab
 * ko'rsatadi. Bu faqat KO'RSATISH uchun: haqiqiy ruxsatni server JWT dagi
 * roldan tekshiradi, localStorage ni o'zgartirish hech narsa ochmaydi.
 */
export function getRole(): Role {
  if (typeof window === "undefined" || !getToken()) return "USER";
  const r = localStorage.getItem(ROLE_KEY);
  return r === "TEACHER" || r === "ADMIN" ? r : "USER";
}

/** O'qituvchi paneli sessiyasi kalitlari (lib/teacher.ts ham shularni ishlatadi). */
export const TEACHER_TOKEN_KEY = "tirik-tarix-teacher-token";
export const TEACHER_NAME_KEY = "tirik-tarix-teacher-name";

/**
 * Chiqish: token o'chadi, foydalanuvchi o'z clientId si bilan mehmon bo'lib qoladi.
 * Panel sayt tokenini «qarz olgan» bo'lsa (B51, adoptSiteSession) uning nusxasi ham
 * o'chadi — aks holda o'qituvchi chiqqandan keyin ham shu kompyuterdan /oqituvchi
 * ochiq qolardi. Alohida kirilgan panel sessiyasiga (boshqa token) tegilmaydi.
 * Tugallanmagan sinovlar, ajdod bilan suhbat va saqlangan sinf kodi ham tozalanadi:
 * umumiy kompyuterda keyingi bola ko'rmasin.
 */
export function logout() {
  const siteToken = localStorage.getItem(TOKEN_KEY);
  if (siteToken && localStorage.getItem(TEACHER_TOKEN_KEY) === siteToken) {
    localStorage.removeItem(TEACHER_TOKEN_KEY);
    localStorage.removeItem(TEACHER_NAME_KEY);
  }
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(ROLE_KEY);
  clearAllQuizzes();
  clearAllTranscripts();
  clearInviteCode();
}

/** Himoyalangan endpointlar uchun — Authorization sarlavhasi bilan. */
export async function authApi<T>(path: string, init?: RequestInit): Promise<T> {
  const token = getToken();
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init?.headers,
    },
  });
  if (!res.ok) {
    let message = `API xatosi: ${res.status}`;
    try {
      const body = await res.json();
      if (body?.message) message = body.message;
    } catch {
      // javob JSON emas — standart xabar qoladi
    }
    // HTTP kodi — chaqiruvchi «topilmadi» (404) va server/tarmoq xatosini ajrata olishi uchun
    throw Object.assign(new Error(message), { status: res.status });
  }
  // Ba'zi endpointlar (masalan, DELETE /api/classroom/leave) 200 bilan bo'sh
  // tana qaytaradi — bo'shni JSON deb o'qish «Unexpected end of JSON input»
  // beradi va muvaffaqiyatli amal xato bo'lib ko'rinadi.
  const text = await res.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

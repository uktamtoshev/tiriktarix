// Tirik tarix backend API mijozi.

import { clearAllQuizzes } from "@/lib/quizStorage";
import { clearAllTranscripts } from "@/lib/chatHistory";
import { clearAllDecks } from "@/lib/flashcards";
import { clearInviteCode } from "@/lib/classInvite";
import { clearTodoBadge } from "@/lib/todo";
import { currentLang, type Lang } from "@/lib/lang";
import { invalidate, revalidate } from "@/lib/cache";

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
  // Inglizcha matn (V404). null — o'zbekcha asl ko'rsatiladi.
  nameEn?: string | null;
  descriptionEn?: string | null;
  biographyEn?: string | null;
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
  /**
   * Ruscha tarjimai hol va qisqacha ma'lumot (V348, avval biographies.ru.ts faylida edi).
   * Ro'yxatda yo'q — faqat bitta ajdod so'rovida. null — o'zbekcha asl ko'rsatiladi.
   */
  biographyRu?: string | null;
  summaryRu?: string | null;
  /** Buyuklik darajasi (V311): S — timsollar, A — yirik siymolar, B — tanish, C — qolganlar. */
  fameTier: "S" | "A" | "B" | "C";
  /** Daraja ichidagi tartib (0–100), kattasi yuqorida. */
  fameScore: number;
  // Inglizcha matn (V404). null — o'zbekcha asl ko'rsatiladi.
  nameEn?: string | null;
  titleEn?: string | null;
  bioEn?: string | null;
  greetingEn?: string | null;
  portraitCaptionEn?: string | null;
  biographyEn?: string | null;
  summaryEn?: string | null;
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
  titleEn?: string | null;
  descriptionEn?: string | null;
  locationEn?: string | null;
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
  // Inglizcha matn (V357+). null — o'zbekcha asl; metodist tekshirmagan.
  topicEn?: string | null;
  questionEn?: string | null;
  factEn?: string | null;
  detailEn?: string | null;
};

export type QuizQuestion = {
  id: number;
  questionUz: string;
  options: string[];
  // ===== Ruscha matn (V108). Variantlar tartibi asl massiv bilan bir xil. =====
  questionRu: string | null;
  optionsRu: string[] | null;
  questionEn?: string | null;
  optionsEn?: string[] | null;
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
  // ===== B22: javobdan so'ng havolalar va izoh zaxirasi. Eski javoblarda yo'q. =====
  /** Tasdiqlangan fakt kartochkasi (yo'q bo'lsa null) — «Kartani o'qish» havolasi. */
  factCardId?: number | null;
  /** Kartochka matni: izoh bo'sh bo'lsa shu ko'rsatiladi. */
  factUz?: string | null;
  factRu?: string | null;
  /** Savol qahramonga bog'langan bo'lsa — «Ajdoddan so'rash» havolasi. */
  heroSlug?: string | null;
  heroNameUz?: string | null;
  heroNameRu?: string | null;
  /** Shu savolda maslahat ishlatilgan (XP yarim). */
  hintUsed?: boolean;
  explanationEn?: string | null;
  factEn?: string | null;
  heroNameEn?: string | null;
};

/** GET /api/quiz/hint/{id}: kartochkaning birinchi mos jumlasi (ruscha yo'q bo'lsa hintRu null). */
export type QuizHint = {
  questionId: number;
  hintUz: string;
  hintRu: string | null;
  factCardId: number | null;
  hintEn?: string | null;
};

/** /api/quiz/submit javobi: hintUsed ixtiyoriy, lekin mijoz doim yuboradi. */
export type AnswerItem = {
  questionId: number;
  chosenIndex: number;
  hintUsed: boolean;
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
  /** Avvalgi eng yaxshi natijadan o'tildi — XP bandning yarmi (V339). */
  recordBeaten: boolean;
  /** Avvalgi eng yaxshi natija, foizda; birinchi urinishda null. */
  bestBeforePct: number | null;
  /** Shu testdagi eng uzun ketma-ket to'g'ri javoblar. */
  bestStreak: number;
  /** Seriya uchun qo'shilgan XP (xpEarned ichida): har 5 ta ketma-ket = +1, ko'pi bilan +5. */
  streakBonusXp: number;
  /** Qalqon o'tkazib yuborilgan kunni yopdi — seriya saqlandi (V344). */
  shieldUsed: boolean;
  /** Sinovdan keyingi qalqonlar soni (0–2). */
  streakShields: number;
  /** Bugun erishilgan yangi seriya bosqichi (3/7/14/30/100); 0 — yo'q. */
  milestone: number;
  /** Shu sinov uchun (xatosiz test) qalqon berildi — natija ekranida tushuntiriladi. */
  shieldGranted?: boolean;
};

/** Mavzu bo'yicha eng yaxshi natija: barcha qiyinliklar va urinishlar birga (V339). */
export type BestScore = {
  /** «era:temuriylar», «hero:amir-temur» yoki «film:9». */
  baseScope: string;
  bestScore: number;
  total: number;
  bestPct: number;
  attempts: number;
};

export function fetchBestScores(): Promise<BestScore[]> {
  return authApi<BestScore[]>(`/api/quiz/best/${getClientId()}`);
}

// ===== Mikro-dars (B71): 3 daqiqalik «kartochkalar -> savollar -> +XP» =====

/**
 * Bitta dars: davr/qahramon kartochkalarining porsiyasi (4-6 ta, «Batafsil»siz)
 * va 2-3 ta savol. `scope` ni mijoz o'zgartirmay `/api/quiz/submit` ga yuboradi.
 */
export type Lesson = {
  /** «era:temuriylar» yoki «hero:amir-temur». */
  topic: string;
  /** Joriy dars raqami, 0 dan. */
  index: number;
  total: number;
  /** Barcha darslar o'tilgan — bu takrorlash. */
  cycleDone: boolean;
  cards: FactCard[];
  questions: QuizQuestion[];
  /** «lesson:era:temuriylar:3». */
  scope: string;
};

export function fetchNextLesson(kind: "era" | "hero", key: string): Promise<Lesson> {
  return api<Lesson>(
    `/api/lessons/${kind}/${encodeURIComponent(key)}/next?clientId=${encodeURIComponent(getClientId())}`,
  );
}

const LAST_ERA_KEY = "tirik-last-era";

/** Oxirgi ko'rilgan davr kodi — «Bugun» blokidagi Mikro-dars shunga olib boradi. */
export function rememberLastEra(code: string): void {
  try {
    localStorage.setItem(LAST_ERA_KEY, code);
  } catch {
    // maxfiy rejim: eslab qolinmaydi, boshqa hech narsa buzilmaydi
  }
}

export function readLastEra(): string | null {
  try {
    const code = localStorage.getItem(LAST_ERA_KEY);
    return code && /^[\w-]+$/.test(code) ? code : null;
  } catch {
    return null;
  }
}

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
  /** Seriyani saqlovchi qalqonlar (0–2), V344. */
  streakShields: number;
  /** Bugun qalqon o'tkazib yuborilgan kunni yopdi. */
  shieldUsedToday: boolean;
  /** Bayrami hali ko'rilmagan seriya bosqichi (3/7/14/30/100); 0 — yo'q. */
  pendingMilestone: number;
  /** Oxirgi 7 kun (kun-6 … bugun, Toshkent): faol bo'ldimi. */
  weekDays: boolean[];
  /** Ochilmagan o'qituvchi xatlari (B30) — sarlavhadagi konvert; eski serverda yo'q. */
  unseenAwards?: number;
  /** Sinf raqami (V350, B34); begonaga va eski serverda null/yo'q. */
  grade?: number | null;
};

/** Bola seriya bosqichi bayramini ko'rdi: ekran shu bosqich uchun qayta chiqmaydi. */
export function markMilestoneSeen(milestone: number): Promise<Profile> {
  // Token bilan: hisobga bog'langan profilni faqat egasi o'zgartiradi
  return authApi<Profile>(`/api/profile/${getClientId()}/milestone-seen`, {
    method: "POST",
    body: JSON.stringify({ milestone }),
  });
}

/** Unvonlar zinapoyasining pog'onasi (V107) — `/api/ranks`. */
export type Rank = {
  minLevel: number;
  nameUz: string;
  nameRu: string | null;
  emoji: string;
  nameEn?: string | null;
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
  titleEn?: string | null;
  descriptionEn?: string | null;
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

// ===================== O'qituvchi maqtovi: «xatlar» (B30) =====================

/** Bolaga yuborilgan maqtov (GET /api/profile/{clientId}/awards). `titleRu` null — o'zbekchasi ko'rsatiladi. */
export type TeacherAwardView = {
  id: number;
  skillCode: string;
  emoji: string;
  titleUz: string;
  titleRu: string | null;
  xp: number;
  /** O'qituvchining qo'shimcha matni (≤300), yo'q bo'lsa null. */
  text: string | null;
  createdAt: string;
  /** Xat ochilgan. */
  seen: boolean;
  /** «Rahmat» aytilgan. */
  thanked: boolean;
  /** Faqat o'qituvchining foydalanuvchi nomi. */
  teacherName: string | null;
};

/** Hamma maqtovlar: ochilmaganlari birinchi. Hisobga bog'langan profilni faqat egasi o'qiydi (token ketadi). */
export function fetchAwards(): Promise<TeacherAwardView[]> {
  return authApi<TeacherAwardView[]>(`/api/profile/${getClientId()}/awards`);
}

/** Xat ochildi (takroriy chaqiruv xavfsiz). */
export function markAwardSeen(id: number): Promise<TeacherAwardView> {
  return authApi<TeacherAwardView>(`/api/profile/${getClientId()}/awards/${id}/seen`, { method: "POST" });
}

/** «Rahmat» — yagona javob: matn yo'q, chat yo'q. */
export function thankAward(id: number): Promise<TeacherAwardView> {
  return authApi<TeacherAwardView>(`/api/profile/${getClientId()}/awards/${id}/thanks`, { method: "POST" });
}

// ===================== «Keyingi qadam»: shaxsiy tavsiyalar (B07) =====================

/** Tavsiya turi. Server yangi tur qo'shsa ham UI yiqilmasligi kerak (nomalum tur — umumiy belgi). */
export type NextStepKind = "ASSIGNMENT" | "WEAK_TOPIC" | "MASTER" | "NEXT_ERA" | "HERO_TALK" | "FILM";

export type NextStep = {
  kind: NextStepKind;
  titleUz: string;
  titleRu: string | null;
  hintUz: string;
  hintRu: string | null;
  titleEn?: string | null;
  hintEn?: string | null;
  /** Ichki yo'l: «/testlar?davr=temuriylar», «/qahramonlar/amir-temur»... */
  href: string;
  /** «+N XP gacha» ishorasi; 0 — ko'rsatilmaydi. */
  xpHint: number;
  /** 1 — eng muhim. */
  priority: number;
};

/** GET /api/profile/{clientId}/next-steps — 3–5 kartochka, muhimlik tartibida. */
export function fetchNextSteps(): Promise<NextStep[]> {
  return authApi<NextStep[]>(`/api/profile/${getClientId()}/next-steps`);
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

// ===================== Xatolar daftari (B11) =====================

/**
 * GET /api/review/{clientId}/summary — ochiq xatolar, takrorlashga tayyorlari, yopilganlari.
 * Daftar chaqiruvlari `authApi` bilan: hisobga bog'langan profilni server faqat egasiga beradi
 * (token ketadi); mehmon tokensiz ishlayveradi.
 */
export type ReviewSummary = {
  open: number;
  due: number;
  closedTotal: number;
};

/** Daftardagi takrorlash natijasi: oddiy natija + nechta xato yopildi. */
export type ReviewResult = SubmitResult & { closedCount: number };

export function fetchReviewSummary(): Promise<ReviewSummary> {
  return authApi<ReviewSummary>(`/api/review/${getClientId()}/summary`);
}

/**
 * Takrorlash savollari. `ids` berilmasa — muddati yetgan xatolar (10 tagacha);
 * berilsa — aynan shu savollar (muddat tekshirilmaydi).
 */
export function fetchReviewQuiz(ids?: number[]): Promise<QuizQuestion[]> {
  const query = ids && ids.length > 0 ? `?ids=${ids.join(",")}` : "";
  return authApi<QuizQuestion[]>(`/api/review/${getClientId()}/quiz${query}`);
}

export function submitReview(
  answers: { questionId: number; chosenIndex: number }[]
): Promise<ReviewResult> {
  return authApi<ReviewResult>(`/api/review/${getClientId()}/submit`, {
    method: "POST",
    body: JSON.stringify({ answers }),
  });
}

// ===================== O'qituvchi topshiriqlari (B27) =====================

/** Topshiriq turi. Server ro'yxatni o'zi beradi — noma'lum tur chizilganda yiqilmasligi kerak. */
export type AssignmentKind = "QUIZ_ERA" | "QUIZ_HERO" | "FILM" | "HERO_TALK" | "CARDS" | "QUESTIONS" | "GAME";

/** Bola holati: talab bajarilgan / qisman (natija chegaradan past) / boshlanmagan. */
export type AssignmentStatus = "DONE_THRESHOLD" | "DONE" | "NOT_STARTED";

/** GET /api/classroom/assignments/mine — bolaning o'z topshirig'i. */
export type MyAssignment = {
  id: number;
  kind: AssignmentKind;
  scope: string;
  titleUz: string;
  /** null — o'qituvchi sarlavhani o'zi yozgan, ruscha varianti yo'q. */
  titleRu: string | null;
  dueAt: string;
  /** Foizda; null — bajarilgani yetarli. */
  minScore: number | null;
  bonusXp: number;
  status: AssignmentStatus;
  bestScorePct: number | null;
  completedAt: string | null;
  late: boolean;
  /** «Boshlash» tugmasi olib boradigan sahifa. */
  href: string;
  /** O'yin-topshiriq (B90): yig'ilgan ball va maqsad; boshqa turlarda null / eski serverda yo'q. */
  points?: number | null;
  goalPoints?: number | null;
  /** Halol nazorat (B91); eski serverda yo'q. `answersHidden` — yuborilgan, natija muddatdan keyin. */
  revealAfterDue?: boolean;
  answersHidden?: boolean;
  /** Muddat o'tdi va bola yuborgan: tahlil ochiq. */
  reviewReady?: boolean;
};

/**
 * Bolaning topshiriqlari. YON TA'SIR (server): bajarilganlar yoziladi va bonus
 * XP beriladi — shuning uchun faqat bola ko'rishi kerak bo'lgan joyda chaqiriladi.
 */
export function fetchMyAssignments(): Promise<MyAssignment[]> {
  return authApi<MyAssignment[]>("/api/classroom/assignments/mine");
}

// ============================ «Vazifalar» (B28) ============================

/** Bitta ish: o'qituvchi topshirig'i yoki kunlik topishmoq. */
export type TodoItem = {
  id: string;
  kind: "ASSIGNMENT" | "RIDDLE" | "STREAK";
  titleUz: string;
  /** Doim to'ldirilgan (ruscha yo'q bo'lsa — o'zbekcha sarlavha). */
  titleRu: string;
  /** null — muddati yo'q (topishmoq). */
  dueAt: string | null;
  link: string;
  status: "ASSIGNED" | "OVERDUE" | "DONE";
  /** Muddatigacha 48 soatdan kam (faqat ASSIGNED). */
  soon: boolean;
  scorePct: number | null;
  assignmentId: number | null;
  /** Topshiriq turi (B90): «GAME» — o'yin-topshiriq; eski serverda yo'q. */
  assignmentKind?: AssignmentKind | null;
  /** O'yin-topshiriq: yig'ilgan ball va maqsad. */
  points?: number | null;
  goalPoints?: number | null;
  /** Halol nazorat (B91): yuborilgan, natija muddat tugagach ochiladi. */
  answersHidden?: boolean;
};

export type StreakInfo = { days: number; activeToday: boolean; atRisk: boolean };

/** GET /api/classroom/todo — o'quvchining barcha ishlari bitta javobda. */
export type TodoBoard = {
  assigned: TodoItem[];
  overdue: TodoItem[];
  done: TodoItem[];
  riddle: TodoItem | null;
  streak: StreakInfo;
  now: string;
};

/** Bir vaqtdagi `fetchTodo` chaqiruvlari shuncha ms ichida bitta javobni baham ko'radi. */
const TODO_SHARE_MS = 4000;
let todoShared: { key: string; at: number; promise: Promise<TodoBoard>; settled: boolean } | null = null;

/**
 * Bolaning ishlar ro'yxati. YON TA'SIR (server, `assignments/mine` kabi): bajarilgan
 * topshiriqlar yoziladi va bonus XP beriladi.
 */
export function fetchTodo(fresh = false): Promise<TodoBoard> {
  const key = getToken() ?? "";
  const now = Date.now();
  // Shapka, «Bugun» va /vazifalar bir paytda so'raydi: bitta so'rov hammaga yetadi.
  // `fresh` (XP/xabar voqeasidan keyin) tugagan javobni emas, faqat yo'ldagi so'rovni baham ko'radi.
  if (todoShared && todoShared.key === key) {
    if (!todoShared.settled || (!fresh && now - todoShared.at < TODO_SHARE_MS)) {
      return todoShared.promise;
    }
  }
  const promise = authApi<TodoBoard>("/api/classroom/todo");
  const entry = { key, at: now, promise, settled: false };
  void promise.then(
    () => {
      entry.settled = true;
    },
    () => {
      entry.settled = true;
    },
  );
  todoShared = entry;
  // Xato keshda qolmasin — keyingi chaqiruv qayta urinadi
  promise.catch(() => {
    if (todoShared === entry) todoShared = null;
  });
  return promise;
}

/** Chiqishda yoki hisob almashganda umumiy javob eskirmasin (testlar uchun ham). */
export function resetTodoCache(): void {
  todoShared = null;
}

/** Topshiriq sahifasi holati (B91): yechish / yuborilgan (yopiq) / muddat o'tdi / tahlil tayyor. */
export type SheetState = "OPEN" | "SUBMITTED" | "LOCKED" | "REVEALED";

/** GET /api/classroom/assignments/{id}/sheet — savollar faqat OPEN da (to'g'ri javobsiz). */
export type AssignmentSheet = {
  id: number;
  kind: AssignmentKind;
  titleUz: string;
  titleRu: string | null;
  dueAt: string;
  revealAfterDue: boolean;
  perPupilVariant: boolean;
  state: SheetState;
  questions: QuizQuestion[];
};

/** GET /api/classroom/assignments/{id}/review — halol nazorat tahlili (muddatdan keyin). */
export type AssignmentRevealView = {
  id: number;
  titleUz: string;
  titleRu: string | null;
  score: number;
  total: number;
  submittedAt: string | null;
  questions: QuizQuestion[];
  reviews: AnswerReview[];
};

/** Topshiriq sahifasi: holat va (OPEN da) bolaning savollari — o'z varianti bo'lsa, faqat uniki. */
export function fetchAssignmentSheet(id: number): Promise<AssignmentSheet> {
  return authApi<AssignmentSheet>(`/api/classroom/assignments/${id}/sheet`);
}

/** Halol nazorat tahlili: muddatgacha 409, natija yo'q — 404. */
export function fetchAssignmentReveal(id: number): Promise<AssignmentRevealView> {
  return authApi<AssignmentRevealView>(`/api/classroom/assignments/${id}/review`);
}

/** Topshiriq savollariga javoblar: XP yo'q, javoblar topshiriq hisobiga yoziladi. */
export function submitAssignmentAnswers(
  id: number,
  answers: { questionId: number; chosenIndex: number; hintUsed?: boolean }[]
): Promise<SubmitResult> {
  return authApi<SubmitResult>(`/api/classroom/assignments/${id}/submit`, {
    method: "POST",
    body: JSON.stringify({ answers }),
  });
}

/**
 * Flesh-kartalar to'plami tugaganini yozadi (CARDS topshirig'i uchun fakt).
 * Token yo'q bo'lsa — hech narsa qilmaydi; xatolar yutiladi: kartalar bu
 * so'rovga bog'liq emas.
 */
export async function reportCardSession(scope: string, cards: number): Promise<void> {
  if (!getToken()) return;
  try {
    await authApi<void>("/api/classroom/cards-session", {
      method: "POST",
      body: JSON.stringify({ scope, cards }),
    });
  } catch {
    // jim: kartalar ishini buzmaymiz
  }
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
  /** Qahramon/maskot — faqat sinf reytingida (podium va o'z qator); umumiy jadvalda yo'q. */
  avatar?: ClassPupil["avatar"];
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

/** «Sinfim» reytingi (B25): sinfdoshlar, o'z o'rnim va haftalik podium. */
export type ClassLeaderboard = {
  period: LeaderboardPeriod;
  classroomId: number;
  classroomName: string;
  classSize: number;
  /** O'quvchining sinfdagi o'rni (1 dan). */
  classRank: number;
  /** Butun sinf, tanlangan davr bo'yicha — XP si 0 bo'lganlar ham bor. */
  rows: LeaderboardRow[];
  /** Haftalik uchlik (davrdan mustaqil), faqat XP olganlar — 0..3 ta. */
  podium: LeaderboardRow[];
  me: LeaderboardRow;
};

/**
 * Sinf reytingi. Sinfsiz o'quvchi uchun server 200 va bo'sh tana qaytaradi —
 * u yerda `null` qaytadi (shunda sahifa kirish formasini ko'rsatadi).
 * `authApi`: bo'sh javobni `api()` JSON deb o'qib yiqilardi.
 */
export async function fetchClassLeaderboard(period: "WEEK" | "ALL"): Promise<ClassLeaderboard | null> {
  // So'rovchi tokendan aniqlanadi (clientId parametri yo'q — u reytingda ochiq «kalit»)
  const params = new URLSearchParams({ period });
  const data = await authApi<ClassLeaderboard | null | undefined>(`/api/leaderboard/class?${params}`);
  return data ?? null;
}

export type ChatAnswer = {
  answerUz: string;
  /**
   * Ruscha javob (V335): kartochkaning ruscha fakti yoki ruscha rad javobi.
   * null — ruscha matn yo'q, interfeys o'zbekchasini ko'rsatadi. Ovoz har
   * doim `answerUz` dan o'qiladi — ajdod ovozi o'zbekcha.
   */
  answerRu: string | null;
  /**
   * Inglizcha javob: faqat so'rovda `lang: "en"` yuborilganda. Rad javoblari — qat'iy matn,
   * fakt javobi — modelning kartochka asosidagi tarjimasi (metodist tasdiqlamagan). null —
   * interfeys o'zbekchasini ko'rsatadi.
   */
  answerEn?: string | null;
  refusalType: "NONE" | "NO_FACT" | "OFF_TOPIC";
  source: string | null;
  /** Suhbat uchun XP (B19): ajdodning kunning birinchi fakt javobida 2, qolganda 0. */
  xpEarned: number;
};

/**
 * «Meni sinab ko'r» (B19): ajdod suhbatda aytganidan savol beradi.
 * Ruscha maydonlar null bo'lishi mumkin — interfeys o'zbekchasini ko'rsatadi.
 */
export type ProbeQuestion = {
  probeId: number;
  factCardId: number;
  questionUz: string;
  questionRu: string | null;
  optionsUz: string[];
  optionsRu: string[] | null;
  questionEn?: string | null;
  optionsEn?: string[] | null;
  /** Suhbatda shu paytgacha javob berilgan savollar soni. */
  answered: number;
};

/** Javob natijasi: kartochka matni va manbasi har doim qaytadi (to'g'ri javobda ham). */
export type ProbeResult = {
  correct: boolean;
  factUz: string;
  factRu: string | null;
  factEn?: string | null;
  source: string | null;
  xpEarned: number;
  totalXp: number;
  answered: number;
};

/** Yangi tekshiruv savoli. Kartochka yetarli bo'lmasa server 404 beradi. */
export function startProbe(slug: string): Promise<ProbeQuestion> {
  return api<ProbeQuestion>(`/api/chat/${encodeURIComponent(slug)}/probe`, {
    method: "POST",
    body: JSON.stringify({ clientId: getClientId() }),
  });
}

/** Javob: variant tartibi YOKI erkin matn (ikkinchisi null). */
export function answerProbe(
  slug: string,
  probeId: number,
  chosenIndex: number | null,
  text: string | null,
): Promise<ProbeResult> {
  return api<ProbeResult>(`/api/chat/${encodeURIComponent(slug)}/probe/answer`, {
    method: "POST",
    body: JSON.stringify({ clientId: getClientId(), probeId, chosenIndex, text }),
  });
}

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

/**
 * O'qish (GET) so'rovi shuncha vaqtda javob bermasa to'xtatiladi. Og'ir ro'yxatlar
 * (ajdodlar ~0.7 MB, filmlar, voqealar) sust 2G / maktab Wi-Fi da ham yuklanishi
 * uchun uzoq; osilib qolishni to'sish — maqsad.
 */
export const API_TIMEOUT_MS = 45_000;

/**
 * Yozuvchi so'rovlar (POST/PUT/PATCH/DELETE: sinov yuborish, ajdod javobi — til modeli)
 * uchun uzoqroq: server amalni bajarib bo'lgan bo'lsa-yu, mijoz uzib qo'ysa — XP
 * allaqachon berilgan, qayta urinish esa «mashq» ko'rinadi.
 */
export const API_WRITE_TIMEOUT_MS = 60_000;

/** So'rov usuli va chaqiruvchining xohishiga qarab taymaut. */
function timeoutFor(init: RequestInit | undefined, opts: { timeoutMs?: number } | undefined): number {
  if (opts?.timeoutMs !== undefined) return opts.timeoutMs;
  const method = (init?.method ?? "GET").toUpperCase();
  return method === "GET" || method === "HEAD" ? API_TIMEOUT_MS : API_WRITE_TIMEOUT_MS;
}

/** Xato turi: tarmoq yo'q, server juda sekin, server xato kodi qaytardi. */
export type ApiErrorKind = "offline" | "timeout" | "http";

const API_ERROR_TEXT: Record<Lang, Record<ApiErrorKind, (status?: number) => string>> = {
  uz: {
    offline: () => "Aloqa yo'q. Internetni tekshirib, qayta urinib ko'r.",
    timeout: () => "Server juda sekin javob beryapti. Birozdan so'ng qayta urinib ko'r.",
    http: (status) => `Nimadir buzildi (${status ?? "?"}). Qayta urinib ko'r.`,
  },
  ru: {
    offline: () => "Нет связи. Проверь интернет и попробуй ещё раз.",
    timeout: () => "Сервер отвечает слишком долго. Попробуй чуть позже.",
    http: (status) => `Что-то сломалось (${status ?? "?"}). Попробуй ещё раз.`,
  },
  en: {
    offline: () => "No connection. Check your internet and try again.",
    timeout: () => "The server is taking too long to respond. Try again in a moment.",
    http: (status) => `Something broke (${status ?? "?"}). Try again.`,
  },
};

/** Bolaga ko'rsatiladigan xato matni — tanlangan tilda (til o'zgarsa, qayta hisoblanadi). */
export function apiErrorText(kind: ApiErrorKind, lang: Lang, status?: number): string {
  return (API_ERROR_TEXT[lang] ?? API_ERROR_TEXT.uz)[kind](status);
}

/**
 * Tarmoq xatosi: xabar bolalarcha, `kind` esa kod uchun (OfflineNotice sarlavhani
 * shundan tanlaydi). `http` bo'lsa `status` ham bor.
 */
export class ApiError extends Error {
  kind: ApiErrorKind;
  status?: number;

  constructor(kind: ApiErrorKind, status?: number, message?: string) {
    super(message ?? apiErrorText(kind, currentLang(), status));
    this.name = "ApiError";
    this.kind = kind;
    this.status = status;
  }
}

/** Brauzer o'zi «internet yo'q» deb turibdimi. */
export function isOffline(): boolean {
  return typeof navigator !== "undefined" && navigator.onLine === false;
}

/**
 * fetch + taymaut + xatolarni tasniflash. Muvaffaqiyatsiz holatda ApiError
 * (offline/timeout) tashlaydi; `res.ok` tekshiruvi chaqiruvchida.
 * `work` fetch javobini o'qiydi — taymaut tana o'qilguncha ham amal qiladi.
 */
async function timedFetch<R>(
  url: string,
  init: RequestInit | undefined,
  timeoutMs: number,
  work: (res: Response) => Promise<R>,
): Promise<R> {
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);
  // Chaqiruvchining o'z signali ham to'xtatishi mumkin (masalan, sahifadan chiqib ketish).
  const outer = init?.signal;
  const forward = () => controller.abort();
  if (outer) {
    if (outer.aborted) controller.abort();
    else outer.addEventListener("abort", forward, { once: true });
  }
  try {
    const res = await fetch(url, { ...init, signal: controller.signal });
    return await work(res);
  } catch (err) {
    if (err instanceof ApiError) throw err;
    const name = (err as { name?: string } | null)?.name;
    if (name === "AbortError") {
      // O'zimiz to'xtatgan bo'lsa — taymaut; chaqiruvchi to'xtatgan bo'lsa — o'zi biladi.
      if (timedOut) throw new ApiError("timeout");
      throw err;
    }
    if (err instanceof TypeError || isOffline()) throw new ApiError("offline");
    throw err;
  } finally {
    clearTimeout(timer);
    outer?.removeEventListener("abort", forward);
  }
}

/**
 * So'rov sarlavhalari. `Content-Type: application/json` FAQAT tana bo'lganda qo'yiladi:
 * tanasiz GET brauzer uchun «oddiy so'rov» bo'lib qoladi — oldindan OPTIONS (preflight)
 * yuborilmaydi, sust tarmoqda har sahifada bitta aylanma kamroq (B44).
 * `extra` (masalan, Authorization) keyin, chaqiruvchining o'z sarlavhalari oxirida qo'shiladi.
 */
export function jsonHeaders(
  init?: RequestInit,
  extra?: Record<string, string>,
): Record<string, string> {
  const hasBody = init?.body !== undefined && init.body !== null;
  return {
    ...(hasBody ? { "Content-Type": "application/json" } : {}),
    ...extra,
    ...(init?.headers as Record<string, string> | undefined),
  };
}

/**
 * Yozuvchi so'rovdan keyin umumiy keshni yangilash: avatar o'zgarsa sarlavhadagi
 * rasm, profil o'zgarsa (bosqich ko'rildi, xat ochildi) sarlavhadagi belgilar.
 * Qiymat o'chirilmaydi — yangi javob kelguncha eskisi turadi.
 */
function afterWrite(path: string, init?: RequestInit): void {
  const method = (init?.method ?? "GET").toUpperCase();
  if (method === "GET" || method === "HEAD") return;
  if (path.startsWith("/api/avatar")) revalidate("avatar");
  else if (path.startsWith("/api/profile/")) revalidate("profile:");
  // Sinfga qo'shilish/chiqish: sinfga bog'liq bo'limlar (menyu, «Vazifalar») darhol yangilansin
  else if (path.startsWith("/api/classroom/join") || path.startsWith("/api/classroom/leave")) {
    revalidate("sinf:");
    // Juft seriya (B89): sinf almashsa juftlik yopilgan bo'lishi mumkin
    revalidate("juft:");
  }
  // Juft seriya (B89): har amaldan keyin karta va «Bugun» qatori holatni qayta o'qiydi
  else if (path.startsWith("/api/classroom/pair")) revalidate("juft:");
}

/**
 * Egasini token bilan tekshiradigan yo'llar (public `api()` ham token yuboradi): server hisobga
 * bog'langan profilga clientId bo'yicha yozishni faqat egasiga ruxsat beradi — sinov, o'yin va
 * film natijalari, o'z kartalari ham shu yerda (aks holda bog'langan bola 403 olardi).
 */
export const OWNER_PATHS =
  /^\/api\/(?:(?:profile|chat|quiz\/hero|games|films|own-cards)\/|quiz\/submit(?:$|\?))/;

export async function api<T>(
  path: string,
  init?: RequestInit,
  opts?: { timeoutMs?: number },
): Promise<T> {
  // clientId bo'yicha shaxsiy ma'lumot yo'llari (profil, ajdod sinovi, suhbatdan test): hisobga
  // bog'langan profilni server faqat egasiga to'liq beradi (begonaga — qisqartirilgan shakl yoki
  // 403). Shuning uchun bu yo'llarga token qo'shiladi (bo'lsa).
  const token = OWNER_PATHS.test(path) ? getToken() : null;
  return timedFetch(
    `${API_URL}${path}`,
    {
      ...init,
      headers: jsonHeaders(init, token ? { Authorization: `Bearer ${token}` } : undefined),
    },
    timeoutFor(init, opts),
    async (res) => {
      if (!res.ok) {
        dropStaleSession(res.status, token, path);
        throw new ApiError("http", res.status);
      }
      const data = (await res.json()) as T;
      afterWrite(path, init);
      return data;
    },
  );
}

/**
 * Token bilan yuborilgan so'rovga 401 keldi — token yaroqsiz (muddati o'tgan yoki eski
 * kalit bilan imzolangan). Aks holda sayt «kirgan, lekin hammasi yiqiladi» holatida
 * qolardi: sarlavhada «Chiqish», har so'rov xato. Oddiy chiqish kabi sessiya tozalanadi
 * va sarlavha xabardor qilinadi (u 'tirik-xp' da kirish belgisini qayta o'qiydi).
 *
 * - token yuborilmagan so'rov tegilmaydi (mehmonning 401 i — «kirish kerak», sessiya yo'q);
 * - kirish so'rovining 401 i — noto'g'ri parol, sessiya emas;
 * - eski so'rovning kech javobi yangi kirishni o'chirmasin: token hali o'sha bo'lsagina.
 */
function dropStaleSession(status: number, sentToken: string | null, path: string): void {
  if (status !== 401 || !sentToken || typeof window === "undefined") return;
  if (path.startsWith("/api/auth/login")) return;
  if (getToken() !== sentToken) return;
  logout();
  window.dispatchEvent(new Event("tirik-xp"));
}

/**
 * Bellashuv chaqiruvlari.
 *
 * NEGA ALOHIDA. Bu yerda serverning O'Z xabari kerak: «Bunday kodli bellashuv
 * topilmadi», «Bu bellashuvda joy band» — bolaga aynan shu matn ko'rsatiladi,
 * quruq «API xatosi: 404» emas. Umumiy `api()` esa faqat kodni qaytaradi.
 */
async function duelCall<T>(path: string, init?: RequestInit): Promise<T> {
  // Hisobga bog'langan profil bilan o'ynashni server faqat egasiga ruxsat beradi — token kerak
  const token = getToken();
  const res = await fetch(`${API_URL}/api/duel${path}`, {
    ...init,
    headers: jsonHeaders(init, token ? { Authorization: `Bearer ${token}` } : undefined),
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
  const data = await res.json();
  // Yozuvchi so'rov o'yinni tugatdi — XP/reyting o'zgargan, sarlavhadagi profil yangilansin
  // (GET-so'rov har soniyada keladi — uni hisobga olmaymiz)
  const writes = init?.method !== undefined && init.method.toUpperCase() !== "GET";
  if (writes && (data as { phase?: string } | null)?.phase === "FINISHED") revalidate("profile:");
  return data;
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
  nameEn?: string | null;
  descriptionEn?: string | null;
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
  titleEn?: string | null;
  synopsisEn?: string | null;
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
  /** Ism va familiya to'ldirilganmi (B34): yo'q bo'lsa sinfga qo'shilganda so'raladi. Eski serverda yo'q. */
  detailsComplete?: boolean;
  /** Sinf raqami (1–11), noma'lum bo'lsa null (V350). */
  grade?: number | null;
};

/**
 * Ma'lumotlarni keyin to'ldirish (B34): PATCH /api/auth/me/details. Hamma maydon ixtiyoriy;
 * yuborilmagan yoki bo'sh maydon o'zgarmaydi.
 */
export type DetailsRequest = {
  firstName?: string;
  lastName?: string;
  birthDate?: string;
  region?: string;
  district?: string;
  school?: string;
  grade?: number;
};

/** Hisob roli: o'quvchi, o'qituvchi (V320) yoki boshqaruv paneli egasi. */
export type Role = "USER" | "TEACHER" | "ADMIN";

/** O'qituvchi arizasi holati (B52): PENDING — metodist ko'rib chiqmoqda; null — ariza yo'q (oddiy o'quvchi). */
export type TeacherStatus = "PENDING" | "APPROVED" | "REJECTED";

export type AuthResponse = {
  token: string | null;
  clientId: string;
  username: string | null;
  profile: AuthProfile;
  role: Role;
  teacherStatus?: TeacherStatus | null;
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
  /** O'qituvchi maqtovlari soni (B30). */
  awardsTotal: number;
  /** Sinf egasi bugun (Toshkent) shu bolani maqtagan — kunlik cheklov. */
  awardedToday: boolean;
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
export type TopicStat = {
  scope: string; label: string; labelRu?: string | null; attempts: number; pupils: number; avgScorePct: number;
  /** Har bir o'quvchining mavzudagi eng yaxshi natijasi (B57) — jurnal jadvali uchun. */
  perPupil?: PupilTopicScore[] | null;
};

export type PupilTopicScore = { profileId: number; bestPct: number; attempts: number };

/**
 * Sinf bo'yicha bitta savol (B57). `distribution` — variantlar tartibida tanlanganlar soni,
 * OXIRGI element — javobsiz; yig'indi `attempts` ga teng.
 */
export type QuestionStat = {
  questionId: number;
  questionUz: string;
  questionRu: string | null;
  options: string[];
  optionsRu: string[] | null;
  correctIndex: number;
  factCardId: number | null;
  heroSlug: string | null;
  eraCode: string | null;
  scopeLabel: string | null;
  scopeLabelRu: string | null;
  attempts: number;
  pupils: number;
  wrongPct: number;
  distribution: number[];
  hintUsed: number;
};

export type HeroTalk = { slug: string | null; nameUz: string; nameRu?: string | null; conversations: number; last: string | null };

export type ClassReport = {
  classroom: TeacherClass;
  pupils: ClassPupil[];
  weeks: WeekActivity[];
  topics: TopicStat[];
  heroes: HeroTalk[];
  /** Eng qiyin savollar (B57); eski serverda yo'q bo'lishi mumkin. */
  hardestQuestions?: QuestionStat[];
  /** Hisobot davri, kun: 7 | 30 | 90. */
  days?: number;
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
  | "TALK_HEROES"
  | "TEACHER_AWARDS";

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
  nameEn?: string | null;
  descriptionEn?: string | null;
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
export type UnlockedItem = {
  code: string;
  nameUz: string;
  nameRu?: string | null;
  nameEn?: string | null;
  slot: EquipSlot;
};

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY);
}

/**
 * Kirish/ro'yxatdan o'tgandan keyin sessiyani saqlaydi.
 * clientId ham yozib qo'yiladi — shu sabab boshqa qurilmadan kirganda
 * eski progress (XP, seriya) o'z-o'zidan tiklanadi.
 */
export function saveSession(
  token: string,
  clientId: string,
  role: Role = "USER",
  teacherStatus: string | null = null,
) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem("tirik-tarix-client-id", clientId);
  localStorage.setItem(ROLE_KEY, role);
  setTeacherStatus(teacherStatus);
  // Boshqa hisob/clientId: oldingi profil va avatar keshda qolmasin
  invalidate("profile:");
  invalidate("avatar");
  invalidate("sinf:");
}

const ROLE_KEY = "tirik-tarix-role";
const TEACHER_STATUS_KEY = "tirik-tarix-teacher-status";

/** O'qituvchi arizasi holatini eslab qoladi (null — ariza yo'q). Faqat KO'RSATISH uchun. */
export function setTeacherStatus(status: string | null | undefined) {
  try {
    if (status) localStorage.setItem(TEACHER_STATUS_KEY, status);
    else localStorage.removeItem(TEACHER_STATUS_KEY);
  } catch {
    // saqlash yopiq — interfeys oddiy bola ko'rinishida qoladi
  }
}

/**
 * Hisob o'qituvchilik arizasini bergan (kutilmoqda yoki rad etilgan), lekin roli hali USER.
 * Bunday hisobga bolalar mexanikasi (XP, seriya, maskot, «Vazifalar», sinf) ko'rsatilmaydi.
 * Faqat ko'rsatish uchun: ruxsatni server tekshiradi.
 */
export function isTeacherApplicant(): boolean {
  if (typeof window === "undefined" || !getToken()) return false;
  try {
    const status = localStorage.getItem(TEACHER_STATUS_KEY);
    return localStorage.getItem(ROLE_KEY) !== "TEACHER" && (status === "PENDING" || status === "REJECTED");
  } catch {
    return false;
  }
}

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
 * Chiqish: token o'chadi va YANGI mehmon clientId beriladi (eskisi hisobga bog'langan: uni qoldirsak
 * umumiy kompyuterda mehmon oldingi o'quvchining XP va seriyasini ko'rardi, XP ham unga yozilardi).
 * Qayta kirganda clientId serverdan tiklanadi (saveSession).
 * Panel sayt tokenini «qarz olgan» bo'lsa (B51, adoptSiteSession) uning nusxasi ham
 * o'chadi — aks holda o'qituvchi chiqqandan keyin ham shu kompyuterdan /oqituvchi
 * ochiq qolardi. Alohida kirilgan panel sessiyasiga (boshqa token) tegilmaydi.
 * Tugallanmagan sinovlar, ajdod bilan suhbat, flesh-kartalar kolodasi (oxirgi sinov
 * savollari) va saqlangan sinf kodi ham tozalanadi:
 * umumiy kompyuterda keyingi bola ko'rmasin.
 */
export function logout() {
  const siteToken = localStorage.getItem(TOKEN_KEY);
  if (siteToken && localStorage.getItem(TEACHER_TOKEN_KEY) === siteToken) {
    localStorage.removeItem(TEACHER_TOKEN_KEY);
    localStorage.removeItem(TEACHER_NAME_KEY);
  }
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem("tirik-tarix-client-id");
  localStorage.removeItem(ROLE_KEY);
  localStorage.removeItem(TEACHER_STATUS_KEY);
  clearAllQuizzes();
  clearAllTranscripts();
  clearAllDecks();
  clearInviteCode();
  clearTodoBadge();
  resetTodoCache();
  // Umumiy kompyuterda keyingi bola oldingisining sinfi, maskoti va mehmon ismini ko'rmasin
  // (lib/grade, lib/starter va /v/[code] kalitlari; ularni import qilsak aylanma bog'liqlik bo'ladi)
  for (const key of ["tirik-sinf", "tirik-boshlash-mascot", "tirik-boshlash-done", "tirik-guest-name"]) {
    try {
      localStorage.removeItem(key);
    } catch {
      // saqlash yopiq — o'chirish kerak ham emas
    }
  }
  invalidate("profile:");
  invalidate("avatar");
  invalidate("sinf:");
}

/**
 * Tokenni chiqmasdan qayta chiqarish (B52): metodist rolni bergach, hisob yangi
 * rol bilan davom etadi. Chaqiruvchi natijani saveSession() bilan saqlaydi.
 */
export function refreshSession(): Promise<AuthResponse> {
  return authApi<AuthResponse>("/api/auth/refresh", { method: "POST" });
}

/**
 * Rad etilgan o'qituvchi arizasini qayta yuborish (B52): yangi hisob ochmasdan, shu hisob
 * yana navbatga tushadi. Faqat REJECTED holatda; boshqasida server 409 qaytaradi.
 */
export function reapplyTeacher(): Promise<AuthResponse> {
  return authApi<AuthResponse>("/api/auth/me/teacher-request", { method: "POST" });
}

/** Himoyalangan endpointlar uchun — Authorization sarlavhasi bilan. */
export async function authApi<T>(
  path: string,
  init?: RequestInit,
  opts?: { timeoutMs?: number },
): Promise<T> {
  const token = getToken();
  return timedFetch(
    `${API_URL}${path}`,
    {
      ...init,
      headers: jsonHeaders(init, token ? { Authorization: `Bearer ${token}` } : undefined),
    },
    timeoutFor(init, opts),
    async (res) => {
      if (!res.ok) {
        // Serverning o'z xabari ustun; bo'lmasa — bolalarcha umumiy matn.
        let message: string | undefined;
        try {
          const body = await res.json();
          if (body?.message) message = body.message;
        } catch {
          // javob JSON emas — standart xabar qoladi
        }
        dropStaleSession(res.status, token, path);
        // HTTP kodi — chaqiruvchi «topilmadi» (404) va server/tarmoq xatosini ajrata olishi uchun
        throw new ApiError("http", res.status, message);
      }
      // Ba'zi endpointlar (masalan, DELETE /api/classroom/leave) 200 bilan bo'sh
      // tana qaytaradi — bo'shni JSON deb o'qish «Unexpected end of JSON input»
      // beradi va muvaffaqiyatli amal xato bo'lib ko'rinadi.
      const text = await res.text();
      afterWrite(path, init);
      return (text ? JSON.parse(text) : undefined) as T;
    },
  );
}

// ============================ Qo'ng'iroqcha (B29) ============================

/** Sayt ichidagi bildirishnoma (GET /api/me/notifications). Matn ikki tilda keladi. */
export type NotificationItem = {
  id: number;
  kind: string;
  titleUz: string;
  titleRu: string | null;
  bodyUz: string | null;
  bodyRu: string | null;
  link: string | null;
  createdAt: string;
  read: boolean;
};

export type NotificationFeed = {
  unread: number;
  items: NotificationItem[];
};

/**
 * Ajdod bilan suhbat tarixi — sahifa yangilanganda, til almashganda va
 * ajdodlar zaliga chiqib qaytganda yo'qolmasligi uchun.
 *
 * Saqlash — sessionStorage: vaqtinchalik tab tirik ekan, suhbat ham tirik;
 * tab yopilgach o'zi tozalanadi, shuning uchun bolaning yozganlari qurilmada
 * to'planib yotmaydi. Kalit ajdod slug i bo'yicha: boshqa ajdodda suhbat toza.
 *
 * Keyingi qadam (bu yerda emas): serverdagi Conversation/ChatMessage dan
 * GET /api/chat/{slug}/history. Format o'zgarsa VERSION oshiriladi — eski
 * yozuvlar jimgina tashlab yuboriladi.
 *
 * Hamma murojaat try/catch ichida (maxfiy rejim, storage o'chirilgan —
 * lib/lang.tsx dagi kabi): saqlanmasa sahifa baribir ishlayveradi.
 */

/** Saqlanadigan xabar — sahifadagi `Message` turi bilan mos. */
export type StoredMessage = {
  role: "user" | "hero";
  /** Asl (o'zbekcha) matn — ovoz shundan o'qiladi. */
  text: string;
  /** Ruscha matn (bazadagi ruscha fakt yoki rad javobi). */
  textRu?: string | null;
  /** Salomlashuv — matni render paytida tilga qarab tuziladi. */
  greeting?: boolean;
  source?: string | null;
  /** NONE — oddiy javob; NO_FACT/OFF_TOPIC — rad javobi. */
  refusal?: "NONE" | "NO_FACT" | "OFF_TOPIC";
  /** «Aloqa uzildi» kabi vaqtinchalik xabar — hech qachon saqlanmaydi. */
  transient?: boolean;
};

const KEY = (slug: string) => `tirik-suhbat:${slug}`;

/** Eng ko'pi bilan nechta oxirgi xabar saqlanadi. */
export const MAX_SAVED = 40;

const VERSION = 1;

const REFUSALS = ["NONE", "NO_FACT", "OFF_TOPIC"];

/** JSON dan kelgan noma'lum qiymatni tekshirib, to'g'ri xabarga aylantirish. */
function sanitize(raw: unknown): StoredMessage | null {
  if (!raw || typeof raw !== "object") return null;
  const m = raw as Record<string, unknown>;
  if ((m.role !== "user" && m.role !== "hero") || typeof m.text !== "string") return null;
  if (m.transient === true) return null;
  const out: StoredMessage = { role: m.role, text: m.text };
  if (typeof m.textRu === "string") out.textRu = m.textRu;
  if (m.greeting === true) out.greeting = true;
  if (typeof m.source === "string") out.source = m.source;
  if (typeof m.refusal === "string" && REFUSALS.includes(m.refusal)) {
    out.refusal = m.refusal as StoredMessage["refusal"];
  }
  return out;
}

/**
 * Saqlangan suhbatni o'qish. Yozuv yo'q, buzuq, versiyasi boshqa yoki
 * storage yopiq bo'lsa — null.
 */
export function loadTranscript(slug: string): StoredMessage[] | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(KEY(slug));
    if (!raw) return null;
    const v = JSON.parse(raw) as { v?: unknown; messages?: unknown } | null;
    if (!v || typeof v !== "object" || v.v !== VERSION || !Array.isArray(v.messages)) return null;
    return v.messages.map(sanitize).filter((m): m is StoredMessage => m !== null);
  } catch {
    return null;
  }
}

/**
 * Suhbatni saqlash: vaqtinchalik xabarlar tashlanadi, oxirgi MAX_SAVED tasi
 * qoladi. Faqat salomlashuv qolsa — kalit o'chiriladi (storage ni bekorga
 * to'ldirmaymiz).
 */
export function saveTranscript(slug: string, messages: StoredMessage[]): void {
  if (typeof window === "undefined") return;
  const kept = messages.filter((m) => !m.transient).slice(-MAX_SAVED);
  try {
    if (kept.length <= 1) {
      window.sessionStorage.removeItem(KEY(slug));
      return;
    }
    window.sessionStorage.setItem(
      KEY(slug),
      JSON.stringify({ v: VERSION, savedAt: Date.now(), messages: kept }),
    );
  } catch {
    // Saqlanmasa (maxfiy rejim, kvota) — suhbat shunchaki tiklanmaydi
  }
}

/** Suhbatni o'chirish («Suhbatni tozalash»). */
export function clearTranscript(slug: string): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(KEY(slug));
  } catch {
    // Storage yopiq — o'chiradigan narsa ham yo'q
  }
}

/**
 * Hamma ajdodlar bilan saqlangan suhbatlarni o'chirish — chiqishda (logout)
 * chaqiriladi: umumiy kompyuterda keyingi bola oldingi bolaning savollarini
 * «Suhbat tiklandi» deb ko'rmasin.
 */
export function clearAllTranscripts(): void {
  if (typeof window === "undefined") return;
  try {
    const store = window.sessionStorage;
    const prefix = KEY("");
    const keys: string[] = [];
    for (let i = 0; i < store.length; i++) {
      const k = store.key(i);
      if (k && k.startsWith(prefix)) keys.push(k);
    }
    keys.forEach((k) => store.removeItem(k));
  } catch {
    // Storage yopiq — o'chiradigan narsa ham yo'q
  }
}

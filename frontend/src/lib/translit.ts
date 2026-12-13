/**
 * O'zbek yozuvlari orasida o'girish — amaldagi lotin → kirill va
 * amaldagi lotin → yangi (takomillashtirilgan) lotin.
 *
 * <p>Saytdagi hamma o'zbekcha matn BITTA ko'rinishda saqlanadi: amaldagi
 * lotin (oʻ, gʻ, sh, ch). Qolgan ikki yozuv shu yerda, ekranga chiqarish
 * paytida hosil qilinadi. Ma'lumotning o'zi (baza, localStorage, ajdod ovozi
 * o'qiydigan matn) hech qachon o'zgartirilmaydi.
 *
 * <p>Yangi lotin — O'zbekiston Respublikasining 2026-yil 21-oktabrdagi
 * O'RQ-1184-son Qonuni (lex.uz/uz/docs/8548754; 2027-yil 22-apreldan kuchda):
 * 28 harf va tutuq belgisi. Harflar jadvali — {@link YANGI_LETTERS}: boshqa
 * tahrir kerak bo'lsa, faqat shu jadval almashtiriladi.
 *
 * <p>O'girilMAYdigan narsalar: havolalar va e-pochta, raqam yoki `_` aralash
 * so'zlar (sinf kodi, login), rim raqamlari (XIV asr), lotincha qisqartmalar
 * va brendlar (XP, PWA, Telegram), `w` yoki yolg'iz `c` bor xorijiy so'zlar,
 * hamda {@link protect} bilan belgilangan bo'laklar (foydalanuvchi yozgani).
 *
 * <p>Lotin → kirill to'liq qaytar emas (`ts`/`ц`, yumshatish belgisi, `yo`),
 * shuning uchun qoidalar yonida istisnolar lug'ati bor. Lug'atda yo'q
 * o'zlashma so'z qoidaga ko'ra o'giriladi — xato bo'lsa, lug'atga qo'shiladi.
 */

export type UzScript = "latn" | "cyrl" | "yangi";

/** Yangi lotin harflari (O'RQ-1184). Kalit — amaldagi yozuv, kichik harfda. */
export const YANGI_LETTERS = {
  "oʻ": "ö",
  "gʻ": "ğ",
  sh: "ş",
  ch: "ç",
  /** Tutuq belgisi. */
  "ʼ": "ʼ",
} as const;

/* ---------------------------------------------------------------------------
   Himoyalangan bo'lak belgilari — Unicode «xususiy foydalanish» sohasidan,
   oddiy matnda uchramaydi. O'girishdan keyin olib tashlanadi.
   --------------------------------------------------------------------------- */
const P_OPEN = "\uE000";
const P_CLOSE = "\uE001";

/** Bo'lakni o'girishdan himoyalash (taxallus, sinf nomi, xabar). */
export function protect(text: string): string {
  return text === "" ? text : P_OPEN + text + P_CLOSE;
}

/** Himoya belgilarini olib tashlash (o'girish kerak bo'lmagan yozuvda). */
export function stripProtection(text: string): string {
  return text.indexOf(P_OPEN) === -1 && text.indexOf(P_CLOSE) === -1 ? text : text.replace(/[\uE000\uE001]/g, "");
}

/* Matnda uchraydigan «apostrof»lar: ' ‘ ’ ʻ ʼ ` ´ */
const APOS = "'\u2018\u2019\u02BB\u02BC`\u00B4";
/** Ichki ko'rinish: oʻ/gʻ belgisi va tutuq belgisi. */
const MOD = "\u02BB";
const TUTUQ = "\u02BC";

const VOWELS = "aeiouўаеёиоуэюя";

/** Shu ko'rinishda qoladigan lotincha qisqartma va brendlar (kichik harfda solishtiriladi). */
const KEEP = new Set([
  "xp", "pwa", "url", "pdf", "csv", "qr", "id", "sms", "ai", "tts", "stt", "gps", "html", "api",
  "telegram", "google", "chrome", "safari", "android", "ios", "iphone", "ipad", "youtube", "firefox",
  "samsung", "apple", "excel", "wi", "fi", "bluetooth", "instagram", "facebook", "tiktok", "gmail",
  "e-mail", "email",
]);

/** Rim raqami (XIV, XIX, MMXXVI). Bir harflilardan faqat I, V, X. */
const ROMAN = /^(?=[IVXLCDM])M{0,3}(CM|CD|D?C{0,3})(XC|XL|L?X{0,3})(IX|IV|V?I{0,3})$/;

function isRoman(word: string): boolean {
  if (word.length === 1) return word === "I" || word === "V" || word === "X";
  return ROMAN.test(word);
}

/** So'z o'girilmasdan qoladimi (har ikki yozuv uchun umumiy). */
function isForeign(word: string): boolean {
  if (/[0-9_]/.test(word)) return true;
  if (!/[A-Za-z]/.test(word)) return true; // lotin harfi yo'q — kirill yoki boshqa
  if (KEEP.has(word.toLowerCase())) return true;
  if (isRoman(word)) return true;
  if (/w/i.test(word)) return true;
  if (/c(?!h)/i.test(word)) return true;
  return false;
}

/**
 * So'zdagi apostroflarni ajratish: o/g dan keyin — harf belgisi (oʻ, gʻ),
 * boshqa joyda — tutuq belgisi. Natija kichik harfda.
 */
function normalize(word: string): string {
  let out = "";
  const lower = word.toLowerCase();
  for (let i = 0; i < lower.length; i++) {
    const ch = lower[i];
    if (APOS.includes(ch)) {
      const prev = out[out.length - 1];
      out += prev === "o" || prev === "g" ? MOD : TUTUQ;
    } else {
      out += ch;
    }
  }
  return out;
}

/** Asl so'zning bosh-kichik harf naqshini natijaga ko'chirish. */
function recase(source: string, result: string): string {
  const letters = source.replace(/[^\p{L}]/gu, "");
  if (letters.length > 1 && letters === letters.toUpperCase()) return result.toUpperCase();
  const first = source[0];
  if (first !== first.toLowerCase()) return result[0].toUpperCase() + result.slice(1);
  return result;
}

/* ---------------------------------------------------------------------------
   Lotin → kirill
   --------------------------------------------------------------------------- */

/** To'liq so'z bo'yicha istisnolar (qo'shimchasiz shakl): yumshatish belgisi. */
const CYR_WHOLE: Record<string, string> = {
  oktabr: "октябрь",
  sentabr: "сентябрь",
  noyabr: "ноябрь",
  dekabr: "декабрь",
  yanvar: "январь",
  fevral: "февраль",
  aprel: "апрель",
  iyun: "июнь",
  iyul: "июль",
  rol: "роль",
  duel: "дуэль",
  kreml: "кремль",
  knyaz: "князь",
  medal: "медаль",
  parol: "пароль",
  profil: "профиль",
  model: "модель",
  stil: "стиль",
  sex: "цех",
  tsar: "царь",
  quiz: "квиз",
};

/** So'z boshidagi o'zak bo'yicha istisnolar (qo'shimchalar saqlanadi). */
const CYR_STEM: [string, string][] = [
  ["mo\u02BBjiza", "мўъжиза"],
  ["mo\u02BBtabar", "мўътабар"],
  ["mo\u02BBtadil", "мўътадил"],
  ["mo\u02BBjaz", "мўъжаз"],
  ["oktabr", "октябр"],
  ["sentabr", "сентябр"],
  ["mayor", "майор"],
  ["rayon", "район"],
  ["fransi", "франци"],
  ["fransuz", "француз"],
  ["konsert", "концерт"],
  ["sirk", "цирк"],
  ["sement", "цемент"],
  ["senzura", "цензура"],
  ["sivilizatsiya", "цивилизация"],
  ["sikl", "цикл"],
  ["sitata", "цитата"],
  ["sentner", "центнер"],
  ["konferensiya", "конференция"],
  ["provinsiya", "провинция"],
  ["ensiklopediya", "энциклопедия"],
  ["konsepsiya", "концепция"],
  ["litsenziya", "лицензия"],
  ["publitsist", "публицист"],
  ["litsey", "лицей"],
  ["ofitser", "офицер"],
  ["dotsent", "доцент"],
  ["protsent", "процент"],
  ["protsess", "процесс"],
  ["mototsikl", "мотоцикл"],
  ["natsist", "нацист"],
  ["natsizm", "нацизм"],
  ["shveysariya", "швейцария"],
  ["kansler", "канцлер"],
  ["gersog", "герцог"],
  ["prinsip", "принцип"],
  ["bolshevik", "большевик"],
  ["albom", "альбом"],
  ["film", "фильм"],
  ["stsenari", "сценари"],
  ["ssenari", "сценари"],
  ["kompyuter", "компьютер"],
  ["filtr", "фильтр"],
  ["paneli", "панели"], // unli qo'shimcha oldidan yumshatish belgisi yozilmaydi: paneliga
  ["panel", "панель"],
  ["tsarizm", "царизм"],
  ["batalyon", "батальон"],
  ["kalendar", "календарь"],
  ["kontseptsi", "концепци"],
  ["quiz", "квиз"],
  ["multfilm", "мультфильм"],
];

const CYR_SINGLE: Record<string, string> = {
  a: "а", b: "б", d: "д", f: "ф", g: "г", h: "ҳ", i: "и", j: "ж", k: "к", l: "л", m: "м", n: "н",
  o: "о", p: "п", q: "қ", r: "р", s: "с", t: "т", u: "у", v: "в", x: "х", y: "й", z: "з",
};

/** Qoidalar bo'yicha o'girish. `s` — normalize() natijasi, `head` — oldingi (kirill) qism. */
function cyrRules(s: string, head = ""): string {
  let out = head;
  let i = 0;
  const startsWith = (sub: string) => s.startsWith(sub, i);
  while (i < s.length) {
    const ch = s[i];
    const next = s[i + 1];
    const prev = out[out.length - 1];
    const atStart = out.length === 0;
    const afterVowel = !atStart && VOWELS.includes(prev);

    if ((ch === "o" || ch === "g") && next === MOD) {
      out += ch === "o" ? "ў" : "ғ";
      i += 2;
    } else if (ch === "s" && next === TUTUQ && s[i + 2] === "h") {
      out += "сҳ"; // Is'hoq → Исҳоқ
      i += 3;
    } else if (ch === "s" && next === "h") {
      out += "ш";
      i += 2;
    } else if (ch === "c" && next === "h") {
      out += "ч";
      i += 2;
    } else if (ch === "y" && next === "o" && s[i + 2] !== MOD) {
      out += "ё";
      i += 2;
    } else if (ch === "y" && next === "u") {
      out += "ю";
      i += 2;
    } else if (ch === "y" && next === "a") {
      out += "я";
      i += 2;
    } else if (ch === "y" && next === "e") {
      out += atStart || afterVowel ? "е" : "ье"; // yer → ер, premyera → премьера
      i += 2;
    } else if (ch === "t" && next === "s" && atStart) {
      out += "ц"; // so'z boshida `ts` — o'zlashma: tsentr → центр, tsar → царь
      i += 2;
    } else if (ch === "t" && next === "s" && /^tsi[aoy]/.test(s.slice(i))) {
      out += "ц"; // konstitutsiya → конституция; aytsin → айтсин
      i += 2;
    } else if (ch === "k" && startsWith("ksiya")) {
      out += "кц"; // funksiya → функция
      i += 2;
    } else if (ch === "e") {
      out += atStart || afterVowel ? "э" : "е";
      i += 1;
    } else if (ch === TUTUQ) {
      out += "ъ";
      i += 1;
    } else if (ch === MOD) {
      i += 1; // o/g dan keyin kelmagan belgi — tashlab ketiladi
    } else {
      out += CYR_SINGLE[ch] ?? ch;
      i += 1;
    }
  }
  return out;
}

function wordToCyrillic(word: string): string {
  const s = normalize(word);
  const whole = CYR_WHOLE[s];
  if (whole) return recase(word, whole);
  for (const [stem, cyr] of CYR_STEM) {
    if (s.startsWith(stem)) return recase(word, cyrRules(s.slice(stem.length), cyr));
  }
  return recase(word, cyrRules(s));
}

/* ---------------------------------------------------------------------------
   Lotin → yangi lotin
   --------------------------------------------------------------------------- */

function wordToYangi(word: string): string {
  const s = normalize(word);
  let out = "";
  let i = 0;
  while (i < s.length) {
    const ch = s[i];
    const next = s[i + 1];
    if (ch === "o" && next === MOD) {
      out += YANGI_LETTERS["oʻ"];
      i += 2;
    } else if (ch === "g" && next === MOD) {
      out += YANGI_LETTERS["gʻ"];
      i += 2;
    } else if (ch === "s" && next === TUTUQ && s[i + 2] === "h") {
      out += "sh"; // Is'hoq → Ishoq: sh endi birikma emas, ajratish shart emas
      i += 3;
    } else if (ch === "s" && next === "h") {
      out += YANGI_LETTERS.sh;
      i += 2;
    } else if (ch === "c" && next === "h") {
      out += YANGI_LETTERS.ch;
      i += 2;
    } else if (ch === TUTUQ) {
      out += YANGI_LETTERS["ʼ"];
      i += 1;
    } else if (ch === MOD) {
      i += 1;
    } else {
      out += ch;
      i += 1;
    }
  }
  // `toUpperCase` lokalsiz: turkcha `i → İ` bo'lmaydi, `ş → Ş` esa bo'ladi.
  return recase(word, out);
}

/* ---------------------------------------------------------------------------
   Matn bo'yicha yurish
   --------------------------------------------------------------------------- */

/** Himoyalangan bo'lak | havola | e-pochta | @taxallus | domen | so'z. */
const TOKEN = new RegExp(
  [
    "\\uE000[^\\uE001]*\\uE001",
    "(?:https?:\\/\\/|www\\.)[^\\s<>\"]+",
    "[\\w.+-]+@[\\w-]+(?:\\.[\\w-]+)+",
    "@\\w+",
    "\\b[eE]-mail\\b",
    "\\b[\\w-]+\\.(?:uz|com|org|net|ru|io|app)\\b(?:\\/[^\\s<>\"]*)?",
    `[\\p{L}\\p{N}_]+(?:[${APOS}][\\p{L}\\p{N}_]+)*`,
  ].join("|"),
  "gu",
);

/**
 * Yolg'iz harf o'girilmaydi (javob varianti «C», sinf «7-A»), faqat mustaqil
 * so'z bo'la oladiganlari (u, o, e) va ism bosh harfi («Z. M. Bobur») o'giriladi.
 */
function isLoneLetter(token: string, text: string, end: number): boolean {
  if (token.length !== 1) return false;
  if ("uoe".includes(token.toLowerCase())) return false;
  const isInitial = token !== token.toLowerCase() && /^\.\s?\p{Lu}/u.test(text.slice(end, end + 3));
  return !isInitial;
}

function convert(text: string, wordFn: (word: string) => string): string {
  if (!text) return text;
  if (!/[A-Za-z]/.test(text)) return stripProtection(text);
  TOKEN.lastIndex = 0;
  let out = "";
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = TOKEN.exec(text)) !== null) {
    let token = m[0];
    out += text.slice(last, m.index);
    last = m.index + token.length;
    const first = token[0];
    if (first === P_OPEN) {
      out += token.slice(1, -1);
      continue;
    }
    if (/^e-mail$/i.test(token)) {
      out += token; // brend kabi: lotincha qoladi
      continue;
    }
    const isWord = /^[\p{L}\p{N}_]/u.test(token) && !/[.@/:]/.test(token);
    if (!isWord) {
      out += token;
      continue;
    }
    // So'z oxiridagi harf belgisi: togʻ, bogʻ (g dan keyin har qanday apostrof).
    // `o` va `-ng` dan keyin — faqat aniq ʻ yoki ‘: u yerda oddiy apostrof
    // odatda yopuvchi qo'shtirnoq ('Temurning').
    const tail = text[last];
    const low = token.toLowerCase();
    const exact = tail === "\u02BB" || tail === "\u2018";
    const plainG = low.endsWith("g") && !low.endsWith("ng");
    if (tail && APOS.includes(tail) && (plainG || ((low.endsWith("o") || low.endsWith("ng")) && exact))) {
      const after = text[last + 1];
      if (!after || !/[\p{L}\p{N}_]/u.test(after)) {
        token += tail;
        last += 1;
        TOKEN.lastIndex = last;
      }
    }
    // Brend + qo'shimcha: YouTube'da → YouTube'да (brend lotincha, qo'shimcha o'giriladi).
    const brand = new RegExp(`^([A-Za-z]+)([${APOS}])([\\p{L}]+)$`, "u").exec(token);
    if (brand && KEEP.has(brand[1].toLowerCase())) {
      out += brand[1] + brand[2] + wordFn(brand[3]);
      continue;
    }
    out += isForeign(token) || isLoneLetter(token, text, last) ? token : wordFn(token);
  }
  out += text.slice(last);
  return stripProtection(out);
}

/** Amaldagi lotin → kirill. */
export function toCyrillic(text: string): string {
  return convert(text, wordToCyrillic);
}

/** Amaldagi lotin → yangi lotin (O'RQ-1184). */
export function toYangi(text: string): string {
  return convert(text, wordToYangi);
}

/** Tanlangan yozuvga o'girish. `latn` — matn o'zgarmaydi (himoya belgilari olinadi). */
export function translit(text: string, script: UzScript): string {
  if (script === "cyrl") return toCyrillic(text);
  if (script === "yangi") return toYangi(text);
  return stripProtection(text);
}

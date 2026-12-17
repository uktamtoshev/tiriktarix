/**
 * Davr, voqea, film, xarita va jihoz matnini tilga qarab tanlash.
 *
 * MATN QAYERDA. Bazada (V102/V103). Ilgari butun ruscha tarjima shu faylning
 * ichida yotardi: 8 davr, 64 voqea, 35 joy nomi, 17 film, 30 xarita ob'ekti,
 * 32 jihoz. Undan ikkita zarar bor edi:
 *
 *   1) Metodist paneldan yangi voqea yoki film qo'shsa, ruscha matnini kirita
 *      olmasdi — dasturchi TS faylni tahrirlashi kerak edi.
 *   2) Voqea, film va xarita tarjimalari O'ZBEKCHA SARLAVHA bo'yicha
 *      kalitlangan edi. Sarlavhadagi bitta harf tuzatilsa, tarjima jimgina
 *      yo'qolardi. Endi tarjima o'z qatorining yonida turadi va sarlavha
 *      o'zgarsa ham uzilmaydi.
 *
 * ZAXIRA O'ZGARMADI. Ruscha ustun bo'sh bo'lsa — o'zbekcha asl matn
 * qaytariladi: tekshirilmagan matn haqiqat sifatida ko'rsatilmaydi.
 */

import { Lang, uzText } from "@/lib/lang";
import { translit, type UzScript } from "@/lib/translit";

/**
 * Ruscha matn bo'sh bo'lsa o'zbekchasini beradi. Bo'sh satr ham «yo'q».
 *
 * UKRAIN TILI ham ruschaga qaraydi: ukrain tilidagi tarjima yo'q, va
 * ukrainalik bola uchun ruscha matn o'zbek lotinidan ancha tushunarli.
 * Interfeys esa ukraincha qoladi — u alohida tarjima qilingan.
 */
function pick<T extends string | null>(
  ru: string | null | undefined,
  uz: T,
  lang: Lang,
  en?: string | null,
  script?: UzScript,
): T | string {
  // `en`: inglizcha ustun (V357+/V404). Bo'sh bo'lsa — o'zbekcha asl (ruscha emas).
  // O'zbekcha asl (yoki bo'sh tarjima o'rniga zaxira) tanlangan yozuvda
  // ko'rsatiladi: kirill/yangi lotinda davr, voqea, film nomlari lotincha
  // qolib ketmasin. `uzText` lotin yozuvida va serverda matnga tegmaydi.
  // `script` berilsa — shu yozuvda (server chizgan sahifa gidratatsiyasi: useLang() dagi yozuv
  // serverdagi bilan bir xil); berilmasa — localStorage dagi joriy yozuv (uzText).
  const toScript = (s: string): string =>
    script === undefined ? uzText(s) : script === "latn" ? s : translit(s, script);
  const fallback = (): T | string => (uz == null ? uz : toScript(uz));
  if (lang === "en") return en != null && en.trim() !== "" ? en : fallback();
  if (lang !== "ru") return fallback();
  return ru != null && ru.trim() !== "" ? ru : fallback();
}

/** Davr nomi. */
export function eraName(
  era: { nameUz: string; nameRu?: string | null; nameEn?: string | null },
  lang: Lang,
  script?: UzScript,
): string {
  return pick(era.nameRu, era.nameUz, lang, era.nameEn, script);
}

/** Davr tavsifi. */
export function eraDescription(
  era: { descriptionUz: string; descriptionRu?: string | null; descriptionEn?: string | null },
  lang: Lang,
  script?: UzScript,
): string {
  return pick(era.descriptionRu, era.descriptionUz, lang, era.descriptionEn, script);
}

/** Vaqt lentasi voqeasi. */
export function eventCard(
  event: {
    titleUz: string;
    descriptionUz: string;
    locationUz: string | null;
    titleRu?: string | null;
    descriptionRu?: string | null;
    locationRu?: string | null;
    titleEn?: string | null;
    descriptionEn?: string | null;
    locationEn?: string | null;
  },
  lang: Lang,
): { title: string; description: string; location: string | null } {
  return {
    title: pick(event.titleRu, event.titleUz, lang, event.titleEn),
    description: pick(event.descriptionRu, event.descriptionUz, lang, event.descriptionEn),
    location: event.locationUz === null ? null : pick(event.locationRu, event.locationUz, lang, event.locationEn),
  };
}

/** Film kartochkasi. */
export function filmCard(
  film: {
    titleUz: string;
    synopsisUz: string | null;
    titleRu?: string | null;
    synopsisRu?: string | null;
    titleEn?: string | null;
    synopsisEn?: string | null;
  },
  lang: Lang,
): { title: string; synopsis: string | null } {
  return {
    title: pick(film.titleRu, film.titleUz, lang, film.titleEn),
    synopsis: film.synopsisUz === null ? null : pick(film.synopsisRu, film.synopsisUz, lang, film.synopsisEn),
  };
}

/** Xarita qatlami. */
export function mapFeature(
  feature: {
    nameUz: string;
    descriptionUz: string | null;
    nameRu?: string | null;
    descriptionRu?: string | null;
    nameEn?: string | null;
    descriptionEn?: string | null;
  },
  lang: Lang,
): { name: string; description: string | null } {
  return {
    name: pick(feature.nameRu, feature.nameUz, lang, feature.nameEn),
    description:
      feature.descriptionUz === null ? null : pick(feature.descriptionRu, feature.descriptionUz, lang, feature.descriptionEn),
  };
}

/** Qurolxona jihozi. */
export function avatarItem(
  item: {
    nameUz: string;
    descriptionUz: string;
    nameRu?: string | null;
    descriptionRu?: string | null;
    nameEn?: string | null;
    descriptionEn?: string | null;
  },
  lang: Lang,
): { name: string; description: string } {
  return {
    name: pick(item.nameRu, item.nameUz, lang, item.nameEn),
    description: pick(item.descriptionRu, item.descriptionUz, lang, item.descriptionEn),
  };
}

/**
 * Fakt kartochkasi (V108).
 *
 * `topic`, `question`, `fact` va `detail` — kartochkaning butun matni.
 * Bo'sh ruscha ustunda o'zbekcha asl matn qoladi.
 */
export function factCard(
  card: {
    topicUz: string;
    questionUz: string | null;
    factUz: string;
    detailUz: string | null;
    topicRu?: string | null;
    questionRu?: string | null;
    factRu?: string | null;
    detailRu?: string | null;
    // Inglizcha matn (V357+): bo'sh bo'lsa o'zbekcha asl ko'rsatiladi (metodist ko'rmagan tarjima).
    topicEn?: string | null;
    questionEn?: string | null;
    factEn?: string | null;
    detailEn?: string | null;
  },
  lang: Lang,
): { topic: string; question: string | null; fact: string; detail: string | null } {
  if (lang === "en") {
    const en = (v: string | null | undefined, uz: string) => (v != null && v.trim() !== "" ? v : uz);
    return {
      topic: en(card.topicEn, card.topicUz),
      question: card.questionUz === null ? null : en(card.questionEn, card.questionUz),
      fact: en(card.factEn, card.factUz),
      detail: card.detailUz === null ? null : en(card.detailEn, card.detailUz),
    };
  }
  return {
    topic: pick(card.topicRu, card.topicUz, lang),
    question: card.questionUz === null ? null : pick(card.questionRu, card.questionUz, lang),
    fact: pick(card.factRu, card.factUz, lang),
    detail: card.detailUz === null ? null : pick(card.detailRu, card.detailUz, lang),
  };
}

/**
 * Test savoli (V108).
 *
 * VARIANTLAR TARTIBI. Ruscha massiv asl massiv bilan bir xil tartibda
 * saqlanadi — `correctIndex` ikkalasiga ham tegishli. Uzunligi mos kelmasa
 * (tarjima chala), butun savol o'zbekcha ko'rsatiladi: aralash ro'yxat
 * noto'g'ri javobga olib kelardi.
 */
export function quizQuestion(
  q: {
    questionUz: string;
    options: string[];
    questionRu?: string | null;
    optionsRu?: string[] | null;
    questionEn?: string | null;
    optionsEn?: string[] | null;
  },
  lang: Lang,
): { question: string; options: string[] } {
  const tr = lang === "en" ? q.optionsEn : lang === "ru" ? q.optionsRu : null;
  const optionsOk = (lang === "ru" || lang === "en") && tr != null && tr.length === q.options.length;
  return {
    question: optionsOk ? pick(q.questionRu, q.questionUz, lang, q.questionEn) : q.questionUz,
    options: optionsOk ? tr : q.options,
  };
}

/** Javob tahlilidagi izoh (V108). */
export function quizExplanation(
  review: {
    explanationUz: string | null;
    explanationRu?: string | null;
    explanationEn?: string | null;
  },
  lang: Lang,
): string | null {
  if (!review.explanationUz) return null;
  return pick(review.explanationRu, review.explanationUz, lang, review.explanationEn);
}

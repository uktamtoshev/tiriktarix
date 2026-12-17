"use client";

import { Children, cloneElement, isValidElement, useCallback, useEffect, useSyncExternalStore, ReactNode } from "react";
import { protect, translit, type UzScript } from "@/lib/translit";

/**
 * Interfeys tili — o'zbekcha (sukut bo'yicha) va ruscha.
 *
 * <p>V315 da rus tili Rossiya tarixi katalogi bilan birga olib tashlangan
 * edi, lekin tuzilma — `useT`, `Texts`, komponentlardagi `ru: {...}`
 * jadvallari va bazadagi `*_ru` ustunlar — ataylab saqlanib qolgan edi.
 * Endi rus tili qaytarildi: tanlagich sarlavhada (LangSwitch), tanlov
 * localStorage'da. Ukraincha (`uk`) qaytarilmadi — u faqat Rossiya tarixi
 * auditoriyasi uchun edi.
 *
 * <p>Tanlagich interfeys yozuvlarini VA bazadan keladigan matnlarni
 * (ajdod nomi, kartochka, savol, voqea — `*_ru` ustunlar) almashtiradi.
 * Ruscha matn bo'sh bo'lsa, o'zbekcha asli ko'rsatiladi.
 *
 * <p>Ajdod ovozi (TTS) va nutqni tanish (STT) avvalgidek o'zbekcha: ular
 * metodist tasdiqlagan o'zbekcha kartochkalarga bog'langan.
 *
 * <p>O'ZBEK YOZUVI. O'zbekcha uch yozuvda ko'rsatiladi: kirill, amaldagi
 * lotin va yangi lotin (O'RQ-1184). Til (`lang`) baribir ikkita — `uz` va
 * `ru`; yozuv (`script`) alohida qiymat, shuning uchun `lang === "ru"`
 * tekshiruvlari o'zgarmaydi. Matn bitta — amaldagi lotinda; qolgan ikki yozuv
 * ekranga chiqarishda lib/translit.ts orqali hosil bo'ladi: interfeys
 * yozuvlari `useT`/`pick` ichida, bazadan kelgan matn — `useUz()` orqali.
 * Foydalanuvchi yozgani (taxallus, sinf nomi, xabar) o'girilmaydi.
 */
export type Lang = "uz" | "ru" | "en";

/** Tanlagichdagi variant: til + (o'zbekcha uchun) yozuv. localStorage'da shu saqlanadi. */
export type LangChoice = "uz-cyrl" | "uz" | "uz-yangi" | "ru" | "en";

export const LANG_CHOICES: LangChoice[] = ["uz-cyrl", "uz", "uz-yangi", "ru", "en"];

/** Что написано на кнопке переключателя. */
export const LANG_LABEL: Record<LangChoice, string> = { "uz-cyrl": "ЎЗ", uz: "UZ", "uz-yangi": "ÖZ", ru: "RU", en: "EN" };

/** Полное название — для aria-label и подсказок. */
export const LANG_NAME: Record<LangChoice, string> = {
  "uz-cyrl": "Ўзбекча (кирилл)",
  uz: "O‘zbekcha (lotin)",
  "uz-yangi": "Özbekça (yangi lotin)",
  ru: "Русский",
  en: "English",
};

const STORAGE_KEY = "tirik-til";
const DEFAULT_CHOICE: LangChoice = "uz";
const DEFAULT_LANG: Lang = "uz";

function isChoice(value: unknown): value is LangChoice {
  return value === "uz" || value === "ru" || value === "en" || value === "uz-cyrl" || value === "uz-yangi";
}

function langOf(choice: LangChoice): Lang {
  return choice === "ru" ? "ru" : choice === "en" ? "en" : "uz";
}

function scriptOf(choice: LangChoice): UzScript {
  return choice === "uz-cyrl" ? "cyrl" : choice === "uz-yangi" ? "yangi" : "latn";
}

/* ---------------------------------------------------------------------------
   Внешнее хранилище (external store) — как в lib/flashcards.ts.

   Выбор языка живёт в localStorage, а его на сервере нет. Если читать
   localStorage прямо во время рендера, разметка сервера и браузера разойдутся
   и React выдаст ошибку гидратации; если читать в эффекте через setState —
   получится каскадный ре-рендер (и линтер справедливо ругается).

   `useSyncExternalStore` решает обе задачи разом: при рендере на сервере и во
   время гидратации отдаётся `getServerSnapshot` (язык по умолчанию), сразу
   после неё — настоящий сохранённый выбор.
   --------------------------------------------------------------------------- */

let cache: LangChoice | null = null;
const listeners = new Set<() => void>();

function readFromStorage(): LangChoice {
  if (typeof window === "undefined") return DEFAULT_CHOICE;
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return isChoice(saved) ? saved : DEFAULT_CHOICE;
  } catch {
    // Приватный режим браузера — молча остаёмся на языке по умолчанию
    return DEFAULT_CHOICE;
  }
}

function subscribe(onChange: () => void): () => void {
  listeners.add(onChange);
  return () => {
    listeners.delete(onChange);
  };
}

function getSnapshot(): LangChoice {
  if (cache === null) cache = readFromStorage();
  return cache;
}

function getServerSnapshot(): LangChoice {
  return DEFAULT_CHOICE;
}

/**
 * Hook'siz o'qish — React tashqarisidagi modullar uchun (API xato matnlari,
 * CSV sarlavhalari). Serverda — standart til.
 */
export function currentLang(): Lang {
  return typeof window === "undefined" ? DEFAULT_LANG : langOf(getSnapshot());
}

/** Hook'siz o'qish: joriy o'zbek yozuvi. Rus tilida va serverda — `latn`. */
export function currentScript(): UzScript {
  return typeof window === "undefined" ? "latn" : scriptOf(getSnapshot());
}

function setChoice(next: LangChoice): void {
  cache = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // Не смогли сохранить — язык всё равно переключится до перезагрузки
  }
  for (const listener of listeners) listener();
}

/** Tilni almashtirish; `uz` — amaldagi lotin (yozuvni `setChoice` tanlaydi). */
function setLang(next: Lang): void {
  setChoice(next);
}

type LangState = {
  lang: Lang;
  /** O'zbek yozuvi; rus tilida doim `latn`. */
  script: UzScript;
  /** Tanlagichdagi joriy variant. */
  choice: LangChoice;
  setLang: (lang: Lang) => void;
  setChoice: (choice: LangChoice) => void;
};

/**
 * Провайдер держит единственный побочный эффект — атрибут `<html lang>`.
 * Само значение лежит во внешнем хранилище, поэтому контекст не нужен: любой
 * компонент подписывается на него напрямую через `useLang()`.
 */
export function LangProvider({ children }: { children: ReactNode }) {
  const { lang, script } = useLang();

  // <html lang> нужен браузеру и программам чтения с экрана: по нему
  // выбираются правила переноса слов и голос озвучки страницы.
  useEffect(() => {
    document.documentElement.lang = lang === "uz" && script === "cyrl" ? "uz-Cyrl" : lang;
  }, [lang, script]);

  return <>{children}</>;
}

/** Текущий язык и способ его сменить. */
export function useLang(): LangState {
  const choice = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return { lang: langOf(choice), script: scriptOf(choice), choice, setLang, setChoice };
}

/* ---------------------------------------------------------------------------
   Yozuvga o'girish — `Texts` jadvalining o'zbekcha qismi butunligicha.

   Jadval ichida satr, satr yoki JSX qaytaradigan funksiya, massiv va ichki
   obyektlar bo'ladi. Hammasi bir marta aylanib chiqiladi va keshlanadi
   (jadval + yozuv bo'yicha): `t` ning havolasi renderlar orasida o'zgarmaydi.

   Funksiya ARGUMENTLARI o'girilmaydi: `t.hello(nick)` dagi taxallus natijada
   butun so'z bo'lib uchrasa, himoyalanadi. Argumentning o'ziga tegilmaydi —
   funksiya ichidagi solishtirishlar (`kind === "quiz"`) buzilmasin.
   --------------------------------------------------------------------------- */

/** JSX elementda o'giriladigan matnli atributlar. */
const TEXT_PROPS = ["title", "aria-label", "placeholder", "alt"] as const;

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Argumentlardan (va bir qavat obyekt maydonlaridan) lotin harfli satrlarni yig'ish. */
function stringArgs(args: unknown[]): string[] {
  const out: string[] = [];
  const add = (v: unknown) => {
    if (typeof v === "string" && /[A-Za-z]/.test(v)) out.push(v);
  };
  for (const a of args) {
    add(a);
    if (a && typeof a === "object" && !isValidElement(a) && !Array.isArray(a)) {
      for (const v of Object.values(a as Record<string, unknown>)) add(v);
    }
  }
  return out.sort((a, b) => b.length - a.length);
}

function guardArgs(text: string, args: string[]): string {
  if (args.length === 0) return text;
  const re = new RegExp(`(?<![\\p{L}\\p{N}_])(?:${args.map(escapeRegExp).join("|")})(?![\\p{L}\\p{N}_])`, "gu");
  return text.replace(re, (m) => protect(m));
}

/* Manzil maydonlari va «/yo'l» ko'rinishidagi satrlar o'girilmaydi:
   kirill yozuvida /қаҳрамонлар/... 404 beradi. */
const URL_KEYS = new Set(["href", "src", "url", "to", "path"]);
const PATH_RE = /^\/[A-Za-z0-9\-_/?=&#.%[\]]*$/;

function deepTranslit(value: unknown, script: UzScript, args: string[]): unknown {
  if (typeof value === "string") return PATH_RE.test(value) ? value : translit(guardArgs(value, args), script);
  if (typeof value === "function") {
    const fn = value as (...a: unknown[]) => unknown;
    return (...a: unknown[]) => deepTranslit(fn(...a), script, stringArgs(a));
  }
  if (Array.isArray(value)) return value.map((v) => deepTranslit(v, script, args));
  if (isValidElement(value)) {
    const props = value.props as Record<string, unknown>;
    const patch: Record<string, unknown> = {};
    for (const key of TEXT_PROPS) {
      if (typeof props[key] === "string") patch[key] = deepTranslit(props[key], script, args);
    }
    if (props.children === undefined) return Object.keys(patch).length ? cloneElement(value, patch) : value;
    const kids = Children.toArray(props.children as ReactNode).map((c) => deepTranslit(c, script, args) as ReactNode);
    return cloneElement(value, patch, ...kids);
  }
  if (value && typeof value === "object" && Object.getPrototypeOf(value) === Object.prototype) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) out[k] = URL_KEYS.has(k) ? v : deepTranslit(v, script, args);
    return out;
  }
  return value;
}

const scriptedTexts = new WeakMap<object, Partial<Record<UzScript, unknown>>>();

/** `texts.uz` ning tanlangan yozuvdagi nusxasi (keshlangan). */
function uzTexts<T>(texts: Texts<T>, script: UzScript): T {
  if (script === "latn") return texts.uz;
  let byScript = scriptedTexts.get(texts);
  if (!byScript) {
    byScript = {};
    scriptedTexts.set(texts, byScript);
  }
  if (!(script in byScript)) byScript[script] = deepTranslit(texts.uz, script, []);
  return byScript[script] as T;
}

/**
 * Выбрать текст текущего языка.
 *
 * <p>Matn ko'rsatadigan komponentning yonida yotadi:
 * `const TXT = { uz: {...} }`, razmetkada esa `const t = useT(TXT)`.
 * Shunday qilib har bir fayl o'zicha to'liq qoladi.
 *
 * <p>`uz` va `ru` majburiy — ikkalasi ham saytda ko'rsatiladi; `uk` ixtiyoriy
 * (eski fayllarda turibdi, ko'rsatilmaydi). Ruscha bo'lmasa — o'zbekcha.
 */
export type Texts<T> = Record<"uz" | "ru" | "en", T> & Partial<Record<"uk", T>>;

export function useT<T>(texts: Texts<T>): T {
  const { lang, script } = useLang();
  if (lang === "uz") return uzTexts(texts, script);
  return texts[lang] ?? texts.uz;
}

/**
 * То же самое вне компонента — когда язык уже известен. O'zbekcha uchun
 * joriy yozuv ombordan o'qiladi (chaqiruvchi `useLang()` orqali qayta chiziladi).
 */
export function pick<T>(texts: Texts<T>, lang: Lang, script?: UzScript): T {
  // `script` — server chizgan sahifada (gidratatsiya) hook'dan olingan yozuv; berilmasa —
  // localStorage dagi joriy yozuv (serverdagi lotin HTML bilan to'qnashishi mumkin)
  if (lang === "uz") return uzTexts(texts, script ?? currentScript());
  return texts[lang] ?? texts.uz;
}

/**
 * Bazadan kelgan o'zbekcha matnni (`nameUz`, `titleUz`, `factUz` …) joriy
 * yozuvga o'girish: `const uz = useUz(); … {uz(hero.nameUz)}`.
 *
 * <p>Faqat EKRANGA chiqarishda ishlatiladi — saqlanadigan, serverga
 * yuboriladigan va ajdod ovozi o'qiydigan matn asl holida qoladi.
 * Foydalanuvchi yozgan matnga (taxallus, sinf nomi, xabar) QO'LLANMAYDI.
 */
export function useUz(): <T extends string | null | undefined>(text: T) => T {
  const { script } = useLang();
  return useCallback(
    <T extends string | null | undefined>(text: T): T =>
      text && script !== "latn" ? (translit(text, script) as T) : text,
    [script],
  );
}

/** `useUz` ning hook'siz ko'rinishi — React tashqarisidagi modullar uchun. */
export function uzText(text: string): string {
  const script = currentScript();
  return script === "latn" ? text : translit(text, script);
}

/** Ruscha ko'plik: 1 тест, 2 теста, 5 тестов. */
export function ruPlural(n: number, one: string, few: string, many: string): string {
  const a = Math.abs(n) % 100;
  const b = a % 10;
  if (a > 10 && a < 20) return many;
  if (b > 1 && b < 5) return few;
  if (b === 1) return one;
  return many;
}

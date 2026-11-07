"use client";

import { useEffect, useSyncExternalStore, ReactNode } from "react";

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
 */
export type Lang = "uz" | "ru";

export const LANGS: Lang[] = ["uz", "ru"];

/** Что написано на кнопке переключателя. */
export const LANG_LABEL: Record<Lang, string> = { uz: "UZ", ru: "RU" };

/** Полное название языка — для aria-label и подсказок. */
export const LANG_NAME: Record<Lang, string> = { uz: "O‘zbekcha", ru: "Русский" };

const STORAGE_KEY = "tirik-til";
const DEFAULT_LANG: Lang = "uz";

function isLang(value: unknown): value is Lang {
  return value === "uz" || value === "ru";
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

let cache: Lang | null = null;
const listeners = new Set<() => void>();

function readFromStorage(): Lang {
  if (typeof window === "undefined") return DEFAULT_LANG;
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return isLang(saved) ? saved : DEFAULT_LANG;
  } catch {
    // Приватный режим браузера — молча остаёмся на языке по умолчанию
    return DEFAULT_LANG;
  }
}

function subscribe(onChange: () => void): () => void {
  listeners.add(onChange);
  return () => {
    listeners.delete(onChange);
  };
}

function getSnapshot(): Lang {
  if (cache === null) cache = readFromStorage();
  return cache;
}

function getServerSnapshot(): Lang {
  return DEFAULT_LANG;
}

/**
 * Hook'siz o'qish — React tashqarisidagi modullar uchun (API xato matnlari,
 * CSV sarlavhalari). Serverda — standart til.
 */
export function currentLang(): Lang {
  return typeof window === "undefined" ? DEFAULT_LANG : getSnapshot();
}

function setLang(next: Lang): void {
  cache = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // Не смогли сохранить — язык всё равно переключится до перезагрузки
  }
  for (const listener of listeners) listener();
}

type LangState = { lang: Lang; setLang: (lang: Lang) => void };

/**
 * Провайдер держит единственный побочный эффект — атрибут `<html lang>`.
 * Само значение лежит во внешнем хранилище, поэтому контекст не нужен: любой
 * компонент подписывается на него напрямую через `useLang()`.
 */
export function LangProvider({ children }: { children: ReactNode }) {
  const lang = useLang().lang;

  // <html lang> нужен браузеру и программам чтения с экрана: по нему
  // выбираются правила переноса слов и голос озвучки страницы.
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  return <>{children}</>;
}

/** Текущий язык и способ его сменить. */
export function useLang(): LangState {
  const lang = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return { lang, setLang };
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
export type Texts<T> = Record<"uz" | "ru", T> & Partial<Record<"uk", T>>;

export function useT<T>(texts: Texts<T>): T {
  const { lang } = useLang();
  return texts[lang] ?? texts.uz;
}

/** То же самое вне компонента — когда язык уже известен. */
export function pick<T>(texts: Texts<T>, lang: Lang): T {
  return texts[lang] ?? texts.uz;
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

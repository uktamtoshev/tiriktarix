"use client";

import { useEffect, useSyncExternalStore, ReactNode } from "react";

/**
 * Interfeys tili — faqat o'zbekcha (lotin).
 *
 * <p>Ilgari bu yerda rus va ukrain tillari ham bor edi, ruschasi esa standart
 * til edi. Ular Rossiya tarixi katalogi bilan birga olib tashlandi (V315):
 * loyiha O'zbekiston tarixiga va o'zbek tiliga qaytdi.
 *
 * <p>Tuzilma ataylab saqlanib qoldi — `useT` va `Texts` joyida. Komponentlar
 * ichidagi matn jadvallari (`const TXT = { uz: {...} }`) o'zgarmadi, ya'ni
 * ertaga yangi til kerak bo'lsa, uni qaytarish bitta fayldan iborat.
 *
 * <p>Ajdod ovozi (TTS) va nutqni tanish (STT) avvalgidek o'zbekcha: ular
 * metodist tasdiqlagan o'zbekcha kartochkalarga bog'langan.
 */
export type Lang = "uz";

export const LANGS: Lang[] = ["uz"];

/** Что написано на кнопке переключателя. */
export const LANG_LABEL: Record<Lang, string> = { uz: "UZ" };

/** Полное название языка — для aria-label и подсказок. */
export const LANG_NAME: Record<Lang, string> = { uz: "O‘zbekcha" };

const STORAGE_KEY = "tirik-til";
const DEFAULT_LANG: Lang = "uz";

function isLang(value: unknown): value is Lang {
  return value === "uz";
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
 * <p>`ru` va `uk` kalitlari ixtiyoriy qilib qoldirildi: eski fayllarda ular
 * hali turibdi va sborkani buzmaydi, lekin hech qachon ko'rsatilmaydi.
 * Ularni tozalash alohida ish.
 */
export type Texts<T> = Record<"uz", T> & Partial<Record<"ru" | "uk", T>>;

export function useT<T>(texts: Texts<T>): T {
  const { lang } = useLang();
  return texts[lang] ?? texts.uz;
}

/** То же самое вне компонента — когда язык уже известен. */
export function pick<T>(texts: Texts<T>, lang: Lang): T {
  return texts[lang] ?? texts.uz;
}

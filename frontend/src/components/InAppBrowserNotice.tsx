"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useT } from "@/lib/lang";
import { DISMISS_DAYS, readInAppBrowser, readInAppDismissed, saveInAppDismissed } from "@/lib/pwa";

const TXT = {
  uz: {
    text: "Telegram ichida ochilgan. Brauzerda (Chrome yoki Safari) ochsangiz, saytni telefonga o'rnatish va hisobda qolish mumkin.",
    copy: "Havolani nusxalash",
    copied: "Nusxalandi ✓",
    close: "Yopish",
    aria: "Brauzerda ochish maslahati",
  },
  ru: {
    text: "Открыто внутри Telegram. В браузере (Chrome или Safari) сайт можно установить на телефон и не выходить из аккаунта.",
    copy: "Скопировать ссылку",
    copied: "Скопировано ✓",
    close: "Закрыть",
    aria: "Совет открыть в браузере",
  },
  en: {
    text: "Opened inside Telegram. In a browser (Chrome or Safari) you can install the site on your phone and stay signed in.",
    copy: "Copy link",
    copied: "Copied ✓",
    close: "Close",
    aria: "Tip: open in a browser",
  },
};

/** Faol sahifalarda (test, o'yin, shakl) maslahat tugmalarni to'smasin. */
const BUSY = ["/testlar", "/oyinlar", "/bellashuv", "/mikro-dars", "/boshlash", "/v/", "/kirish", "/royxat"];

/**
 * Telegram/Instagram ichki brauzeri uchun maslahat (M4.8). Bir marta yopilsa —
 * 14 kunga yashiriladi. Pastki panel ustida turadi.
 */
export default function InAppBrowserNotice() {
  const t = useT(TXT);
  const pathname = usePathname() ?? "";
  const [show, setShow] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const id = window.setTimeout(() => {
      const dismissed = readInAppDismissed();
      const fresh = dismissed !== null && Date.now() - dismissed < DISMISS_DAYS * 86_400_000;
      setShow(readInAppBrowser() && !fresh);
    }, 0);
    return () => window.clearTimeout(id);
  }, []);

  const busy = BUSY.some((p) => pathname === p || pathname.startsWith(p.endsWith("/") ? p : `${p}/`));
  if (!show || busy) return null;

  const close = () => {
    saveInAppDismissed(Date.now());
    setShow(false);
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
    } catch {
      window.prompt(t.copy, window.location.href);
    }
  };

  return (
    <div
      role="region"
      aria-label={t.aria}
      data-testid="inapp-notice"
      className="tt-steel-surface fixed inset-x-3 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-30 rounded-md border border-zar/40 p-3 shadow-[0_16px_40px_-16px_rgba(0,0,0,0.9)] md:inset-x-auto md:bottom-[calc(0.75rem+env(safe-area-inset-bottom))] md:left-6 md:max-w-sm"
    >
      <p className="text-sm leading-snug text-parchment">{t.text}</p>
      <div className="mt-2 flex gap-2">
        <button type="button" onClick={copy} className="min-h-11 flex-1 rounded-sm bg-zar px-3 text-sm font-semibold text-obsidian">
          {copied ? t.copied : t.copy}
        </button>
        <button type="button" onClick={close} className="min-h-11 rounded-sm border border-steel-2 px-4 text-sm text-dust">
          {t.close}
        </button>
      </div>
    </div>
  );
}

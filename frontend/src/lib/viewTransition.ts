"use client";

import { usePathname, useRouter } from "next/navigation";
import { MouseEvent, useCallback, useEffect, useRef } from "react";
import { isLiteMode } from "./lite";
import { prefersReducedMotion } from "./motionTier";

/**
 * View Transitions API — faqat yaxshilash sifatida (W1.6, docs/wow_dizayn_rejasi.md, 4-qoida).
 *
 * Brauzer `document.startViewTransition` ni bilmasa, engil rejim yoki «harakatni
 * qisqartirish» yoqilgan bo'lsa — o'tish oddiy bajariladi, hech qanday animatsiyasiz,
 * xuddi hozirgidek. Shuning uchun bu funksiya hech qachon navigatsiyani to'xtatmaydi.
 *
 * Next App Router da `router.push` va'da qaytarmaydi: yangi sahifa qachon chizilganini
 * `useViewTransitionRouter` pathname o'zgarishidan biladi. Pathname o'zgarmasa
 * (o'sha sahifaga havola, xato) — FALLBACK_MS dan keyin o'tish baribir yakunlanadi,
 * aks holda brauzer sahifani «muzlatib» turardi.
 */

const FALLBACK_MS = 1500;

type ViewTransitionDoc = Document & {
  startViewTransition?: (cb: () => void | Promise<void>) => { finished: Promise<void> };
};

/** Shu qurilmada view transition ishlatish mumkinmi. Serverda — yo'q. */
export function canUseViewTransition(): boolean {
  if (typeof document === "undefined") return false;
  if (typeof (document as ViewTransitionDoc).startViewTransition !== "function") return false;
  if (isLiteMode() || prefersReducedMotion()) return false;
  return true;
}

/**
 * View transition hozir ketyaptimi — PageTransition o'z pardasini shu payt chiqarmaydi
 * (ikki animatsiya bo'lmasin). Hisoblagich: ikki marta tez bosilganda birinchi o'tishning
 * yakuni ikkinchisi hali ketayotganda «tugadi» demasin (W6.1).
 */
let running = 0;
export function isViewTransitionRunning(): boolean {
  return running > 0;
}

/**
 * Sekin sahifa: o'tish FALLBACK bo'yicha tugaydi, yangi sahifa esa keyinroq keladi.
 * O'sha paytda PageTransition pardasi chiqmasin — bu o'tish allaqachon animatsiya qilingan
 * (W6.1, ikki animatsiya bo'lmasin). Manzil va vaqt eslab qolinadi. Faqat o'qiladi
 * (render ichida chaqiriladi — StrictMode ikki marta chizganda ham natija bir xil).
 */
const NAV_MEMORY_MS = 10_000;
let lastNav: { path: string; at: number } | null = null;
export function wasViewTransitionNavigation(pathname: string): boolean {
  return lastNav !== null && lastNav.path === pathname && Date.now() - lastNav.at < NAV_MEMORY_MS;
}

/**
 * DOM ni o'zgartiradigan ishni view transition ichida bajaradi.
 * `update` va'da qaytarsa, brauzer yangi holat kadrini shu va'da tugaguncha kutadi.
 * Qo'llab-quvvatlanmasa — `update` oddiy chaqiriladi.
 */
export function navigateWithTransition(update: () => void | Promise<void>): void {
  if (!canUseViewTransition()) {
    void update();
    return;
  }
  running++;
  try {
    const t = (document as ViewTransitionDoc).startViewTransition!(update);
    // Bekor qilingan o'tish (yangi o'tish boshlandi) — xato emas
    t.finished.catch(() => {}).finally(() => {
      running = Math.max(0, running - 1);
    });
  } catch {
    running = Math.max(0, running - 1);
    void update();
  }
}

/**
 * `router.push` ning view transition bilan varianti.
 *
 *   const go = useViewTransitionRouter();
 *   <button onClick={() => go("/qahramonlar/amir-temur")}>
 */
export function useViewTransitionRouter(fallbackMs: number = FALLBACK_MS): (href: string) => void {
  const router = useRouter();
  const pathname = usePathname();
  const pending = useRef<(() => void) | null>(null);

  // Yangi sahifa chizildi — kutayotgan o'tishni yakunlash
  useEffect(() => {
    pending.current?.();
    pending.current = null;
  }, [pathname]);

  // Komponent yo'qolsa, brauzer kutib qolmasin
  useEffect(
    () => () => {
      pending.current?.();
      pending.current = null;
    },
    [],
  );

  return useCallback(
    (href: string) => {
      if (canUseViewTransition()) lastNav = { path: new URL(href, window.location.origin).pathname, at: Date.now() };
      navigateWithTransition(
        () =>
          new Promise<void>((resolve) => {
            const timer = setTimeout(done, fallbackMs);
            function done() {
              clearTimeout(timer);
              if (pending.current === done) pending.current = null;
              resolve();
            }
            pending.current?.();
            pending.current = done;
            router.push(href);
          }),
      );
    },
    [router, fallbackMs],
  );
}

/** Navigatsiya tugmalari uchun qisqaroq kutish: sekin sahifada ekran uzoq «muzlab» turmasin. */
const NAV_FALLBACK_MS = 700;

/**
 * Sarlavha va pastki panel havolalari uchun (W6.1): oddiy `<Link>` qoladi
 * (oldindan yuklash, o'rta tugma, ekran o'quvchi), faqat oddiy chap bosishda
 * o'tish view transition ichida bo'ladi — sarlavha va panel joyida turadi,
 * faqat mazmun almashadi.
 *
 *   const onNav = useTransitionLinkClick();
 *   <Link href="/testlar" onClick={onNav}>
 *
 * O'tmaydi: modifikatorli bosish, yangi oyna, tashqi havola, xuddi shu sahifa
 * (pathname o'zgarmaydi — o'tish kutib qolardi), engil rejim va h.k.
 */
export function useTransitionLinkClick(): (e: MouseEvent<HTMLAnchorElement>) => void {
  const go = useViewTransitionRouter(NAV_FALLBACK_MS);
  const pathname = usePathname();
  return useCallback(
    (e: MouseEvent<HTMLAnchorElement>) => {
      if (e.defaultPrevented || e.button !== 0) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.currentTarget;
      if (a.target && a.target !== "_self") return;
      const raw = a.getAttribute("href");
      if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return;
      if (!canUseViewTransition()) return;
      const url = new URL(raw, window.location.origin);
      if (url.pathname === pathname) return;
      e.preventDefault();
      go(url.pathname + url.search + url.hash);
    },
    [go, pathname],
  );
}

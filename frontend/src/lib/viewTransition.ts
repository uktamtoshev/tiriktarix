"use client";

import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef } from "react";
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

/** View transition hozir ketyaptimi — PageTransition o'z pardasini shu payt chiqarmaydi (ikki animatsiya bo'lmasin). */
let running = false;
export function isViewTransitionRunning(): boolean {
  return running;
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
  try {
    running = true;
    const t = (document as ViewTransitionDoc).startViewTransition!(update);
    // Bekor qilingan o'tish (yangi o'tish boshlandi) — xato emas
    t.finished.catch(() => {}).finally(() => {
      running = false;
    });
  } catch {
    running = false;
    void update();
  }
}

/**
 * `router.push` ning view transition bilan varianti.
 *
 *   const go = useViewTransitionRouter();
 *   <button onClick={() => go("/qahramonlar/amir-temur")}>
 */
export function useViewTransitionRouter(): (href: string) => void {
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
      navigateWithTransition(
        () =>
          new Promise<void>((resolve) => {
            const timer = setTimeout(done, FALLBACK_MS);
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
    [router],
  );
}

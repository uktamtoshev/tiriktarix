"use client";

import { ReactNode, useCallback, useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import Button from "@/components/ui/Button";
import { buzz, CELEBRATE_PATTERN } from "@/lib/haptics";
import { canSpark } from "@/lib/sparks";

/**
 * Mukofot marosimi (W4.1) — unvon, medal, seriya uchun umumiy ekran.
 *
 * Tartib (`--tt-ceremony`, 1,6 s): zal qorayadi → nishon soyadan ko'tariladi →
 * oltin chaqnash va uchqunlar → yozuv → «Davom etish». Bu — saroyda orden
 * topshirish, har qanday o'yindagi konfetti emas.
 *
 * Qoidalar (docs/wow_dizayn_rejasi.md, 5-qoida):
 * - Matn va tugma birinchi kadrdan DOMda, tugma darrov fokus oladi — hech narsa
 *   animatsiyani kutmaydi. Esc, tugma yoki ekranga bosish yopadi.
 * - Fonga bosish birinchi 350 ms e'tiborsiz: sinovni yuborgan barmoq ikkinchi
 *   marta tegib, marosimni ko'rmasdan yopib qo'ymasin.
 * - Tab oyna ichida aylanadi, yopilgach fokus avvalgi joyiga qaytadi, fon aylanmaydi.
 * - Engil rejim — statik kadr; «harakatni kamaytirish» — faqat ≤ 200 ms so'nish.
 */

const TAP_GUARD_MS = 350;
const SPARKS_AT_MS = 720;

export default function Ceremony({
  overline,
  title,
  text,
  emblem,
  extra,
  actionLabel,
  onClose,
  testId,
}: {
  overline: string;
  title: string;
  text?: string;
  /** Nishon: medal, unvon belgisi yoki mash'al. */
  emblem: ReactNode;
  /** Qo'shimcha qator (masalan, ochilgan jihoz). */
  extra?: ReactNode;
  actionLabel: string;
  onClose: () => void;
  testId?: string;
}) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const openedAt = useRef(0);
  const closed = useRef(false);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  // Faqat ref'larga tayanadi — barqaror, ikki marta yopilmaydi
  const close = useCallback(() => {
    if (closed.current) return;
    closed.current = true;
    onCloseRef.current();
  }, []);

  useEffect(() => {
    openedAt.current = performance.now();
    const prevFocus = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    buttonRef.current?.focus({ preventScroll: true });

    // Titrash va uchqunlar — bayramning o'zi; ikkalasi ham engil rejimni o'zi tekshiradi
    buzz(CELEBRATE_PATTERN);
    let sparkTimer = 0;
    if (canSpark()) {
      sparkTimer = window.setTimeout(() => {
        import("@/lib/sparks")
          .then((m) => m.fireSparks({ origin: { x: 0.5, y: 0.4 }, count: 56, spread: 120 }))
          .catch(() => {});
      }, SPARKS_AT_MS);
    }

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        close();
        return;
      }
      if (e.key !== "Tab" || !panelRef.current) return;
      const items = panelRef.current.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])',
      );
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(sparkTimer);
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      prevFocus?.focus?.({ preventScroll: true });
    };
  }, [close]);

  const onBackdrop = () => {
    if (performance.now() - openedAt.current < TAP_GUARD_MS) return;
    close();
  };

  if (typeof document === "undefined") return null;
  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      data-testid={testId}
      data-ceremony
      className="tt-cer fixed inset-0 z-[70] overflow-y-auto"
    >
      <div aria-hidden className="tt-cer-veil fixed inset-0 bg-obsidian/92" />
      <div
        ref={panelRef}
        onClick={onBackdrop}
        className="relative flex min-h-full flex-col items-center justify-center px-6 pb-[max(2rem,env(safe-area-inset-bottom))] pt-10 text-center"
      >
        <div className="relative grid place-items-center">
          {/* Oltin chaqnash — nishon ortida */}
          <div aria-hidden className="tt-cer-flash pointer-events-none absolute h-[22rem] w-[22rem] rounded-full" />
          <div className="tt-cer-rise relative">{emblem}</div>
        </div>
        <p className="tt-cer-text mt-8 font-display text-[11px] font-semibold uppercase tracking-[0.32em] text-zar">
          {overline}
        </p>
        <h2
          id={titleId}
          className="tt-cer-text tt-carve mt-3 max-w-md font-display text-3xl font-bold uppercase leading-tight tracking-[0.06em] text-marble sm:text-4xl"
        >
          {title}
        </h2>
        {text && <p className="tt-cer-text mt-3 max-w-sm text-sm leading-relaxed text-parchment/85">{text}</p>}
        {extra && <div className="tt-cer-text mt-4">{extra}</div>}
        <div className="tt-cer-action mt-8 w-full max-w-xs">
          <Button
            ref={buttonRef}
            onClick={(e) => {
              e.stopPropagation();
              close();
            }}
            size="md"
            className="min-h-11 w-full"
          >
            {actionLabel}
          </Button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

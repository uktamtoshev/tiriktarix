"use client";

import { ReactNode, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";

/**
 * Pastdan chiquvchi varaq (Material 3 «bottom sheet», M4.1).
 *
 * Telefonda markazdagi oynadan qulayroq: bosh barmoq yetadi, yopish oson.
 * - qora parda — bosilsa yopiladi;
 * - yuqoridagi «tutqich» yoki varaqni pastga surish (80 px dan ko'p) — yopadi;
 * - Esc va ✕ tugmasi — yopadi;
 * - ochiq paytda orqa fon aylanmaydi, fokus varaq ichida aylanadi,
 *   yopilganda fokus ochgan tugmaga qaytadi;
 * - pastki chekka iPhone «uy» chizig'idan yuqorida (safe-area).
 */
export default function BottomSheet({
  open,
  onClose,
  title,
  children,
  closeLabel = "Yopish",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  closeLabel?: string;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const [drag, setDrag] = useState(0);
  const startY = useRef<number | null>(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  // Fon aylanmasin; fokus varaqqa; yopilganda — oldingi elementga
  useEffect(() => {
    if (!open) return;
    const prevFocus = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const raf = requestAnimationFrame(() => panelRef.current?.focus());
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onCloseRef.current();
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
      cancelAnimationFrame(raf);
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      prevFocus?.focus?.();
    };
  }, [open]);

  if (!open || typeof document === "undefined") return null;

  const onPointerDown = (e: React.PointerEvent) => {
    startY.current = e.clientY;
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (startY.current === null) return;
    setDrag(Math.max(0, e.clientY - startY.current));
  };
  // Masofa holatdan emas, hodisaning o'zidan: tez tortishda move va up bitta
  // vazifada keladi va holat hali yangilanmagan bo'ladi
  const onPointerUp = (e: React.PointerEvent) => {
    if (startY.current === null) return;
    const dy = e.clientY - startY.current;
    startY.current = null;
    setDrag(0);
    if (dy > 80) onClose();
  };

  return createPortal(
    <div className="fixed inset-0 z-[70] flex items-end justify-center" data-testid="bottom-sheet">
      <div aria-hidden className="absolute inset-0 bg-black/60 backdrop-blur-[2px]" onClick={onClose} />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="tt-steel-surface pop-in relative flex max-h-[88dvh] w-full max-w-lg flex-col rounded-t-xl border-t border-zar/40 pb-safe shadow-[0_-24px_60px_-20px_rgba(0,0,0,0.9)] outline-none"
        style={drag ? { transform: `translateY(${drag}px)`, transition: "none" } : undefined}
      >
        {/* Tutqich: shu yerdan pastga surib yopiladi (ro'yxatni aylantirishga xalal bermaydi) */}
        <div
          data-testid="sheet-handle"
          className="flex shrink-0 cursor-grab touch-none items-center justify-between gap-3 px-4 pb-2 pt-3"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        >
          <span aria-hidden className="absolute left-1/2 top-1.5 h-1 w-10 -translate-x-1/2 rounded-full bg-dust/50" />
          <h2 id={titleId} className="mt-2 font-display text-sm font-semibold uppercase tracking-[0.2em] text-zar">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={closeLabel}
            className="tap-target mt-1 justify-center rounded-sm border border-steel-2 text-dust transition hover:border-zar/50 hover:text-marble"
          >
            ✕
          </button>
        </div>
        <div className="min-h-0 overflow-y-auto overscroll-contain px-4 pb-4">{children}</div>
      </div>
    </div>,
    document.body,
  );
}

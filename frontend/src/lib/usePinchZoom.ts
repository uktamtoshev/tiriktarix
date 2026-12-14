"use client";

import { PointerEvent, useCallback, useRef, useState } from "react";
import { Box, initialView, isTap, panBy, View, viewBoxOf, zoomAt } from "@/lib/pinchZoom";

/**
 * SVG xarita uchun masshtab (M9.1): bir barmoq — surish (faqat kattalashtirilganda),
 * ikki barmoq — masshtab 1–6. Tap gestdan ajratiladi: `wasGesture()` true bo'lsa
 * keyingi click javob sifatida qabul qilinmasligi kerak.
 */
export function usePinchZoom(base: Box) {
  const [view, setView] = useState<View>(() => initialView(base));
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef({ maxMove: 0, multi: false, start: { x: 0, y: 0 } });
  const lastGesture = useRef(false);
  const pinch = useRef<{ dist: number } | null>(null);

  const unitsPerPx = (el: Element) => base.w / view.scale / Math.max(1, el.getBoundingClientRect().width);

  const toUnits = (el: SVGSVGElement, clientX: number, clientY: number) => {
    const ctm = el.getScreenCTM();
    if (!ctm) return { x: view.cx, y: view.cy };
    const p = new DOMPoint(clientX, clientY).matrixTransform(ctm.inverse());
    return { x: p.x, y: p.y };
  };

  const onPointerDown = (e: PointerEvent<SVGSVGElement>) => {
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 1) {
      gesture.current = { maxMove: 0, multi: false, start: { x: e.clientX, y: e.clientY } };
    } else {
      gesture.current.multi = true;
      const [a, b] = [...pointers.current.values()];
      pinch.current = { dist: Math.hypot(a.x - b.x, a.y - b.y) };
    }
  };

  const onPointerMove = (e: PointerEvent<SVGSVGElement>) => {
    const prev = pointers.current.get(e.pointerId);
    if (!prev) return;
    const el = e.currentTarget;
    const now = { x: e.clientX, y: e.clientY };
    pointers.current.set(e.pointerId, now);
    const g = gesture.current;
    g.maxMove = Math.max(g.maxMove, Math.hypot(now.x - g.start.x, now.y - g.start.y));

    if (pointers.current.size >= 2 && pinch.current) {
      const [a, b] = [...pointers.current.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinch.current.dist > 0) {
        const focus = toUnits(el, (a.x + b.x) / 2, (a.y + b.y) / 2);
        const factor = dist / pinch.current.dist;
        setView((v) => zoomAt(v, factor, focus, base));
      }
      pinch.current = { dist };
    } else if (pointers.current.size === 1 && view.scale > 1 && g.maxMove >= 8) {
      const k = unitsPerPx(el);
      setView((v) => panBy(v, now.x - prev.x, now.y - prev.y, k, base));
    }
  };

  const onPointerEnd = (e: PointerEvent<SVGSVGElement>) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinch.current = null;
    if (pointers.current.size === 0) {
      lastGesture.current = !isTap(gesture.current.maxMove, gesture.current.multi);
    }
  };

  /** Oxirgi bosish surish/chimchilash bo'lganmi (click shu bilan tekshiriladi). */
  const wasGesture = useCallback(() => lastGesture.current, []);

  const zoomBy = (factor: number) => setView((v) => zoomAt(v, factor, { x: v.cx, y: v.cy }, base));

  return {
    view,
    viewBox: viewBoxOf(view, base),
    /** 1 da sahifa tik aylanadi; kattalashtirilganda barmoq xaritani suradi. */
    touchAction: view.scale > 1 ? "none" : "pan-y",
    handlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp: onPointerEnd,
      onPointerCancel: onPointerEnd,
    },
    wasGesture,
    zoomIn: () => zoomBy(1.6),
    zoomOut: () => zoomBy(1 / 1.6),
    reset: () => setView(initialView(base)),
  };
}

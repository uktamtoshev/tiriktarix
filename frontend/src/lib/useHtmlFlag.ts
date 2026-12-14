"use client";

import { useEffect } from "react";

/**
 * Komponent ochiq turganda `<html>` ga atribut qo'yadi, yopilganda olib tashlaydi.
 * Masalan `data-focus` (dars/test — telefonda maskot yashiriladi, globals.css) yoki
 * `data-game`. Bir nechta komponent bir vaqtda qo'ysa, oxirgisi yopilgandagina o'chadi.
 */
const counts = new Map<string, number>();

export function useHtmlFlag(name: string, on = true): void {
  useEffect(() => {
    if (!on) return;
    const root = document.documentElement;
    counts.set(name, (counts.get(name) ?? 0) + 1);
    root.setAttribute(name, "");
    return () => {
      const left = (counts.get(name) ?? 1) - 1;
      counts.set(name, left);
      if (left <= 0) root.removeAttribute(name);
    };
  }, [name, on]);
}

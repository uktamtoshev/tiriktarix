import type { Metadata } from "next";
import { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Hujjatli filmlar — Tirik tarix",
  description:
    "Davrlar bo'yicha tarixiy roliklar va hujjatli filmlar. Har bir ssenariy tekshirilgan fakt kartochkasidan tug'iladi.",
};

export default function FilmlarLayout({ children }: { children: ReactNode }) {
  return children;
}

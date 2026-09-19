import type { Metadata } from "next";
import { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Zamon xaritalari — Tirik tarix",
  description:
    "Davrni tanla — chegaralar suriladi, shaharlar yonadi, yurish yo'llari chiziladi.",
};

export default function XaritalarLayout({ children }: { children: ReactNode }) {
  return children;
}

"use client";

import { ReactNode } from "react";
import { usePathname } from "next/navigation";

/**
 * Sayt qobig'ining ko'rinishini boshqaradi: boshqaruv paneli (/admin) va
 * o'qituvchi platformasi (/oqituvchi) o'z qobig'iga ega, shuning uchun u
 * yerda sayt sarlavhasi, maskot va futer ko'rsatilmaydi. Bolalar interfeysi
 * va kattalar ish quroli aralashmasligi kerak.
 */
export default function SiteChrome({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  if (pathname.startsWith("/admin") || pathname.startsWith("/oqituvchi")) {
    return null;
  }
  return <>{children}</>;
}
